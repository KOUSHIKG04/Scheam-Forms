"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { RouterOutputs } from "@repo/trpc/client";
import { useRouter } from "next/navigation";
import {
  CopyIcon,
  ExternalLinkIcon,
  Globe2Icon,
  SaveIcon,
  SendIcon,
  Trash2Icon,
} from "lucide-react";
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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Spinner } from "~/components/ui/spinner";
import { Textarea } from "~/components/ui/textarea";
import { trpc } from "~/trpc/client";

type Form = RouterOutputs["forms"]["getById"];
type Visibility = Form["visibility"];

type FormSettingsProps = {
  form: Form;
};

type EditableSettings = Pick<Form, "title" | "description" | "visibility">;

export function FormSettings({ form }: FormSettingsProps) {
  const editorKey = `${form.id}:${form.title}:${form.description}:${form.visibility}:${form.status}`;
  return <FormSettingsEditor key={editorKey} form={form} />;
}

function FormSettingsEditor({ form }: FormSettingsProps) {
  const router = useRouter();
  const initialSettings = (): EditableSettings => ({
    title: form.title,
    description: form.description,
    visibility: form.visibility,
  });
  const [settings, setSettings] = useState(initialSettings);
  const [savedSettings, setSavedSettings] = useState(initialSettings);

  const hasChanges = useMemo(
    () =>
      settings.title !== savedSettings.title ||
      settings.description !== savedSettings.description ||
      settings.visibility !== savedSettings.visibility,
    [savedSettings, settings],
  );

  const updateForm = trpc.forms.update.useMutation({
    onSuccess(savedForm) {
      const nextSettings = {
        title: savedForm.title,
        description: savedForm.description,
        visibility: savedForm.visibility,
      } satisfies EditableSettings;
      setSettings(nextSettings);
      setSavedSettings(nextSettings);
      toast.success("Form settings saved");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const publishForm = trpc.forms.publish.useMutation({
    onSuccess() {
      toast.success("Form published");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const unpublishForm = trpc.forms.unpublish.useMutation({
    onSuccess() {
      toast.success("Form unpublished");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  const removeForm = trpc.forms.remove.useMutation({
    onSuccess() {
      toast.success("Form deleted");
      router.push("/");
      router.refresh();
    },
    onError(error) {
      toast.error(error.message);
    },
  });

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedTitle = settings.title.trim();

    if (normalizedTitle.length < 3) {
      toast.error("Title must contain at least 3 characters");
      return;
    }

    updateForm.mutate({
      id: form.id,
      title: normalizedTitle,
      description: settings.description.trim(),
      visibility: settings.visibility,
    });
  }

  function publish() {
    if (hasChanges) {
      toast.error("Save your pending settings before publishing");
      return;
    }
    publishForm.mutate({ id: form.id });
  }

  function unpublish() {
    if (hasChanges) {
      toast.error("Save your pending settings before unpublishing");
      return;
    }
    unpublishForm.mutate({ id: form.id });
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/forms/${form.id}`);
      toast.success("Share link copied");
    } catch {
      toast.error("Unable to copy the share link");
    }
  }

  const publicationPending = publishForm.isPending || unpublishForm.isPending;
  const publicationDisabled = publicationPending || updateForm.isPending || hasChanges;

  return (
    <div className="grid gap-6">
      <Card>
        <form onSubmit={saveSettings}>
          <CardHeader>
            <CardTitle>General</CardTitle>
            <CardDescription>
              Update the name and description shown to people opening this form.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="form-title">Form title</Label>
              <Input
                id="form-title"
                value={settings.title}
                onChange={(event) =>
                  setSettings((current) => ({ ...current, title: event.target.value }))
                }
                maxLength={120}
                placeholder="Customer feedback"
              />
              <p className="text-xs text-muted-foreground">
                {settings.title.length}/120 characters
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="form-description">Description</Label>
              <Textarea
                id="form-description"
                value={settings.description}
                onChange={(event) =>
                  setSettings((current) => ({ ...current, description: event.target.value }))
                }
                maxLength={2000}
                rows={5}
                placeholder="Tell respondents what this form is about."
              />
              <p className="text-xs text-muted-foreground">
                {settings.description.length}/2000 characters
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="form-visibility">Visibility</Label>
              <Select
                value={settings.visibility}
                onValueChange={(value: Visibility) =>
                  setSettings((current) => ({ ...current, visibility: value }))
                }
              >
                <SelectTrigger id="form-visibility" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unlisted">Unlisted — direct link only</SelectItem>
                  <SelectItem value="public">Public — visible in Explore</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Visibility affects discovery. Draft forms remain unavailable regardless of this
                setting.
              </p>
            </div>
          </CardContent>

          <CardFooter className="mt-6 justify-end border-t">
            <Button
              type="submit"
              disabled={!hasChanges || updateForm.isPending || settings.title.trim().length < 3}
            >
              {updateForm.isPending ? <Spinner /> : <SaveIcon />}
              Save changes
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid gap-2">
              <CardTitle>Publishing</CardTitle>
              <CardDescription>
                Control whether the form can receive responses and share its public link.
              </CardDescription>
            </div>
            <Badge variant={form.status === "published" ? "default" : "secondary"}>
              {form.status === "published" ? "Published" : "Draft"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <Globe2Icon className="mt-0.5 size-5 text-muted-foreground" />
              <div>
                <p className="font-medium">
                  {form.status === "published"
                    ? "This form is accepting responses"
                    : "This form is private"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {form.status === "published"
                    ? `It is ${form.visibility} and available through its share link.`
                    : "Publish the form when its questions and settings are ready."}
                </p>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="mt-6 flex-wrap justify-between gap-3 border-t">
          <div className="flex flex-wrap gap-2">
            {form.status === "published" && (
              <>
                <Button type="button" variant="outline" onClick={copyShareLink}>
                  <CopyIcon />
                  Copy link
                </Button>
                <Button type="button" variant="outline" asChild>
                  <a href={`/forms/${form.id}`} target="_blank" rel="noreferrer">
                    <ExternalLinkIcon />
                    Open form
                  </a>
                </Button>
              </>
            )}
          </div>

          {form.status === "published" ? (
            <Button
              type="button"
              variant="outline"
              disabled={publicationDisabled}
              onClick={unpublish}
            >
              {unpublishForm.isPending ? <Spinner /> : <Globe2Icon />}
              Unpublish
            </Button>
          ) : (
            <Button type="button" disabled={publicationDisabled} onClick={publish}>
              {publishForm.isPending ? <Spinner /> : <SendIcon />}
              Publish form
            </Button>
          )}
        </CardFooter>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-destructive">Danger zone</CardTitle>
          <CardDescription>
            Deleting a form permanently removes its fields, responses, and analytics.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-end border-t">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive">
                <Trash2Icon />
                Delete form
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{form.title}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. All questions and submitted responses will be
                  permanently deleted.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => removeForm.mutate({ id: form.id })}
                >
                  {removeForm.isPending ? <Spinner /> : <Trash2Icon />}
                  Delete permanently
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>
    </div>
  );
}
