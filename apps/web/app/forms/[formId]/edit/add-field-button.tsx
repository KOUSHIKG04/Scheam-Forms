"use client";

import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { trpc } from "~/trpc/client";

type AddFieldButtonProps = {
  formId: string;
};

export function AddFieldButton({ formId }: AddFieldButtonProps) {
  const router = useRouter();

  const createField = trpc.fields.create.useMutation({
    onSuccess() {
      toast.success("Field added");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function handleAddField() {
    createField.mutate({
      formId,
      type: "short_text",
      label: "Untitled question",
      required: false,
      settings: {
        placeholder: "Enter your answer",
      },
    });
  }

  return (
    <Button type="button" onClick={handleAddField} disabled={createField.isPending}>
      {createField.isPending ? <Spinner /> : <PlusIcon />}
      {createField.isPending ? "Adding..." : "Add field"}
    </Button>
  );
}
