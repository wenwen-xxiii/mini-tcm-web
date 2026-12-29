"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ApiError,
  regenerateComponentDoc,
  saveComponentDoc,
  uploadComponentDoc,
} from "@/lib/api";
import type { Component, ComponentDoc } from "@/lib/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-md" />,
});

function buildDefaultTemplate(component: Component): string {
  const slug = component.slug || component.name.toLowerCase().replace(/\s+/g, "-");
  return `---
component: ${component.name}
route: ${component.route}
test_ids:
  - ${slug}-container
  - ${slug}-submit
---

## Inputs
- Describe user inputs, fields, or interactive controls.

## Validations
- Describe client/server validation rules and error messages.

## States
- Idle, loading, empty, error, and success states.

## Expected Behavior
- Describe observable outcomes and navigation after interaction.
`;
}

export function DocEditorPanel({
  component,
  canEdit,
}: {
  component: Component;
  canEdit: boolean;
}) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestDoc: ComponentDoc | null = component.current_doc ?? component.docs?.[0] ?? null;

  const [markdown, setMarkdown] = useState<string>(
    () => latestDoc?.markdown_content ?? buildDefaultTemplate(component)
  );
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const saveMutation = useMutation({
    mutationFn: (content: string) => saveComponentDoc(component.id, content),
    onSuccess: (doc) => {
      setValidationErrors([]);
      queryClient.invalidateQueries({ queryKey: ["component", String(component.id)] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Saved doc v${doc.version}. AI test generation queued.`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.errors) {
        const flat = Object.values(error.errors).flat();
        setValidationErrors(flat);
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to save component doc."
      );
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadComponentDoc(component.id, file),
    onSuccess: (doc) => {
      setMarkdown(doc.markdown_content);
      setValidationErrors([]);
      queryClient.invalidateQueries({ queryKey: ["component", String(component.id)] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Uploaded doc v${doc.version}. AI test generation queued.`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.errors) {
        setValidationErrors(Object.values(error.errors).flat());
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to upload Markdown file."
      );
    },
  });

  const regenerateMutation = useMutation({
    mutationFn: (docId: number) => regenerateComponentDoc(component.id, docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["component", String(component.id)] });
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("AI test regeneration queued.");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to queue regeneration."
      );
    },
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileCode2 className="size-4" />
                Component Documentation (Markdown)
              </CardTitle>
              {latestDoc ? (
                <Badge variant="outline">v{latestDoc.version}</Badge>
              ) : (
                <Badge variant="outline">Not saved yet</Badge>
              )}
              {latestDoc && (
                <Badge
                  variant="outline"
                  className={
                    latestDoc.generation_status === "completed"
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : latestDoc.generation_status === "failed"
                        ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
                        : "border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
                  }
                >
                  {latestDoc.generation_status === "processing" && (
                    <Loader2 className="mr-1 size-3 animate-spin" />
                  )}
                  {latestDoc.generation_status === "completed" && (
                    <CheckCircle2 className="mr-1 size-3" />
                  )}
                  AI: {latestDoc.generation_status}
                </Badge>
              )}
            </div>
            <CardDescription>
              Use the standard YAML frontmatter template. Saving automatically triggers
              pgvector similarity search and AI test proposal generation. Press{" "}
              <kbd className="rounded border px-1 text-[10px]">Esc</kbd> then{" "}
              <kbd className="rounded border px-1 text-[10px]">Tab</kbd> to exit editor focus.
            </CardDescription>
          </div>

          {canEdit && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,text/markdown,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    uploadMutation.mutate(file);
                    e.target.value = "";
                  }
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={uploadMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload />
                {uploadMutation.isPending ? "Uploading..." : "Upload .md"}
              </Button>
              {latestDoc && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={regenerateMutation.isPending}
                  onClick={() => regenerateMutation.mutate(latestDoc.id)}
                >
                  <Sparkles />
                  {regenerateMutation.isPending ? "Queuing..." : "Regenerate AI"}
                </Button>
              )}
              <Button
                size="sm"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate(markdown)}
              >
                <Save />
                {saveMutation.isPending ? "Saving..." : "Save & Generate"}
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {validationErrors.length > 0 && (
            <div className="rounded-md border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive">
              <div className="mb-1 flex items-center gap-1.5 font-medium">
                <AlertCircle className="size-4" />
                Frontmatter or template validation failed
              </div>
              <ul className="list-inside list-disc space-y-0.5 text-xs">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {latestDoc?.generation_status === "failed" && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-destructive/50 bg-destructive/5 p-3 text-sm">
              <div className="space-y-0.5">
                <p className="font-medium text-destructive">
                  AI test generation failed for v{latestDoc.version}
                </p>
                <p className="text-xs text-muted-foreground">
                  {latestDoc.generation_error || "Unexpected provider error."}
                </p>
              </div>
              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => regenerateMutation.mutate(latestDoc.id)}
                >
                  <RefreshCw />
                  Retry
                </Button>
              )}
            </div>
          )}

          <div className="overflow-hidden rounded-md border">
            <MonacoEditor
              height="380px"
              defaultLanguage="markdown"
              value={markdown}
              onChange={(val) => setMarkdown(val ?? "")}
              options={{
                readOnly: !canEdit,
                minimap: { enabled: false },
                wordWrap: "on",
                fontSize: 13,
                scrollBeyondLastLine: false,
                padding: { top: 12, bottom: 12 },
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
