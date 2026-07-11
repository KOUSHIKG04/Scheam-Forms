import { notFound } from "next/navigation";
import { api } from "~/trpc/server";
import { PublicForm } from "./public-form";

type PublicFormPageProps = {
  params: Promise<{
    formId: string;
  }>;
};

export default async function PublicFormPage({ params }: PublicFormPageProps) {
  const { formId } = await params;

  const [form, fields] = await Promise.all([
    api.forms.getPublicById.query({ id: formId }).catch(() => null),
    api.fields.listPublicByForm.query({ formId }).catch(() => []),
  ]);

  if (!form) notFound();

  return (
    <main className="min-h-screen bg-muted/30 px-6 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-6 rounded-lg border bg-card p-6 shadow-sm">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Public form
          </p>
          <h1 className="text-3xl font-semibold">{form.title}</h1>
          {form.description && <p className="mt-2 text-muted-foreground">{form.description}</p>}
        </header>

        <PublicForm formId={formId} fields={fields} />
      </div>
    </main>
  );
}
