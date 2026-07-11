"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RouterOutputs } from "@repo/trpc/client";
import { PlusIcon, SaveIcon, Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button, buttonVariants } from "~/components/ui/button";

type Field = RouterOutputs["fields"]["listByForm"][number];

type FieldEditorProps = {
  field: Field;
};

type FieldType = Field["type"];
type FieldOption = NonNullable<Field["settings"]["options"]>[number];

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
  const [minLength, setMinLength] = useState(String(field.settings.minLength ?? ""));
  const [maxLength, setMaxLength] = useState(String(field.settings.maxLength ?? ""));
  const [min, setMin] = useState(String(field.settings.min ?? ""));
  const [max, setMax] = useState(String(field.settings.max ?? ""));
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [options, setOptions] = useState<FieldOption[]>(field.settings.options ?? []);

  const supportsLength = type === "short_text" || type === "long_text";
  const supportsNumberRange = type === "number";
  const supportsPlaceholder = type !== "single_select" && type !== "multi_select";
  const supportsOptions = type === "single_select" || type === "multi_select";

  const updateField = trpc.fields.update.useMutation({
    onSuccess(updatedField) {
      setLabel(updatedField.label);
      setRequired(updatedField.required);
      setType(updatedField.type);
      setHelpText(updatedField.helpText ?? "");
      setPlaceholder(updatedField.settings.placeholder ?? "");
      setMinLength(String(updatedField.settings.minLength ?? ""));
      setMaxLength(String(updatedField.settings.maxLength ?? ""));
      setMin(String(updatedField.settings.min ?? ""));
      setMax(String(updatedField.settings.max ?? ""));
      setOptions(updatedField.settings.options ?? []);
      toast.success("Field updated");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const removeField = trpc.fields.remove.useMutation({
    onSuccess() {
      setDeleteDialogOpen(false);
      toast.success("Field deleted");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function optionalNumber(value: string) {
    return value.trim() === "" ? undefined : Number(value);
  }

  function addOption() {
    const id = crypto.randomUUID();

    setOptions((current) => [
      ...current,
      {
        id,
        value: id,
        label: `Option ${current.length + 1}`,
      },
    ]);
  }

  function updateOption(id: string, label: string) {
    setOptions((current) =>
      current.map((option) => (option.id === id ? { ...option, label } : option)),
    );
  }

  function removeOption(id: string) {
    setOptions((current) => current.filter((option) => option.id !== id));
  }

  const hasChanges =
    label.trim() !== field.label ||
    required !== field.required ||
    type !== field.type ||
    helpText.trim() !== (field.helpText ?? "") ||
    placeholder.trim() !== (field.settings.placeholder ?? "") ||
    minLength !== String(field.settings.minLength ?? "") ||
    maxLength !== String(field.settings.maxLength ?? "") ||
    min !== String(field.settings.min ?? "") ||
    max !== String(field.settings.max ?? "") ||
    JSON.stringify(options) !== JSON.stringify(field.settings.options ?? []);

  function handleSave() {
    const trimmedLabel = label.trim();

    if (!trimmedLabel) {
      toast.error("Field label is required");
      return;
    }

    if (supportsOptions && (options.length < 2 || options.some((option) => !option.label.trim()))) {
      toast.error("Select fields need at least two valid options");
      return;
    }

    const nextSettings = {
      ...field.settings,
      placeholder: supportsPlaceholder ? placeholder.trim() || undefined : undefined,
      minLength: supportsLength ? optionalNumber(minLength) : undefined,
      maxLength: supportsLength ? optionalNumber(maxLength) : undefined,
      min: supportsNumberRange ? optionalNumber(min) : undefined,
      max: supportsNumberRange ? optionalNumber(max) : undefined,
      options: supportsOptions
        ? options.map((option) => ({
            ...option,
            label: option.label.trim(),
          }))
        : undefined,
    };

    updateField.mutate({
      id: field.id,
      formId: field.formId,
      type,
      label: trimmedLabel,
      helpText: helpText.trim() || null,
      required,
      settings: nextSettings,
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

      {supportsLength && (
        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            min={0}
            value={minLength}
            onChange={(event) => setMinLength(event.target.value)}
            placeholder="Minimum length"
          />
          <Input
            type="number"
            min={1}
            value={maxLength}
            onChange={(event) => setMaxLength(event.target.value)}
            placeholder="Maximum length"
          />
        </div>
      )}

      {supportsNumberRange && (
        <div className="grid grid-cols-2 gap-3">
          <Input
            type="number"
            value={min}
            onChange={(event) => setMin(event.target.value)}
            placeholder="Minimum value"
          />
          <Input
            type="number"
            value={max}
            onChange={(event) => setMax(event.target.value)}
            placeholder="Maximum value"
          />
        </div>
      )}

      {supportsOptions && (
        <div className="space-y-3 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Options</span>

            <Button type="button" size="sm" variant="outline" onClick={addOption}>
              <PlusIcon />
              Add option
            </Button>
          </div>

          {options.map((option) => (
            <div key={option.id} className="flex gap-2">
              <Input
                value={option.label}
                onChange={(event) => updateOption(option.id, event.target.value)}
                placeholder="Option label"
              />

              <Button
                type="button"
                size="icon"
                variant="ghost"
                title="Remove option"
                onClick={() => removeOption(option.id)}
              >
                <XIcon />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={required} onCheckedChange={setRequired} />
          Required
        </label>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              size="icon-sm"
              variant="destructive"
              title="Delete field"
              disabled={removeField.isPending}
            >
              <Trash2Icon />
              <span className="sr-only">Delete field</span>
            </Button>
          </AlertDialogTrigger>

          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this field?</AlertDialogTitle>

              <AlertDialogDescription>
                This will permanently remove `&quot;`{field.label}`&quot;` from the form.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={removeField.isPending}>Cancel</AlertDialogCancel>

              <AlertDialogAction
                className={buttonVariants({
                  variant: "destructive",
                })}
                disabled={removeField.isPending}
                onClick={(event) => {
                  event.preventDefault();

                  removeField.mutate({
                    id: field.id,
                    formId: field.formId,
                  });
                }}
              >
                {removeField.isPending && <Spinner />}
                {removeField.isPending ? "Deleting..." : "Delete"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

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
