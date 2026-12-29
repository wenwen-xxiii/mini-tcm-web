"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ClipboardList,
  GitPullRequest,
  PlayCircle,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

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
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { getStats } from "@/lib/api";

const trendChartConfig: ChartConfig = {
  pass_rate: {
    label: "Pass Rate (%)",
    color: "#10b981",
  },
};

const failureChartConfig: ChartConfig = {
  failed_count: {
    label: "Failed Tests",
    color: "#ef4444",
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Pass rate trends, failures per component, flaky tests, and
            documentation coverage for sc-frontend.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            render={<Link href="/reviews" />}
            nativeButton={false}
            variant="outline"
            size="sm"
          >
            <GitPullRequest />
            Reviews ({stats?.pending_reviews_count ?? 0})
          </Button>
          <Button
            render={<Link href="/runs" />}
            nativeButton={false}
            size="sm"
          >
            <PlayCircle />
            Test Runs
          </Button>
        </div>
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
                <CardTitle className="text-sm font-medium">Components</CardTitle>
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
                  {stats?.missing_or_outdated_components.length ?? 0} missing or
                  outdated
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Pending Reviews
                </CardTitle>
                <GitPullRequest className="size-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats?.pending_reviews_count ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  AI diffs awaiting human approval
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Approved Tests
                </CardTitle>
                <ClipboardList className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats?.test_cases_by_status.approved ?? 0}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  of {stats?.test_cases_count ?? 0} total test cases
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
                  {stats?.total_failed ?? 0} failed · {stats?.total_flaky ?? 0}{" "}
                  flaky
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Pass Rate Trend (Last 14 Days)
                </CardTitle>
                <CardDescription>
                  Daily percentage of passing Playwright test executions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : !stats || stats.pass_rate_trend.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                    No completed test runs in the last 14 days.
                  </div>
                ) : (
                  <ChartContainer
                    config={trendChartConfig}
                    className="h-64 w-full"
                  >
                    <AreaChart data={stats.pass_rate_trend} accessibilityLayer>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="pass_rate"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Failures per Component
                </CardTitle>
                <CardDescription>
                  Components ranked by cumulative failed test executions.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-64 w-full" />
                ) : !stats || stats.failures_by_component.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                    No component failures recorded.
                  </div>
                ) : (
                  <ChartContainer
                    config={failureChartConfig}
                    className="h-64 w-full"
                  >
                    <BarChart
                      data={stats.failures_by_component}
                      accessibilityLayer
                    >
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="failed_count"
                        fill="#ef4444"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="size-4 text-amber-600" />
                  Flaky Tests
                </CardTitle>
                <CardDescription>
                  Tests showing intermittent pass/fail results over the last 14
                  days.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : !stats || stats.flaky_tests.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No flaky tests detected.
                  </p>
                ) : (
                  <ul className="divide-y text-sm">
                    {stats.flaky_tests.map((item) => (
                      <li
                        key={item.test_case_id}
                        className="flex items-center justify-between py-2.5"
                      >
                        <span className="font-medium">{item.title}</span>
                        <Badge variant="outline">
                          {item.failed_count} failed / {item.runs_count} runs
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Missing or Outdated Tests
                </CardTitle>
                <CardDescription>
                  Components lacking docs, lacking approved tests, or whose doc
                  changed after last approval.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-32 w-full" />
                ) : !stats || stats.missing_or_outdated_components.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    All components have up-to-date approved tests.
                  </p>
                ) : (
                  <ul className="divide-y text-sm">
                    {stats.missing_or_outdated_components.map((item) => (
                      <li
                        key={item.component_id}
                        className="flex items-center justify-between py-2.5"
                      >
                        <Link
                          href={`/components/${item.component_id}`}
                          className="font-medium hover:underline"
                        >
                          {item.name}{" "}
                          <code className="ml-1 font-mono text-xs text-muted-foreground">
                            {item.route}
                          </code>
                        </Link>
                        <Badge variant="outline">
                          {item.reason.replace("_", " ")}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
