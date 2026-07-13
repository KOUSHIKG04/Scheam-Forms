import Link from "next/link";
import { ArrowLeftIcon, InboxIcon, Settings2Icon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { api } from "~/trpc/server";
import { AddFieldButton } from "./add-field-button";
import { FieldEditor } from "./field-editor";
import { PublishFormButton } from "./publish-form-button";
import { requireUser } from "~/lib/auth";

const fieldTypeLabels = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  single_select: "Single select",
  multi_select: "Multi select",
} as const;

type BuilderPageProps = {
  params: Promise<{
    formId: string;
  }>;
};

export default async function BuilderPage({ params }: BuilderPageProps) {
  await requireUser();
  const { formId } = await params;

  const [form, fields] = await Promise.all([
    api.forms.getById.query({ id: formId }),
    api.fields.listByForm.query({ formId }),
  ]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-6 py-10">
      <header className="border-b pb-6">
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/">
            <ArrowLeftIcon />
            Dashboard
          </Link>
        </Button>

        <div className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-2xl font-semibold">{form.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {form.description || "No description"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <Button variant="outline" asChild>
                <Link href={`/forms/${formId}/settings`}>
                  <Settings2Icon />
                  Settings
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/forms/${formId}/analytics`}>Analytics</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/forms/${formId}/responses`}>
                  <InboxIcon />
                  Responses
                </Link>
              </Button>

              <span className="rounded-md border px-2 py-1 text-xs capitalize">{form.status}</span>
            </div>{" "}
            {form.status === "draft" && <PublishFormButton formId={formId} />}
          </div>
        </div>
      </header>

      <section className="py-8">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Fields ({fields.length})</h2>

          <AddFieldButton formId={formId} />
        </div>

        {fields.length === 0 ? (
          <div className="rounded-md border border-dashed p-10 text-center">
            <p className="font-medium">No fields yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {fields.map((field, index) => (
              <article key={field.id} className="flex items-start gap-4 rounded-md border p-4">
                <span className="text-sm text-muted-foreground">{index + 1}</span>

                <div className="min-w-0 flex-1">
                  <FieldEditor field={field} />

                  <p className="mt-1 text-sm text-muted-foreground">
                    {fieldTypeLabels[field.type]}
                  </p>

                  {field.helpText && <p className="mt-2 text-sm">{field.helpText}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
