import Link from "next/link";
import {
  isEmptyAnswer,
  type AnswerValue,
} from "@repo/trpc/server/routes/responses/response-schema";
import { ArrowLeftIcon, CalendarClockIcon, CheckCircle2Icon, InboxIcon } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { requireUser } from "~/lib/auth";
import { api } from "~/trpc/server";

type ResponseDetailPageProps = {
  params: Promise<{ formId: string; responseId: string }>;
};

const fieldTypeLabels = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  single_select: "Single select",
  multi_select: "Multi select",
} as const;

function formatSubmittedAt(value: string | Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(value));
}

function AnswerDisplay({ value }: { value: AnswerValue }) {
  if (isEmptyAnswer(value)) {
    return <span className="italic text-muted-foreground">Not answered</span>;
  }

  if (Array.isArray(value)) {
    return (
      <div className="flex flex-wrap gap-2">
        {value.map((item) => (
          <Badge key={item} variant="secondary">
            {item}
          </Badge>
        ))}
      </div>
    );
  }

  return <p className="whitespace-pre-wrap break-words text-base font-medium">{value}</p>;
}

export default async function ResponseDetailPage({ params }: ResponseDetailPageProps) {
  await requireUser();
  const { formId, responseId } = await params;
  const [form, response] = await Promise.all([
    api.forms.getById.query({ id: formId }),
    api.responses.getById.query({ formId, responseId }),
  ]);

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-4xl">
        <Button variant="ghost" asChild className="mb-5">
          <Link href={`/forms/${formId}/responses`}>
            <ArrowLeftIcon />
            All responses
          </Link>
        </Button>

        <header className="mb-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <Badge variant="secondary">
                  <CheckCircle2Icon />
                  Received
                </Badge>
                <span className="text-xs text-muted-foreground">ID {response.id.slice(0, 8)}</span>
              </div>
              <p className="text-sm font-medium text-primary">Response details</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight">{form.title}</h1>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarClockIcon className="size-4" />
                Submitted {formatSubmittedAt(response.createdAt)}
              </p>
            </div>

            <Button variant="outline" asChild>
              <Link href={`/forms/${formId}/responses`}>
                <InboxIcon />
                Response inbox
              </Link>
            </Button>
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Submitted answers</CardTitle>
            <p className="text-sm text-muted-foreground">
              {response.answers.length} {response.answers.length === 1 ? "answer" : "answers"}
            </p>
          </CardHeader>
          <Separator />
          <CardContent className="space-y-0 px-0">
            {response.answers.map((answer, index) => (
              <article key={answer.fieldId} className="border-b px-6 py-5 last:border-b-0">
                <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Question {index + 1}
                    </p>
                    <h2 className="mt-1 font-medium">{answer.label}</h2>
                  </div>
                  <Badge variant="outline">{fieldTypeLabels[answer.type]}</Badge>
                </div>
                <AnswerDisplay value={answer.value} />
              </article>
            ))}

            {response.answers.length === 0 && (
              <div className="px-6 py-14 text-center">
                <p className="font-medium">This response has no saved answers</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The respondent submitted the form without answering optional questions.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
