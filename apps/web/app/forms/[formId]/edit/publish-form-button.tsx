"use client";

import { useRouter } from "next/navigation";
import { SendIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { trpc } from "~/trpc/client";

type PublishFormButtonProps = {
  formId: string;
};

export function PublishFormButton({ formId }: PublishFormButtonProps) {
  const router = useRouter();

  const publishForm = trpc.forms.publish.useMutation({
    onSuccess() {
      toast.success("Form published");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  return (
    <Button
      type="button"
      onClick={() => publishForm.mutate({ id: formId })}
      disabled={publishForm.isPending}
    >
      {publishForm.isPending ? <Spinner /> : <SendIcon />}
      Publish
    </Button>
  );
}
