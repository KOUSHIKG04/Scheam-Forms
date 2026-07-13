"use client";

import { useState, type FormEvent } from "react";
import type { RouterOutputs } from "@repo/trpc/client";
import { CheckCircle2Icon, SendIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { trpc } from "~/trpc/client";

type Field = RouterOutputs["fields"]["listByForm"][number];

type PublicFormProps = {
  formId: string;
  fields: Field[];
};

type AnswerValue = string | number | string[] | null;

function isEmptyAnswer(value: AnswerValue) {
  return value === null || value === "" || (Array.isArray(value) && value.length === 0);
}

function MultiSelectAnswer({
  field,
  value,
  onToggle,
}: {
  field: Field;
  value: AnswerValue;
  onToggle: (value: string) => void;
}) {
  const selectedValues = new Set(Array.isArray(value) ? value : []);

  return (
    <div className="space-y-2">
      {(field.settings.options ?? []).map((option) => (
        <label key={option.id} className="flex items-center gap-2 rounded-md border p-3">
          <Checkbox
            checked={selectedValues.has(option.value)}
            onCheckedChange={() => onToggle(option.value)}
          />
          <span className="text-sm">{option.label}</span>
        </label>
      ))}
    </div>
  );
}

export function PublicForm({ formId, fields }: PublicFormProps) {
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [submitted, setSubmitted] = useState(false);
  const [website, setWebsite] = useState("");

  const submitResponse = trpc.responses.submit.useMutation({
    onSuccess() {
      setSubmitted(true);
      toast.success("Response submitted");
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function updateAnswer(fieldId: string, value: AnswerValue) {
    submitResponse.reset();
    setAnswers((current) => ({
      ...current,
      [fieldId]: value,
    }));
  }

  function toggleMultiOption(fieldId: string, value: string) {
    const currentValue = answers[fieldId];
    const currentOptions = Array.isArray(currentValue) ? currentValue : [];

    updateAnswer(
      fieldId,
      currentOptions.includes(value)
        ? currentOptions.filter((item) => item !== value)
        : [...currentOptions, value],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const missingField = fields.find(
      (field) => field.required && isEmptyAnswer(answers[field.id] ?? null),
    );
    if (missingField) {
      toast.error(`${missingField.label}: an answer is required`);
      return;
    }

    submitResponse.mutate({
      formId,
      answers: fields.map((field) => ({
        fieldId: field.id,
        value: answers[field.id] ?? null,
      })),
      website,
    });
  }

  if (submitted) {
    return (
      <div className="rounded-lg border bg-card p-8 text-center shadow-sm">
        <CheckCircle2Icon className="mx-auto size-12 text-green-600" />
        <h2 className="mt-4 text-2xl font-semibold">Response submitted</h2>
        <p className="mt-2 text-sm text-muted-foreground">Thanks for sharing your response.</p>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div aria-hidden="true" className="absolute -left-[10000px] top-auto size-px overflow-hidden">
        <Label htmlFor="website">Website</Label>

        <Input
          id="website"
          name="website"
          value={website}
          tabIndex={-1}
          autoComplete="off"
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      {fields.map((field, index) => (
        <section key={field.id} className="rounded-lg border bg-card p-5 shadow-sm">
          <div className="mb-3">
            <Label className="text-base font-medium">
              {index + 1}. {field.label}
              {field.required && <span className="text-destructive"> *</span>}
            </Label>

            {field.helpText && (
              <p className="mt-1 text-sm text-muted-foreground">{field.helpText}</p>
            )}
          </div>

          {field.type === "short_text" && (
            <Input
              required={field.required}
              minLength={field.settings.minLength}
              maxLength={field.settings.maxLength}
              value={(answers[field.id] as string) ?? ""}
              placeholder={field.settings.placeholder}
              onChange={(event) => updateAnswer(field.id, event.target.value)}
            />
          )}

          {field.type === "long_text" && (
            <Textarea
              required={field.required}
              minLength={field.settings.minLength}
              maxLength={field.settings.maxLength}
              value={(answers[field.id] as string) ?? ""}
              placeholder={field.settings.placeholder}
              onChange={(event) => updateAnswer(field.id, event.target.value)}
            />
          )}

          {field.type === "email" && (
            <Input
              type="email"
              required={field.required}
              minLength={field.settings.minLength}
              maxLength={field.settings.maxLength}
              value={(answers[field.id] as string) ?? ""}
              placeholder={field.settings.placeholder}
              onChange={(event) => updateAnswer(field.id, event.target.value)}
            />
          )}

          {field.type === "number" && (
            <Input
              type="number"
              required={field.required}
              value={(answers[field.id] as number | string) ?? ""}
              min={field.settings.min}
              max={field.settings.max}
              onChange={(event) =>
                updateAnswer(
                  field.id,
                  event.target.value === "" ? null : Number(event.target.value),
                )
              }
            />
          )}

          {field.type === "single_select" && (
            <RadioGroup
              value={(answers[field.id] as string) ?? ""}
              onValueChange={(value) => updateAnswer(field.id, value)}
            >
              {(field.settings.options ?? []).map((option) => (
                <div key={option.id} className="flex items-center gap-2 rounded-md border p-3">
                  <RadioGroupItem value={option.value} id={`${field.id}-${option.id}`} />
                  <Label htmlFor={`${field.id}-${option.id}`} className="flex-1">
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          )}

          {field.type === "multi_select" && (
            <MultiSelectAnswer
              field={field}
              value={answers[field.id] ?? null}
              onToggle={(value) => toggleMultiOption(field.id, value)}
            />
          )}

          {(field.settings.minLength !== undefined || field.settings.maxLength !== undefined) && (
            <p className="mt-2 text-xs text-muted-foreground">
              {field.settings.minLength !== undefined &&
                `Minimum ${field.settings.minLength} characters`}
              {field.settings.minLength !== undefined &&
                field.settings.maxLength !== undefined &&
                " · "}
              {field.settings.maxLength !== undefined &&
                `Maximum ${field.settings.maxLength} characters`}
            </p>
          )}
        </section>
      ))}

      {submitResponse.error && (
        <Alert variant="destructive">
          <AlertTitle>Response was not submitted</AlertTitle>
          <AlertDescription>{submitResponse.error.message}</AlertDescription>
        </Alert>
      )}

      <Button type="submit" size="lg" disabled={submitResponse.isPending}>
        {submitResponse.isPending ? <Spinner /> : <SendIcon />}
        Submit response
      </Button>
    </form>
  );
}
