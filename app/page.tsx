"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  ClipboardList,
  PlayCircle,
  RefreshCw,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { getStats } from "@/lib/api";

const chartConfig: ChartConfig = {
  count: {
    label: "Count",
    color: "hsl(var(--primary))",
  },
};

export default function DashboardPage() {
  const {
    data: stats,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["stats"],
    queryFn: getStats,
  });

  const testCaseChartData = stats
    ? [
      {
        status: "Draft",
        count: stats.test_cases_by_status.draft,
        fill: "#71717a",
      },
      {
        status: "Approved",
        count: stats.test_cases_by_status.approved,
        fill: "#10b981",
      },
      {
        status: "Rejected",
        count: stats.test_cases_by_status.rejected,
        fill: "#ef4444",
      },
    ].filter((item) => item.count > 0)
    : [];

  const testRunChartData = stats
    ? [
      {
        status: "Queued",
        count: stats.test_runs_by_status.queued,
        fill: "#71717a",
      },
      {
        status: "Running",
        count: stats.test_runs_by_status.running,
        fill: "#3b82f6",
      },
      {
        status: "Passed",
        count: stats.test_runs_by_status.passed,
        fill: "#10b981",
      },
      {
        status: "Failed",
        count: stats.test_runs_by_status.failed,
        fill: "#ef4444",
      },
    ].filter((item) => item.count > 0)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Overview of your components, test cases, and test run results.
          </p>
        </div>
        <Button
          render={<Link href="/components" />}
          nativeButton={false}
          variant="outline"
          size="sm"
        >
          <Boxes />
          View Components
        </Button>
      </div>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load dashboard stats</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "Could not fetch statistics from the API."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={isFetching ? "animate-spin" : ""} />
            Retry
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Components
                </CardTitle>
                <Boxes className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats?.components_count ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Tracked application screens
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Test Cases
                </CardTitle>
                <ClipboardList className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats?.test_cases_count ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {stats
                    ? `${stats.test_cases_by_status.approved} approved · ${stats.test_cases_by_status.draft} draft · ${stats.test_cases_by_status.rejected} rejected`
                    : "Grouped by status"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Test Runs</CardTitle>
                <PlayCircle className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats?.test_runs_count ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {stats
                    ? `${stats.test_runs_by_status.passed} passed · ${stats.test_runs_by_status.failed} failed`
                    : "Grouped by result"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Executions Passed
                </CardTitle>
                <CheckCircle2 className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {stats?.total_passed ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  {stats ? `${stats.total_failed} total failed` : "Across all runs"}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Test Cases by Status
                </CardTitle>
                <CardDescription>
                  Breakdown of test cases across Draft, Approved, and Rejected.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : testCaseChartData.length === 0 ? (
                  <div className="flex h-64 items-center justify-center">
                    <p className="text-sm text-muted-foreground">
                      No test cases recorded yet.
                    </p>
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-64 w-full">
                    <BarChart data={testCaseChartData} accessibilityLayer>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="status"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                      />
                      <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {testCaseChartData.map((entry) => (
                          <Cell key={entry.status} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Test Runs by Result</CardTitle>
                <CardDescription>
                  Count of queued, running, passed, and failed runs.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : testRunChartData.length === 0 ? (
                  <div className="flex h-64 items-center justify-center">
                    <p className="text-sm text-muted-foreground">
                      No test runs recorded yet.
                    </p>
                  </div>
                ) : (
                  <ChartContainer config={chartConfig} className="h-64 w-full">
                    <BarChart data={testRunChartData} accessibilityLayer>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="status"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                      />
                      <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {testRunChartData.map((entry) => (
                          <Cell key={entry.status} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
