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
    api.forms.getById.query({ id: formId }).catch(() => null),
    api.fields.listByForm.query({ formId }).catch(() => []),
  ]);

  if (!form) notFound();

  if (form.status !== "published") {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="max-w-md text-center">
          <h1 className="text-2xl font-semibold">Form not published yet</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This form is currently not accepting responses.
          </p>
        </div>
      </main>
    );
  }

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
