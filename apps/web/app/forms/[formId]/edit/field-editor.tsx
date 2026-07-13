"use client";

import { useReducer, type Dispatch } from "react";
import type { RouterOutputs } from "@repo/trpc/client";
import { useRouter } from "next/navigation";
import { PlusIcon, SaveIcon, Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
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
import { Button } from "~/components/ui/button";
import { buttonVariants } from "~/components/ui/button-variants";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Spinner } from "~/components/ui/spinner";
import { Switch } from "~/components/ui/switch";
import { trpc } from "~/trpc/client";

type Field = RouterOutputs["fields"]["listByForm"][number];
type FieldType = Field["type"];
type FieldOption = NonNullable<Field["settings"]["options"]>[number];

type FieldEditorProps = {
  field: Field;
};

type FieldDraft = {
  label: string;
  required: boolean;
  type: FieldType;
  helpText: string;
  placeholder: string;
  minLength: string;
  maxLength: string;
  min: string;
  max: string;
  options: FieldOption[];
  deleteDialogOpen: boolean;
};

type FieldDraftAction =
  | { type: "patch"; patch: Partial<FieldDraft> }
  | { type: "reset"; field: Field }
  | { type: "addOption"; option: FieldOption }
  | { type: "updateOption"; id: string; label: string }
  | { type: "removeOption"; id: string };

const fieldTypeOptions: Array<{ value: FieldType; label: string }> = [
  { value: "short_text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "number", label: "Number" },
  { value: "single_select", label: "Single select" },
  { value: "multi_select", label: "Multi select" },
];

function createFieldDraft(field: Field): FieldDraft {
  return {
    label: field.label,
    required: field.required,
    type: field.type,
    helpText: field.helpText ?? "",
    placeholder: field.settings.placeholder ?? "",
    minLength: String(field.settings.minLength ?? ""),
    maxLength: String(field.settings.maxLength ?? ""),
    min: String(field.settings.min ?? ""),
    max: String(field.settings.max ?? ""),
    options: field.settings.options ?? [],
    deleteDialogOpen: false,
  };
}

function fieldDraftReducer(state: FieldDraft, action: FieldDraftAction): FieldDraft {
  switch (action.type) {
    case "patch":
      return { ...state, ...action.patch };
    case "reset":
      return createFieldDraft(action.field);
    case "addOption":
      return { ...state, options: [...state.options, action.option] };
    case "updateOption":
      return {
        ...state,
        options: state.options.map((option) =>
          option.id === action.id ? { ...option, label: action.label } : option,
        ),
      };
    case "removeOption":
      return {
        ...state,
        options: state.options.filter((option) => option.id !== action.id),
      };
  }
}

function fieldDraftKey(field: Field) {
  return JSON.stringify({
    label: field.label,
    required: field.required,
    type: field.type,
    helpText: field.helpText,
    settings: field.settings,
  });
}

function optionalNumber(value: string) {
  return value.trim() === "" ? undefined : Number(value);
}

function hasFieldChanges(draft: FieldDraft, field: Field) {
  return (
    draft.label.trim() !== field.label ||
    draft.required !== field.required ||
    draft.type !== field.type ||
    draft.helpText.trim() !== (field.helpText ?? "") ||
    draft.placeholder.trim() !== (field.settings.placeholder ?? "") ||
    draft.minLength !== String(field.settings.minLength ?? "") ||
    draft.maxLength !== String(field.settings.maxLength ?? "") ||
    draft.min !== String(field.settings.min ?? "") ||
    draft.max !== String(field.settings.max ?? "") ||
    JSON.stringify(draft.options) !== JSON.stringify(field.settings.options ?? [])
  );
}

function FieldBasics({
  draft,
  dispatch,
}: {
  draft: FieldDraft;
  dispatch: Dispatch<FieldDraftAction>;
}) {
  const supportsPlaceholder = draft.type !== "single_select" && draft.type !== "multi_select";

  return (
    <div className="space-y-3">
      <Input
        value={draft.label}
        onChange={(event) => dispatch({ type: "patch", patch: { label: event.target.value } })}
        aria-label="Field label"
        maxLength={200}
      />

      <Select
        value={draft.type}
        onValueChange={(value) => dispatch({ type: "patch", patch: { type: value as FieldType } })}
      >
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
        value={draft.helpText}
        onChange={(event) => dispatch({ type: "patch", patch: { helpText: event.target.value } })}
        placeholder="Help text (optional)"
        aria-label="Help text"
        maxLength={500}
      />

      {supportsPlaceholder && (
        <Input
          value={draft.placeholder}
          onChange={(event) =>
            dispatch({ type: "patch", patch: { placeholder: event.target.value } })
          }
          placeholder="Answer placeholder"
          aria-label="Answer placeholder"
        />
      )}
    </div>
  );
}

function FieldValidationSettings({
  draft,
  dispatch,
}: {
  draft: FieldDraft;
  dispatch: Dispatch<FieldDraftAction>;
}) {
  const supportsLength = draft.type === "short_text" || draft.type === "long_text";
  const supportsNumberRange = draft.type === "number";

  if (!supportsLength && !supportsNumberRange) return null;

  const fields = supportsLength
    ? ([
        ["minLength", "Minimum length", 0],
        ["maxLength", "Maximum length", 1],
      ] as const)
    : ([
        ["min", "Minimum value", undefined],
        ["max", "Maximum value", undefined],
      ] as const);

  return (
    <div className="grid grid-cols-2 gap-3">
      {fields.map(([name, placeholder, minimum]) => (
        <Input
          key={name}
          type="number"
          min={minimum}
          value={draft[name]}
          onChange={(event) => dispatch({ type: "patch", patch: { [name]: event.target.value } })}
          placeholder={placeholder}
          aria-label={placeholder}
        />
      ))}
    </div>
  );
}

function FieldOptionsEditor({
  options,
  dispatch,
}: {
  options: FieldOption[];
  dispatch: Dispatch<FieldDraftAction>;
}) {
  function addOption() {
    const id = crypto.randomUUID();
    dispatch({
      type: "addOption",
      option: { id, value: id, label: `Option ${options.length + 1}` },
    });
  }

  return (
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
            onChange={(event) =>
              dispatch({ type: "updateOption", id: option.id, label: event.target.value })
            }
            placeholder="Option label"
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            title="Remove option"
            onClick={() => dispatch({ type: "removeOption", id: option.id })}
          >
            <XIcon />
          </Button>
        </div>
      ))}
    </div>
  );
}

function FieldActions({
  field,
  draft,
  dispatch,
  savePending,
  deletePending,
  onSave,
  onDelete,
}: {
  field: Field;
  draft: FieldDraft;
  dispatch: Dispatch<FieldDraftAction>;
  savePending: boolean;
  deletePending: boolean;
  onSave: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={draft.required}
          onCheckedChange={(required) => dispatch({ type: "patch", patch: { required } })}
        />
        Required
      </label>

      <AlertDialog
        open={draft.deleteDialogOpen}
        onOpenChange={(deleteDialogOpen) =>
          dispatch({ type: "patch", patch: { deleteDialogOpen } })
        }
      >
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            size="icon-sm"
            variant="destructive"
            title="Delete field"
            disabled={deletePending}
          >
            <Trash2Icon />
            <span className="sr-only">Delete field</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this field?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &quot;{field.label}&quot; from the form.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              disabled={deletePending}
              onClick={(event) => {
                event.preventDefault();
                onDelete();
              }}
            >
              {deletePending && <Spinner />}
              {deletePending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={onSave}
        disabled={!hasFieldChanges(draft, field) || savePending}
      >
        {savePending ? <Spinner /> : <SaveIcon />}
        Save
      </Button>
    </div>
  );
}

function FieldEditorForm({ field }: FieldEditorProps) {
  const router = useRouter();
  const [draft, dispatch] = useReducer(fieldDraftReducer, field, createFieldDraft);
  const supportsOptions = draft.type === "single_select" || draft.type === "multi_select";

  const updateField = trpc.fields.update.useMutation({
    onSuccess(updatedField) {
      dispatch({ type: "reset", field: updatedField });
      toast.success("Field updated");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const removeField = trpc.fields.remove.useMutation({
    onSuccess() {
      dispatch({ type: "patch", patch: { deleteDialogOpen: false } });
      toast.success("Field deleted");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function handleSave() {
    const label = draft.label.trim();
    if (!label) {
      toast.error("Field label is required");
      return;
    }
    if (
      supportsOptions &&
      (draft.options.length < 2 || draft.options.some((option) => !option.label.trim()))
    ) {
      toast.error("Select fields need at least two valid options");
      return;
    }

    const supportsLength = draft.type === "short_text" || draft.type === "long_text";
    const supportsNumberRange = draft.type === "number";
    const supportsPlaceholder = !supportsOptions;

    updateField.mutate({
      id: field.id,
      formId: field.formId,
      type: draft.type,
      label,
      helpText: draft.helpText.trim() || null,
      required: draft.required,
      settings: {
        ...field.settings,
        placeholder: supportsPlaceholder ? draft.placeholder.trim() || undefined : undefined,
        minLength: supportsLength ? optionalNumber(draft.minLength) : undefined,
        maxLength: supportsLength ? optionalNumber(draft.maxLength) : undefined,
        min: supportsNumberRange ? optionalNumber(draft.min) : undefined,
        max: supportsNumberRange ? optionalNumber(draft.max) : undefined,
        options: supportsOptions
          ? draft.options.map((option) => ({ ...option, label: option.label.trim() }))
          : undefined,
      },
    });
  }

  return (
    <div className="space-y-3">
      <FieldBasics draft={draft} dispatch={dispatch} />
      <FieldValidationSettings draft={draft} dispatch={dispatch} />
      {supportsOptions && <FieldOptionsEditor options={draft.options} dispatch={dispatch} />}
      <FieldActions
        field={field}
        draft={draft}
        dispatch={dispatch}
        savePending={updateField.isPending}
        deletePending={removeField.isPending}
        onSave={handleSave}
        onDelete={() => removeField.mutate({ id: field.id, formId: field.formId })}
      />
    </div>
  );
}

export function FieldEditor({ field }: FieldEditorProps) {
  return <FieldEditorForm key={fieldDraftKey(field)} field={field} />;
}
