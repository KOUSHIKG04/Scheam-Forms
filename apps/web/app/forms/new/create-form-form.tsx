"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "~/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/components/ui/form";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { trpc } from "~/trpc/client";

const createFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must contain at least 3 characters")
    .max(120, "Title cannot exceed 120 characters"),
  description: z.string().trim().max(2000, "Description cannot exceed 2000 characters").optional(),
});

type CreateFormValues = z.infer<typeof createFormSchema>;

export function CreateFormForm() {
  const router = useRouter();

  const form = useForm<CreateFormValues>({
    resolver: zodResolver(createFormSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  const createForm = trpc.forms.create.useMutation({
    onSuccess(createdForm) {
      toast.success(`"${createdForm.title}" was created`);
      router.push("/");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function onSubmit(values: CreateFormValues) {
    createForm.mutate(values);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Customer feedback" autoFocus {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="What would you like to learn?" rows={5} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-3">
          <Button variant="outline" asChild>
            <Link href="/">Cancel</Link>
          </Button>

          <Button type="submit" disabled={createForm.isPending}>
            {createForm.isPending && <Spinner />}
            {createForm.isPending ? "Creating..." : "Create form"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
