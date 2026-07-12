import Link from "next/link";
import { Button } from "~/components/ui/button";

export default function FormNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">Form unavailable</h1>

        <p className="mt-2 text-muted-foreground">
          This form does not exist, has been unpublished, or is no longer accepting responses.
        </p>

        <Button asChild className="mt-6">
          <Link href="/explore">Explore public forms</Link>
        </Button>
      </div>
    </main>
  );
}
