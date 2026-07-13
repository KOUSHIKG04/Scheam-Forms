"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RouterOutputs } from "@repo/trpc/client";
import { CalendarClockIcon, EyeIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { trpc } from "~/trpc/client";

type ResponseList = RouterOutputs["responses"]["list"];

type ResponseTableProps = {
  formId: string;
  responses: ResponseList;
};

function formatSubmittedAt(value: string | Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function ResponseTable({ formId, responses }: ResponseTableProps) {
  const router = useRouter();
  const removeResponse = trpc.responses.remove.useMutation({
    onSuccess() {
      toast.success("Response deleted");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const firstResult = (responses.page - 1) * responses.pageSize + 1;
  const lastResult = Math.min(responses.page * responses.pageSize, responses.total);

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="flex flex-col justify-between gap-2 border-b px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-semibold">Submissions</h2>
          <p className="text-sm text-muted-foreground">Newest responses appear first.</p>
        </div>
        <p className="text-sm text-muted-foreground">
          Showing {firstResult}–{lastResult} of {responses.total}
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Response</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead className="text-right">Answers</TableHead>
            <TableHead className="text-right">Status</TableHead>
            <TableHead className="w-14 pr-5">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {responses.items.map((response, index) => {
            const responseNumber =
              responses.total - ((responses.page - 1) * responses.pageSize + index);

            return (
              <TableRow key={response.id}>
                <TableCell className="pl-5 font-medium">#{responseNumber}</TableCell>
                <TableCell>
                  <span className="inline-flex items-center gap-2">
                    <CalendarClockIcon className="size-4 text-muted-foreground" />
                    {formatSubmittedAt(response.createdAt)}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{response.answerCount}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline">Received</Badge>
                </TableCell>
                <TableCell className="pr-5 text-right">
                  <AlertDialog>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Response actions">
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/forms/${formId}/responses/${response.id}`}>
                            <EyeIcon />
                            View response
                          </Link>
                        </DropdownMenuItem>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={(event) => event.preventDefault()}
                          >
                            <Trash2Icon />
                            Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this response?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This permanently removes the submission and all of its answers. This
                          action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={removeResponse.isPending}
                          onClick={() => removeResponse.mutate({ formId, responseId: response.id })}
                        >
                          {removeResponse.isPending ? "Deleting…" : "Delete response"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {responses.totalPages > 1 && (
        <nav
          aria-label="Response pages"
          className="flex items-center justify-between gap-4 border-t px-5 py-4"
        >
          <p className="text-sm text-muted-foreground">
            Page {responses.page} of {responses.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              asChild={responses.page > 1}
              disabled={responses.page <= 1}
            >
              {responses.page > 1 ? (
                <Link href={`/forms/${formId}/responses?page=${responses.page - 1}`}>Previous</Link>
              ) : (
                <span>Previous</span>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              asChild={responses.page < responses.totalPages}
              disabled={responses.page >= responses.totalPages}
            >
              {responses.page < responses.totalPages ? (
                <Link href={`/forms/${formId}/responses?page=${responses.page + 1}`}>Next</Link>
              ) : (
                <span>Next</span>
              )}
            </Button>
          </div>
        </nav>
      )}
    </section>
  );
}
