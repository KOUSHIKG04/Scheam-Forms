import Link from "next/link";
import { api } from "~/trpc/server";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const forms = await api.forms.listPublic.query();

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold">Explore forms</h1>
        <p className="mt-2 text-muted-foreground">
          Discover public forms created by the community.
        </p>
      </header>

      {forms.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <p className="font-medium">No public forms yet</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {forms.map((form) => (
            <Link
              key={form.id}
              href={`/forms/${form.id}`}
              className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
            >
              <h2 className="font-medium">{form.title}</h2>

              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                {form.description || "No description"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
