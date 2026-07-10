import { api } from "~/trpc/server";
import Link from "next/link";
import { PlusIcon } from "lucide-react";
import { Button } from "~/components/ui/button";

export default async function Home() {
  const { status } = await api.health.getHealth.query();
  const forms = await api.forms.list.query();

  return (
    <main className="min-h-screen flex justify-center items-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Schema Forms</h1>
        <div>
          <Button asChild>
            <Link href="/forms/new">
              <PlusIcon />
              New form
            </Link>
          </Button>
        </div>

        <div></div>
        <h2>Server Status: {status}</h2>
        <div>
          {forms.map((form) => (
            <div key={form.id}>
              <Link href={`/forms/${form.id}/edit`} className="font-medium">
                {form.title}
              </Link>
              <p>{form.description}</p>
              <span>{form.status}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
