import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { CreateFormForm } from "./create-form-form";
import { requireUser } from "~/lib/auth";

export default async function NewFormPage() {
  await requireUser();
  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-6 py-12">
      <Button variant="ghost" asChild className="mb-6">
        <Link href="/">
          <ArrowLeftIcon />
          Back
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Create a form</CardTitle>
          <CardDescription>
            Add the basic details. Questions will be added in the next step.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CreateFormForm />
        </CardContent>
      </Card>
    </main>
  );
}
