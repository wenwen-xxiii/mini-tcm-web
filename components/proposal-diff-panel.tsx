"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ExternalLink,
  GitBranch,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { TestCaseStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { approveProposal, rejectProposal, retryGitSync } from "@/lib/api";
import type { TestCaseProposal } from "@/lib/types";

const MonacoDiffEditor = dynamic(
  () => import("@monaco-editor/react").then((m) => m.DiffEditor),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[300px] w-full rounded-md" />,
  }
);

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <Skeleton className="h-[300px] w-full rounded-md" />,
});

export function ProposalDiffPanel({
  proposal,
  canReview,
}: {
  proposal: TestCaseProposal;
  canReview: boolean;
}) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(proposal.proposed_title);
  const [editedScript, setEditedScript] = useState(proposal.proposed_script);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  const originalScript =
    proposal.target_test_case?.playwright_script ??
    "// New test case (no previous approved script)";

  const approveMutation = useMutation({
    mutationFn: () =>
      approveProposal(proposal.id, {
        version: proposal.version,
        title: isEditing ? editedTitle : undefined,
        playwright_script: isEditing ? editedScript : undefined,
      }),
    onSuccess: (res) => {
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({
        queryKey: ["component", String(proposal.component_id)],
      });
      queryClient.invalidateQueries({
        queryKey: ["test-cases", String(proposal.component_id)],
      });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(
        `Approved and queued PR on branch ${res.git_sync.branch_name}.`
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to approve proposal."
      );
    },
  });

  const rejectMutation = useMutation({
    mutationFn: () =>
      rejectProposal(proposal.id, {
        version: proposal.version,
        rejection_reason: rejectReason.trim() || undefined,
      }),
    onSuccess: () => {
      setShowRejectInput(false);
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({
        queryKey: ["component", String(proposal.component_id)],
      });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Proposal rejected. Update the component doc and regenerate.");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to reject proposal."
      );
    },
  });

  const retrySyncMutation = useMutation({
    mutationFn: (syncId: number) => retryGitSync(syncId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      queryClient.invalidateQueries({
        queryKey: ["component", String(proposal.component_id)],
      });
      toast.success("Git PR sync re-queued.");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to retry Git sync."
      );
    },
  });

  const latestSync = proposal.git_sync_records?.[0];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-base">{proposal.proposed_title}</CardTitle>
            <TestCaseStatusBadge status={proposal.status} />
            <Badge variant="outline" className="font-mono text-[11px]">
              {proposal.ai_provider} / {proposal.ai_model}
            </Badge>
            {proposal.target_test_case_id ? (
              <Badge variant="secondary">Update #{proposal.target_test_case_id}</Badge>
            ) : (
              <Badge variant="secondary">New test case</Badge>
            )}
          </div>
          <CardDescription>
            {proposal.component_name ? `${proposal.component_name} · ` : ""}
            Expected: {proposal.proposed_expected_result}
          </CardDescription>
        </div>

        {canReview && proposal.status === "pending_review" && (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              disabled={approveMutation.isPending}
              onClick={() => approveMutation.mutate()}
            >
              <Check />
              {approveMutation.isPending
                ? "Approving..."
                : isEditing
                  ? "Save & Approve"
                  : "Approve"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing((prev) => !prev)}
            >
              <Pencil />
              {isEditing ? "View Diff" : "Edit"}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={rejectMutation.isPending}
              onClick={() => setShowRejectInput((prev) => !prev)}
            >
              <X />
              Reject
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {showRejectInput && proposal.status === "pending_review" && (
          <div className="flex flex-col gap-2 rounded-md border bg-muted/40 p-3 sm:flex-row">
            <Input
              placeholder="Optional rejection reason (e.g., clarify doc validation rules)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <Button
              variant="destructive"
              size="sm"
              disabled={rejectMutation.isPending}
              onClick={() => rejectMutation.mutate()}
            >
              Confirm Reject
            </Button>
          </div>
        )}

        {isEditing ? (
          <div className="space-y-3">
            <Input
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              aria-label="Edited test case title"
            />
            <div className="overflow-hidden rounded-md border">
              <MonacoEditor
                height="300px"
                defaultLanguage="typescript"
                value={editedScript}
                onChange={(val) => setEditedScript(val ?? "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 12,
                  scrollBeyondLastLine: false,
                }}
              />
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-md border">
            <MonacoDiffEditor
              height="300px"
              language="typescript"
              original={originalScript}
              modified={proposal.proposed_script}
              options={{
                readOnly: true,
                renderSideBySide: true,
                minimap: { enabled: false },
                fontSize: 12,
                scrollBeyondLastLine: false,
              }}
            />
          </div>
        )}

        <div className="grid gap-3 text-xs md:grid-cols-2">
          <div>
            <p className="mb-1 font-semibold uppercase tracking-wider text-muted-foreground">
              Proposed Steps
            </p>
            <ol className="list-inside list-decimal space-y-0.5 text-muted-foreground">
              {proposal.proposed_steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>

          {latestSync && (
            <div className="rounded-md border bg-muted/30 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-medium">
                  <GitBranch className="size-3.5" />
                  <span className="font-mono">{latestSync.branch_name}</span>
                </div>
                <Badge variant="outline">{latestSync.status}</Badge>
              </div>
              {latestSync.pr_url && (
                <a
                  href={latestSync.pr_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-primary underline"
                >
                  Open PR #{latestSync.pr_number}
                  <ExternalLink className="size-3" />
                </a>
              )}
              {latestSync.status === "failed" && (
                <div className="mt-2 flex items-center justify-between gap-2 text-destructive">
                  <span className="truncate">
                    {latestSync.error_message || "Git sync failed"}
                  </span>
                  {canReview && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={retrySyncMutation.isPending}
                      onClick={() => retrySyncMutation.mutate(latestSync.id)}
                    >
                      <RefreshCw />
                      Retry PR
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
