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

  const updateField = trpc.fields.update.useMutation({
    onSuccess(updatedField) {
      setLabel(updatedField.label);
      setRequired(updatedField.required);
      setType(updatedField.type);
      toast.success("Field updated");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const hasChanges =
    label.trim() !== field.label || required !== field.required || type !== field.type;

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
      helpText: field.helpText,
      required,
      settings: field.settings,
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
