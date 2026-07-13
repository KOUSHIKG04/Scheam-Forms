import Link from "next/link";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  FileTextIcon,
  InboxIcon,
  ListChecksIcon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Progress } from "~/components/ui/progress";
import { api } from "~/trpc/server";
import { requireUser } from "~/lib/auth";

type AnalyticsPageProps = {
  params: Promise<{
    formId: string;
  }>;
};

const fieldTypeLabels = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  single_select: "Single select",
  multi_select: "Multi select",
} as const;

export default async function AnalyticsPage({ params }: AnalyticsPageProps) {
  await requireUser();
  const { formId } = await params;

  const [form, summary] = await Promise.all([
    api.forms.getById.query({ id: formId }),
    api.responses.summary.query({ formId }),
  ]);

  return (
    <main className="min-h-screen bg-muted/30 px-6 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <Button variant="ghost" asChild className="mb-5">
          <Link href={`/forms/${formId}/edit`}>
            <ArrowLeftIcon />
            Back to builder
          </Link>
        </Button>

        <header className="mb-6 flex flex-col justify-between gap-4 rounded-lg border bg-card p-6 shadow-sm md:flex-row md:items-start">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="secondary">{form.status}</Badge>
              <span className="text-sm text-muted-foreground">Analytics</span>
            </div>

            <h1 className="text-3xl font-semibold">{form.title}</h1>
            {form.description && (
              <p className="mt-2 max-w-2xl text-muted-foreground">{form.description}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href={`/forms/${formId}/responses`}>
                <InboxIcon />
                Responses
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/forms/${formId}`}>Open public form</Link>
            </Button>
          </div>
        </header>

        <section className="mb-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total responses</p>
              <BarChart3Icon className="size-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold">{summary.totalResponses}</p>
          </div>

          <div className="rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Fields</p>
              <FileTextIcon className="size-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold">{summary.fields.length}</p>
          </div>

          <div className="rounded-lg border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Answered fields</p>
              <ListChecksIcon className="size-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold">
              {summary.fields.filter((field) => field.totalAnswers > 0).length}
            </p>
          </div>
        </section>

        <section className="rounded-lg border bg-card shadow-sm">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold">Question summaries</h2>
            <p className="mt-1 text-sm text-muted-foreground">Field-wise response participation.</p>
          </div>

          <div className="divide-y">
            {summary.fields.map((field, index) => {
              const percentage =
                summary.totalResponses === 0
                  ? 0
                  : Math.round((field.totalAnswers / summary.totalResponses) * 100);

              return (
                <article key={field.id} className="p-5">
                  <div className="mb-3 flex flex-col justify-between gap-2 md:flex-row md:items-start">
                    <div>
                      <p className="text-sm text-muted-foreground">Question {index + 1}</p>
                      <h3 className="font-medium">{field.label}</h3>
                    </div>

                    <Badge variant="outline">{fieldTypeLabels[field.type]}</Badge>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{field.totalAnswers} answers</span>
                    <span className="font-medium">{percentage}%</span>
                  </div>

                  <Progress value={percentage} className="mt-2" />
                </article>
              );
            })}

            {summary.fields.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No fields found for this form.
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
