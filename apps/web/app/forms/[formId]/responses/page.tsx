import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  ClipboardListIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileCheck2Icon,
  InboxIcon,
  Settings2Icon,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { requireUser } from "~/lib/auth";
import { api } from "~/trpc/server";
import { env } from "~/env";
import { ResponseTable } from "./response-table";

type ResponsesPageProps = {
  params: Promise<{ formId: string }>;
  searchParams: Promise<{ page?: string }>;
};

const PAGE_SIZE = 20;

function readPage(value: string | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export default async function ResponsesPage({ params, searchParams }: ResponsesPageProps) {
  await requireUser();

  const [{ formId }, query] = await Promise.all([params, searchParams]);
  const page = readPage(query.page);
  const [form, responses] = await Promise.all([
    api.forms.getById.query({ id: formId }),
    api.responses.list.query({ formId, page, pageSize: PAGE_SIZE }),
  ]);
  const apiBaseUrl = (env.NEXT_PUBLIC_API_URL ?? "").replace(/\/trpc\/?$/, "");

  if (responses.totalPages > 0 && page > responses.totalPages) {
    redirect(`/forms/${formId}/responses?page=${responses.totalPages}`);
  }

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <Button variant="ghost" asChild className="mb-5">
          <Link href={`/forms/${formId}/edit`}>
            <ArrowLeftIcon />
            Back to builder
          </Link>
        </Button>

        <header className="mb-6 rounded-xl border bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{form.status}</Badge>
                <Badge variant="outline">{form.visibility}</Badge>
              </div>
              <p className="text-sm font-medium text-primary">Response inbox</p>
              <h1 className="mt-1 truncate text-3xl font-semibold tracking-tight">{form.title}</h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Review submissions and monitor how people are responding to your form.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <a href={`${apiBaseUrl}/api/forms/${formId}/responses/export`}>
                  <DownloadIcon />
                  Export CSV
                </a>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/forms/${formId}/analytics`}>
                  <BarChart3Icon />
                  Analytics
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/forms/${formId}/settings`}>
                  <Settings2Icon />
                  Settings
                </Link>
              </Button>
              {form.status === "published" && (
                <Button asChild>
                  <Link href={`/forms/${formId}`} target="_blank">
                    Open form
                    <ExternalLinkIcon />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </header>

        <section className="mb-6 grid gap-4 sm:grid-cols-3">
          <Card className="gap-3 py-5">
            <CardHeader className="flex grid-cols-none flex-row items-center justify-between px-5">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total responses
              </CardTitle>
              <ClipboardListIcon className="size-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-5">
              <p className="text-3xl font-semibold tabular-nums">{responses.total}</p>
            </CardContent>
          </Card>

          <Card className="gap-3 py-5">
            <CardHeader className="flex grid-cols-none flex-row items-center justify-between px-5">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Page responses
              </CardTitle>
              <FileCheck2Icon className="size-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-5">
              <p className="text-3xl font-semibold tabular-nums">{responses.items.length}</p>
            </CardContent>
          </Card>

          <Card className="gap-3 py-5">
            <CardHeader className="flex grid-cols-none flex-row items-center justify-between px-5">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Form state
              </CardTitle>
              <InboxIcon className="size-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="px-5">
              <p className="text-lg font-semibold capitalize">{form.status}</p>
              <p className="mt-1 text-xs text-muted-foreground capitalize">
                {form.visibility} visibility
              </p>
            </CardContent>
          </Card>
        </section>

        {responses.items.length === 0 ? (
          <section className="rounded-xl border bg-card shadow-sm">
            <Empty className="min-h-96 border-0">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <InboxIcon />
                </EmptyMedia>
                <EmptyTitle>No responses yet</EmptyTitle>
                <EmptyDescription>
                  Publish and share your form. New submissions will appear here automatically.
                </EmptyDescription>
              </EmptyHeader>
              {form.status === "published" && (
                <Button asChild>
                  <Link href={`/forms/${formId}`} target="_blank">
                    Open public form
                    <ExternalLinkIcon />
                  </Link>
                </Button>
              )}
            </Empty>
          </section>
        ) : (
          <ResponseTable formId={formId} responses={responses} />
        )}
      </div>
    </main>
  );
}
