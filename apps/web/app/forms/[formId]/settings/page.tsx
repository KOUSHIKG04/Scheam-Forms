import Link from "next/link";
import { TRPCClientError } from "@repo/trpc/client";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, SlidersHorizontalIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { requireUser } from "~/lib/auth";
import { api } from "~/trpc/server";
import { FormSettings } from "../edit/form-settings";

type FormSettingsPageProps = {
  params: Promise<{ formId: string }>;
};

export default async function FormSettingsPage({ params }: FormSettingsPageProps) {
  await requireUser();
  const { formId } = await params;
  const form = await api.forms.getById.query({ id: formId }).catch((error: unknown) => {
    if (error instanceof TRPCClientError && error.data?.code === "NOT_FOUND") {
      notFound();
    }
    throw error;
  });

  return (
    <main className="min-h-screen bg-muted/30 px-6 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <Button variant="ghost" asChild className="mb-5">
          <Link href={`/forms/${formId}/edit`}>
            <ArrowLeftIcon />
            Back to builder
          </Link>
        </Button>

        <header className="mb-8 flex items-start gap-4">
          <div className="flex size-11 items-center justify-center rounded-xl border bg-card shadow-sm">
            <SlidersHorizontalIcon className="size-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-primary">Form settings</p>
            <h1 className="text-3xl font-semibold tracking-tight">{form.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage form details, visibility, publishing, and deletion.
            </p>
          </div>
        </header>

        <FormSettings form={form} />
      </div>
    </main>
  );
}
