import { notFound } from "next/navigation";
import { api } from "~/trpc/server";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Button } from "~/components/ui/button";
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group";
import { Label } from "~/components/ui/label";

type PublicFormPageProps = {
  params: Promise<{
    formId: string;
  }>;
};

export default async function PublicFormPage({ params }: PublicFormPageProps) {
  const { formId } = await params;

  const [form, fields] = await Promise.all([
    api.forms.getById.query({ id: formId }).catch(() => null),
    api.fields.listByForm.query({ formId }).catch(() => []),
  ]);

  if (!form) notFound();

  if (form.status !== "published") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center px-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">This form is not accepting responses yet</h1>
          <p className="mt-2 text-muted-foreground">Please check again later.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-6 py-10">
      <header className="border-b pb-6">
        <h1 className="text-3xl font-semibold">{form.title}</h1>
        {form.description && <p className="mt-2 text-muted-foreground">{form.description}</p>}
      </header>

      <form className="space-y-6 py-8">
        {fields.map((field) => (
          <div key={field.id} className="space-y-2">
            <Label>
              {field.label}
              {field.required && <span className="text-destructive"> *</span>}
            </Label>

            {field.helpText && <p className="text-sm text-muted-foreground">{field.helpText}</p>}

            {field.type === "short_text" && (
              <Input placeholder={field.settings.placeholder} required={field.required} />
            )}

            {field.type === "long_text" && (
              <Textarea placeholder={field.settings.placeholder} required={field.required} />
            )}

            {field.type === "email" && (
              <Input
                type="email"
                placeholder={field.settings.placeholder}
                required={field.required}
              />
            )}

            {field.type === "number" && (
              <Input
                type="number"
                min={field.settings.min}
                max={field.settings.max}
                required={field.required}
              />
            )}

            {field.type === "single_select" && (
              <RadioGroup>
                {(field.settings.options ?? []).map((option) => (
                  <div key={option.id} className="flex items-center gap-2">
                    <RadioGroupItem value={option.value} id={option.id} />
                    <Label htmlFor={option.id}>{option.label}</Label>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>
        ))}

        <Button type="button" disabled>
          Submit response
        </Button>
      </form>
    </main>
  );
}
