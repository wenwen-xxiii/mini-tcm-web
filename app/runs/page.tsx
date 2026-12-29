"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ExternalLink, Play, RefreshCw } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getComponents,
  getCurrentUser,
  getEnvironments,
  getGlobalRuns,
  startGlobalRun,
} from "@/lib/api";
import type { BrowserType } from "@/lib/types";

const ALL_BROWSERS: BrowserType[] = ["chromium", "firefox", "webkit"];

export default function RunsPage() {
  const queryClient = useQueryClient();
  const [selectedComponentId, setSelectedComponentId] = useState<string>("all");
  const [selectedBrowsers, setSelectedBrowsers] = useState<BrowserType[]>([
    "chromium",
  ]);
  const [selectedEnvId, setSelectedEnvId] = useState<string>("default");

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    staleTime: 60_000,
  });

  const canRun = user?.role === "admin" || user?.role === "member";

  const { data: componentsRes } = useQuery({
    queryKey: ["components", "all-select"],
    queryFn: () => getComponents({ page: 1 }),
  });

  const { data: environments = [] } = useQuery({
    queryKey: ["environments"],
    queryFn: getEnvironments,
  });

  const defaultEnv = environments.find((e) => e.is_default) ?? environments[0];
  const activeEnvId =
    selectedEnvId === "default"
      ? defaultEnv
        ? String(defaultEnv.id)
        : ""
      : selectedEnvId;

  const { data: runsRes, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["global-runs"],
    queryFn: () => getGlobalRuns(),
    refetchInterval: (query) => {
      const runs = query.state.data?.data ?? [];
      const hasActive = runs.some(
        (r) => r.status === "queued" || r.status === "running"
      );
      return hasActive ? 3000 : false;
    },
  });

  const triggerMutation = useMutation({
    mutationFn: () =>
      startGlobalRun({
        component_id:
          selectedComponentId === "all" ? null : Number(selectedComponentId),
        suite_name: selectedComponentId === "all" ? "full-suite" : undefined,
        browsers: selectedBrowsers,
        test_environment_id: activeEnvId ? Number(activeEnvId) : null,
      }),
    onSuccess: (run) => {
      queryClient.invalidateQueries({ queryKey: ["global-runs"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Test run #${run.id} queued.`);
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to trigger test run."
      );
    },
  });

  const toggleBrowser = (browser: BrowserType) => {
    setSelectedBrowsers((prev) => {
      if (prev.includes(browser)) {
        return prev.length > 1 ? prev.filter((b) => b !== browser) : prev;
      }
      return [...prev, browser];
    });
  };

  const runs = runsRes?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Test Runs</h1>
        <p className="text-sm text-muted-foreground">
          Execute approved Playwright suites across Chromium, Firefox, and
          WebKit against staging and inspect results.
        </p>
      </div>

      {canRun && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Start a Test Run</CardTitle>
              <CardDescription>
                Pick a saved environment, component or full suite, and target
                browsers.
              </CardDescription>
            </div>
            <Button
              render={<Link href="/environments" />}
              nativeButton={false}
              variant="outline"
              size="sm"
            >
              Manage Environments
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={activeEnvId}
                onValueChange={(v) => setSelectedEnvId(v ?? "default")}
              >
                <SelectTrigger className="w-60">
                  <SelectValue placeholder="Select environment..." />
                </SelectTrigger>
                <SelectContent>
                  {environments.length === 0 ? (
                    <SelectItem value="" disabled>
                      No environments saved
                    </SelectItem>
                  ) : (
                    environments.map((env) => (
                      <SelectItem key={env.id} value={String(env.id)}>
                        {env.name} ({env.target_url})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              <Select
                value={selectedComponentId}
                onValueChange={(v) => setSelectedComponentId(v ?? "all")}
              >
                <SelectTrigger className="w-56">
                  <SelectValue placeholder="Full Suite (all components)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Full Suite (all components)</SelectItem>
                  {(componentsRes?.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name} ({c.route})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center gap-2">
                {ALL_BROWSERS.map((browser) => {
                  const active = selectedBrowsers.includes(browser);
                  return (
                    <Button
                      key={browser}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "outline"}
                      onClick={() => toggleBrowser(browser)}
                    >
                      {browser}
                    </Button>
                  );
                })}
              </div>
            </div>

            <Button
              disabled={triggerMutation.isPending}
              onClick={() => triggerMutation.mutate()}
            >
              <Play />
              {triggerMutation.isPending ? "Starting..." : "Run Playwright"}
            </Button>
          </CardContent>
        </Card>
      )}

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load test runs</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Could not load runs."}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-lg" />
      ) : runs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No test runs recorded yet.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Run</TableHead>
                <TableHead>Scope</TableHead>
                <TableHead>Browsers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Passed / Failed / Flaky</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((run) => (
                <TableRow key={run.id}>
                  <TableCell className="font-mono font-medium">
                    #{run.id}
                  </TableCell>
                  <TableCell>
                    {run.component_name || run.suite_name || "Full Suite"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {(run.browsers ?? ["chromium"]).map((b) => (
                        <Badge key={b} variant="secondary" className="text-[11px]">
                          {b}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <TestRunStatusBadge status={run.status} />
                  </TableCell>
                  <TableCell className="text-sm">
                    <span className="text-emerald-600">{run.passed_count}</span>{" "}
                    / <span className="text-red-600">{run.failed_count}</span> /{" "}
                    <span className="text-amber-600">{run.flaky_count ?? 0}</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      render={<Link href={`/runs/${run.id}`} />}
                      nativeButton={false}
                      variant="ghost"
                      size="sm"
                    >
                      Inspect
                      <ExternalLink className="size-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
