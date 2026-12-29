"use client";

import { use } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Bug,
  ExternalLink,
  FileVideo,
  Image as ImageIcon,
  RefreshCw,
  Terminal,
} from "lucide-react";
import { toast } from "sonner";

import { TestRunStatusBadge } from "@/components/status-badges";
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
import { createJiraBug, getCurrentUser, getTestRun } from "@/lib/api";

export default function RunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    staleTime: 60_000,
  });

  const canFileJira = user?.role === "admin" || user?.role === "member";

  const { data: run, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["run", id],
    queryFn: () => getTestRun(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "queued" || status === "running" ? 2500 : false;
    },
  });

  const jiraMutation = useMutation({
    mutationFn: (resultId: number) => createJiraBug(resultId),
    onSuccess: (issue) => {
      queryClient.invalidateQueries({ queryKey: ["run", id] });
      toast.success(`Filed Jira bug ${issue.jira_key}.`);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to file Jira bug."
      );
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/runs"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Test Runs
        </Link>
      </div>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load test run #{id}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Could not load run."}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : isLoading || !run ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl">Test Run #{run.id}</CardTitle>
                  <TestRunStatusBadge status={run.status} />
                  {(run.browsers ?? ["chromium"]).map((b) => (
                    <Badge key={b} variant="secondary">
                      {b}
                    </Badge>
                  ))}
                </div>
                <CardDescription>
                  {run.component_name || run.suite_name || "Full Suite"}
                  {run.target_url ? ` · Target: ${run.target_url}` : ""}
                </CardDescription>
              </div>
              <div className="flex items-center gap-4 text-sm font-medium">
                <span className="text-emerald-600">
                  {run.passed_count} passed
                </span>
                <span className="text-red-600">{run.failed_count} failed</span>
                <span className="text-amber-600">
                  {run.flaky_count ?? 0} flaky
                </span>
              </div>
            </CardHeader>
          </Card>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Test Results & Artifacts</h2>
            {(run.results ?? []).length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No per-test results recorded yet.
                </CardContent>
              </Card>
            ) : (
              (run.results ?? []).map((result) => {
                const existingJira = result.jira_issues?.[0];
                return (
                  <Card key={result.id}>
                    <CardHeader className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-base">
                          {result.title}
                        </CardTitle>
                        <Badge
                          variant="outline"
                          className={
                            result.status === "passed"
                              ? "border-emerald-300 text-emerald-700"
                              : result.status === "flaky"
                                ? "border-amber-300 text-amber-700"
                                : "border-red-300 text-red-700"
                          }
                        >
                          {result.status}
                        </Badge>
                        {result.browser && (
                          <Badge variant="secondary">{result.browser}</Badge>
                        )}
                        {result.duration_ms != null && (
                          <span className="text-xs text-muted-foreground">
                            {result.duration_ms}ms
                          </span>
                        )}
                      </div>

                      {result.status === "failed" && (
                        <div>
                          {existingJira ? (
                            <a
                              href={existingJira.jira_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs text-primary hover:bg-muted"
                            >
                              <Bug className="size-3.5" />
                              {existingJira.jira_key}
                              <ExternalLink className="size-3" />
                            </a>
                          ) : canFileJira ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={jiraMutation.isPending}
                              onClick={() => jiraMutation.mutate(result.id)}
                            >
                              <Bug />
                              Create Jira bug
                            </Button>
                          ) : null}
                        </div>
                      )}
                    </CardHeader>

                    {(result.failed_step ||
                      result.error_message ||
                      (result.artifacts && result.artifacts.length > 0)) && (
                      <CardContent className="space-y-3 border-t pt-3 text-sm">
                        {result.failed_step && (
                          <div>
                            <p className="text-xs font-semibold uppercase text-muted-foreground">
                              Failed Step
                            </p>
                            <p>{result.failed_step}</p>
                          </div>
                        )}
                        {result.error_message && (
                          <div className="rounded-md bg-destructive/5 p-3 font-mono text-xs text-destructive">
                            <p className="font-semibold">
                              {result.error_message}
                            </p>
                            {result.error_stack && (
                              <pre className="mt-1 whitespace-pre-wrap opacity-80">
                                {result.error_stack}
                              </pre>
                            )}
                          </div>
                        )}
                        {result.artifacts && result.artifacts.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {result.artifacts.map((art) => (
                              <a
                                key={art.id}
                                href={art.signed_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs hover:bg-muted"
                              >
                                {art.type === "screenshot" && (
                                  <ImageIcon className="size-3.5" />
                                )}
                                {art.type === "video" && (
                                  <FileVideo className="size-3.5" />
                                )}
                                {(art.type === "trace" ||
                                  art.type === "html_report") && (
                                  <Terminal className="size-3.5" />
                                )}
                                View {art.type}
                                <ExternalLink className="size-3" />
                              </a>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}
