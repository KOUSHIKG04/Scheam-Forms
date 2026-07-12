import Link from "next/link";
import { FileTextIcon, LogInIcon, PlusIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { api } from "~/trpc/server";
import { LogoutButton } from "./logout-button";

type HomeProps = {
  searchParams: Promise<{ authError?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const [{ authError }, user] = await Promise.all([
    searchParams,
    api.auth.me.query().catch(() => null),
  ]);
  const forms = user ? await api.forms.list.query() : [];
  const providers = user ? [] : await api.auth.getSupportedAuthenticationProviders.query();
  const initials = user?.fullName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main className="min-h-screen bg-muted/30 px-6 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-primary">SchemaForms</p>
            <h1 className="text-3xl font-semibold">Your forms</h1>
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <Avatar>
                {user.profileImageUrl && <AvatarImage src={user.profileImageUrl} alt="" />}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium">{user.fullName}</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <LogoutButton />
            </div>
          )}
        </header>

        {authError && (
          <Alert variant="destructive" className="mb-6">
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>Please try signing in with Google again.</AlertDescription>
          </Alert>
        )}

        {!user ? (
          <section className="mx-auto max-w-lg rounded-xl border bg-card p-8 text-center shadow-sm">
            <LogInIcon className="mx-auto mb-4 size-8 text-muted-foreground" />
            <h2 className="text-xl font-semibold">Sign in to manage forms</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Your drafts, fields, publishing controls, and analytics are private to your account.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              {providers.map((provider) => (
                <Button asChild key={provider.provider}>
                  <a href={provider.authUrl}>{provider.displayText}</a>
                </Button>
              ))}
              {providers.length === 0 && (
                <p className="text-sm text-muted-foreground">No sign-in provider is configured.</p>
              )}
            </div>
          </section>
        ) : (
          <section>
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {forms.length} {forms.length === 1 ? "form" : "forms"}
              </p>
              <Button asChild>
                <Link href="/forms/new">
                  <PlusIcon />
                  New form
                </Link>
              </Button>
            </div>

            {forms.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-card p-12 text-center">
                <FileTextIcon className="mx-auto mb-3 size-8 text-muted-foreground" />
                <h2 className="font-medium">No forms yet</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Create your first form to start collecting responses.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {forms.map((form) => (
                  <Link
                    key={form.id}
                    href={`/forms/${form.id}/edit`}
                    className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-medium">{form.title}</h2>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {form.description || "No description"}
                        </p>
                      </div>
                      <span className="rounded-full border px-2 py-0.5 text-xs capitalize">
                        {form.status}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
