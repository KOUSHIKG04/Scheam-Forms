import Link from "next/link";
import { Button } from "~/components/ui/button";
import { api } from "~/trpc/server";

export const dynamic = "force-dynamic";

type ExplorePageProps = {
  searchParams: Promise<{ page?: string }>;
};

function readPage(value: string | undefined) {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const query = await searchParams;
  const page = readPage(query.page);
  const forms = await api.forms.listPublic.query({ page, pageSize: 24 });

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-6 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold">Explore forms</h1>
        <p className="mt-2 text-muted-foreground">
          Discover public forms created by the community.
        </p>
      </header>

      {forms.items.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <p className="font-medium">No public forms yet</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {forms.items.map((form) => (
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

      {forms.totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-between" aria-label="Explore pages">
          <p className="text-sm text-muted-foreground">
            Page {forms.page} of {forms.totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" asChild={forms.page > 1} disabled={forms.page <= 1}>
              {forms.page > 1 ? (
                <Link href={`/explore?page=${forms.page - 1}`}>Previous</Link>
              ) : (
                <span>Previous</span>
              )}
            </Button>
            <Button
              variant="outline"
              asChild={forms.page < forms.totalPages}
              disabled={forms.page >= forms.totalPages}
            >
              {forms.page < forms.totalPages ? (
                <Link href={`/explore?page=${forms.page + 1}`}>Next</Link>
              ) : (
                <span>Next</span>
              )}
            </Button>
          </div>
        </nav>
      )}
    </main>
  );
}
