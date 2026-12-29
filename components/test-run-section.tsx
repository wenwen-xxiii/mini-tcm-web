"use client";

import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, X, XCircle } from "lucide-react";

import { TestRunStatusBadge } from "@/components/status-badges";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getComponentRuns, getTestRun } from "@/lib/api";

function formatShortTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function ActiveRunCard({
  componentId,
  activeRunId,
  onClose,
}: {
  componentId: string;
  activeRunId: number | null;
  onClose?: () => void;
}) {
  const queryClient = useQueryClient();
  const lastStatusRef = useRef<string | null>(null);

  const { data: activeRun } = useQuery({
    queryKey: ["run", activeRunId],
    queryFn: () => getTestRun(activeRunId!),
    enabled: activeRunId !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "passed" || status === "failed") {
        return false;
      }
      return 2000;
    },
  });

  useEffect(() => {
    if (!activeRun) return;
    if (lastStatusRef.current !== activeRun.status) {
      lastStatusRef.current = activeRun.status;
      queryClient.invalidateQueries({ queryKey: ["runs", componentId] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    }
  }, [activeRun, componentId, queryClient]);

  if (!activeRun) return null;

  return (
    <Card className="border-primary/30 bg-primary/[0.02]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base">
            Active Test Run #{activeRun.id}
          </CardTitle>
          <CardDescription>
            {activeRun.status === "queued" &&
              "Waiting for a queue worker to pick up the job..."}
            {activeRun.status === "running" &&
              "Executing approved test cases..."}
            {activeRun.status === "passed" &&
              "All approved test cases passed."}
            {activeRun.status === "failed" &&
              "Test run finished with failures."}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <TestRunStatusBadge status={activeRun.status} />
          {onClose && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss active run"
              onClick={onClose}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="flex items-center gap-2.5 rounded-md border bg-background p-3">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <div>
              <p className="text-xs text-muted-foreground">Passed</p>
              <p className="text-lg font-semibold leading-tight">
                {activeRun.passed_count}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-md border bg-background p-3">
            <XCircle className="size-4 text-red-600" />
            <div>
              <p className="text-xs text-muted-foreground">Failed</p>
              <p className="text-lg font-semibold leading-tight">
                {activeRun.failed_count}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-md border bg-background p-3">
            {activeRun.status === "queued" || activeRun.status === "running" ? (
              <Loader2 className="size-4 animate-spin text-blue-600" />
            ) : (
              <Clock className="size-4 text-muted-foreground" />
            )}
            <div>
              <p className="text-xs text-muted-foreground">Started</p>
              <p className="text-xs font-medium">
                {formatShortTime(activeRun.started_at)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-md border bg-background p-3">
            {activeRun.status === "queued" || activeRun.status === "running" ? (
              <Loader2 className="size-4 animate-spin text-blue-600" />
            ) : (
              <Clock className="size-4 text-muted-foreground" />
            )}
            <div>
              <p className="text-xs text-muted-foreground">Finished</p>
              <p className="text-xs font-medium">
                {formatShortTime(activeRun.finished_at)}
              </p>
            </div>
          </div>
        </div>

        {activeRun.results && activeRun.results.length > 0 && (
          <div className="space-y-1.5 border-t pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Test Case Results
            </p>
            <ul className="space-y-1.5">
              {activeRun.results.map((item, index) => (
                <li
                  key={item.id ?? `${item.test_case_id ?? "res"}-${index}`}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm ${item.status === "failed"
                    ? "border-red-300 bg-red-50/70 dark:border-red-900 dark:bg-red-950/40"
                    : "bg-background"
                    }`}
                >
                  <div className="flex items-center gap-2">
                    {item.status === "passed" ? (
                      <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="size-4 shrink-0 text-red-600" />
                    )}
                    <span
                      className={
                        item.status === "failed"
                          ? "font-medium text-red-900 dark:text-red-200"
                          : ""
                      }
                    >
                      {item.title}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-medium capitalize ${item.status === "passed"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                      }`}
                  >
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function RunHistoryCard({
  componentId,
  activeRunId,
  onSelectRun,
}: {
  componentId: string;
  activeRunId?: number | null;
  onSelectRun?: (runId: number) => void;
}) {
  const { data: runs, isLoading: isRunsLoading } = useQuery({
    queryKey: ["runs", componentId],
    queryFn: () => getComponentRuns(componentId),
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Run History</CardTitle>
        <CardDescription>Recent simulated test executions.</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Run</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Pass</TableHead>
              <TableHead className="pr-4 text-right">Fail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isRunsLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell className="pl-4">
                    <Skeleton className="h-4 w-10" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-16" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Skeleton className="ml-auto h-4 w-5" />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <Skeleton className="ml-auto h-4 w-5" />
                  </TableCell>
                </TableRow>
              ))
            ) : runs && runs.length > 0 ? (
              runs.map((run) => (
                <TableRow
                  key={run.id}
                  className={`${onSelectRun ? "cursor-pointer" : ""} ${activeRunId === run.id ? "bg-muted/60" : ""
                    }`}
                  onClick={() => onSelectRun?.(run.id)}
                >
                  <TableCell className="pl-4 font-mono text-xs">
                    #{run.id}
                  </TableCell>
                  <TableCell>
                    <TestRunStatusBadge status={run.status} />
                  </TableCell>
                  <TableCell className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                    {run.passed_count}
                  </TableCell>
                  <TableCell className="pr-4 text-right font-medium text-red-600 dark:text-red-400">
                    {run.failed_count}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-20 text-center text-xs text-muted-foreground"
                >
                  No test runs yet.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
