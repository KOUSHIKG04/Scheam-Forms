"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RouterOutputs } from "@repo/trpc/client";
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { Switch } from "~/components/ui/switch";
import { trpc } from "~/trpc/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";

type Field = RouterOutputs["fields"]["listByForm"][number];

type FieldEditorProps = {
  field: Field;
};

type FieldType = Field["type"];

const fieldTypeOptions: Array<{
  value: FieldType;
  label: string;
}> = [
  { value: "short_text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "number", label: "Number" },
  { value: "single_select", label: "Single select" },
  { value: "multi_select", label: "Multi select" },
];

export function FieldEditor({ field }: FieldEditorProps) {
  const router = useRouter();
  const [label, setLabel] = useState(field.label);
  const [required, setRequired] = useState(field.required);
  const [type, setType] = useState<FieldType>(field.type);
  const [helpText, setHelpText] = useState(field.helpText ?? "");
  const [placeholder, setPlaceholder] = useState(field.settings.placeholder ?? "");

  const updateField = trpc.fields.update.useMutation({
    onSuccess(updatedField) {
      setLabel(updatedField.label);
      setRequired(updatedField.required);
      setType(updatedField.type);
      setHelpText(updatedField.helpText ?? "");
      setPlaceholder(updatedField.settings.placeholder ?? "");
      toast.success("Field updated");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const supportsPlaceholder = type !== "single_select" && type !== "multi_select";

  const hasChanges =
    label.trim() !== field.label ||
    required !== field.required ||
    type !== field.type ||
    helpText.trim() !== (field.helpText ?? "") ||
    placeholder.trim() !== (field.settings.placeholder ?? "");

  function handleSave() {
    const trimmedLabel = label.trim();

    if (!trimmedLabel) {
      toast.error("Field label is required");
      return;
    }

    updateField.mutate({
      id: field.id,
      formId: field.formId,
      type,
      label: trimmedLabel,
      helpText: helpText.trim() || null,
      required,
      settings: {
        ...field.settings,
        placeholder: supportsPlaceholder ? placeholder.trim() || undefined : undefined,
      },
    });
  }

  return (
    <div className="space-y-3">
      <Input
        value={label}
        onChange={(event) => setLabel(event.target.value)}
        aria-label="Field label"
        maxLength={200}
      />

      <Select value={type} onValueChange={(value) => setType(value as FieldType)}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select field type" />
        </SelectTrigger>

        <SelectContent>
          {fieldTypeOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Input
        value={helpText}
        onChange={(event) => setHelpText(event.target.value)}
        placeholder="Help text (optional)"
        aria-label="Help text"
        maxLength={500}
      />

      {supportsPlaceholder && (
        <Input
          value={placeholder}
          onChange={(event) => setPlaceholder(event.target.value)}
          placeholder="Answer placeholder"
          aria-label="Answer placeholder"
        />
      )}

      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={required} onCheckedChange={setRequired} />
          Required
        </label>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleSave}
          disabled={!hasChanges || updateField.isPending}
        >
          {updateField.isPending ? <Spinner /> : <SaveIcon />}
          Save
        </Button>
      </div>
    </div>
  );
}
