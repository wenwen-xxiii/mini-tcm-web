"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { CreateTestCaseForm } from "@/components/create-test-case-form";
import { EditTestCaseDialog } from "@/components/edit-test-case-dialog";
import { TestCaseStatusBadge } from "@/components/status-badges";
import {
  ActiveRunCard,
  RunHistoryCard,
} from "@/components/test-run-section";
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
} from "@/components/ui/alert-dialog";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  deleteComponent,
  deleteTestCase,
  getComponent,
  getTestCases,
  startTestRun,
  updateTestCase,
} from "@/lib/api";
import type {
  TestCase,
  TestCaseStatus,
  TestCaseStatusFilter,
} from "@/lib/types";

const STATUS_BORDER_ACCENT: Record<TestCaseStatus, string> = {
  draft: "border-l-4 border-l-zinc-400 dark:border-l-zinc-600",
  approved: "border-l-4 border-l-emerald-500",
  rejected: "border-l-4 border-l-red-500",
};

const STATUS_FILTER_LABELS: Record<TestCaseStatusFilter, string> = {
  all: "All statuses",
  draft: "Draft",
  approved: "Approved",
  rejected: "Rejected",
};

export default function ComponentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-4 w-36" />
          <Card>
            <CardHeader className="space-y-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-80" />
            </CardHeader>
          </Card>
        </div>
      }
    >
      <ComponentDetailContent params={params} />
    </Suspense>
  );
}

function ComponentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<TestCaseStatusFilter>("all");
  const [activeRunId, setActiveRunId] = useState<number | null>(null);
  const [deleteComponentOpen, setDeleteComponentOpen] = useState(false);
  const [testCaseToEdit, setTestCaseToEdit] = useState<TestCase | null>(null);
  const [testCaseToDelete, setTestCaseToDelete] = useState<TestCase | null>(
    null
  );

  // Component details
  const {
    data: component,
    isLoading: isComponentLoading,
    isError: isComponentError,
    error: componentError,
    refetch: refetchComponent,
  } = useQuery({
    queryKey: ["component", id],
    queryFn: () => getComponent(id),
  });

  // Filtered test cases (status in query key for instant cache switching)
  const {
    data: testCases,
    isLoading: isTestCasesLoading,
    isError: isTestCasesError,
    error: testCasesError,
    refetch: refetchTestCases,
  } = useQuery({
    queryKey: ["test-cases", id, statusFilter],
    queryFn: () => getTestCases(id, statusFilter),
    staleTime: 30_000,
  });

  // Optimistic status change (Approve / Reject)
  const statusMutation = useMutation({
    mutationFn: ({
      testCaseId,
      status,
    }: {
      testCaseId: number;
      status: TestCaseStatus;
    }) => updateTestCase(testCaseId, { status }),
    onMutate: async ({ testCaseId, status }) => {
      await queryClient.cancelQueries({ queryKey: ["test-cases", id] });

      const previousQueries = queryClient.getQueriesData<TestCase[]>({
        queryKey: ["test-cases", id],
      });

      queryClient.setQueriesData<TestCase[]>(
        { queryKey: ["test-cases", id] },
        (old) => {
          if (!old) return old;
          return old.map((tc) =>
            tc.id === testCaseId ? { ...tc, status } : tc
          );
        }
      );

      return { previousQueries };
    },
    onError: (error, _variables, context) => {
      if (context?.previousQueries) {
        for (const [queryKey, data] of context.previousQueries) {
          queryClient.setQueryData(queryKey, data);
        }
      }
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update test case status."
      );
    },
    onSuccess: (_data, variables) => {
      toast.success(`Test case marked as ${variables.status}.`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["test-cases", id] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
  });

  // Delete test case
  const deleteTestCaseMutation = useMutation({
    mutationFn: (testCaseId: number) => deleteTestCase(testCaseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["test-cases", id] });
      queryClient.invalidateQueries({ queryKey: ["components"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setTestCaseToDelete(null);
      toast.success("Test case deleted.");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete test case."
      );
    },
  });

  // Delete component
  const deleteComponentMutation = useMutation({
    mutationFn: () => deleteComponent(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["components"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      setDeleteComponentOpen(false);
      toast.success("Component deleted.");
      router.push("/components");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete component."
      );
    },
  });

  // Start simulated test run
  const runTestsMutation = useMutation({
    mutationFn: () => startTestRun(id),
    onSuccess: (run) => {
      setActiveRunId(run.id);
      queryClient.setQueryData(["run", run.id], run);
      queryClient.invalidateQueries({ queryKey: ["runs", id] });
      toast.success(`Test run #${run.id} queued.`);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to start test run."
      );
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/components"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to Components
        </Link>
      </div>

      {/* Header Card */}
      {isComponentLoading ? (
        <Card>
          <CardHeader className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-80" />
          </CardHeader>
        </Card>
      ) : isComponentError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load component</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {componentError instanceof Error
              ? componentError.message
              : "Could not fetch component details."}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetchComponent()}
          >
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : component ? (
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-xl">{component.name}</CardTitle>
                <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs">
                  {component.route}
                </code>
              </div>
              <CardDescription>{component.description}</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                onClick={() => runTestsMutation.mutate()}
                disabled={runTestsMutation.isPending}
              >
                <Play />
                {runTestsMutation.isPending ? "Starting..." : "Run tests"}
              </Button>

              <AlertDialog
                open={deleteComponentOpen}
                onOpenChange={setDeleteComponentOpen}
              >
                <AlertDialogTrigger
                  render={<Button variant="destructive" size="sm" />}
                >
                  <Trash2 />
                  Delete
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete component?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete &ldquo;{component.name}&rdquo;
                      and all of its test cases and test runs.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel
                      disabled={deleteComponentMutation.isPending}
                    >
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      disabled={deleteComponentMutation.isPending}
                      onClick={() => deleteComponentMutation.mutate()}
                    >
                      {deleteComponentMutation.isPending
                        ? "Deleting..."
                        : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </CardHeader>
        </Card>
      ) : null}

      {/* 2-Column Main Content */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Active Run + Test Cases */}
        <div className="space-y-6 lg:col-span-8">
          <ActiveRunCard
            componentId={id}
            activeRunId={activeRunId}
            onClose={() => setActiveRunId(null)}
          />

          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">
                  Test Cases
                </h2>
                <p className="text-sm text-muted-foreground">
                  Filter by status, approve/reject, or remove cases.
                </p>
              </div>

              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter((value as TestCaseStatusFilter) ?? "all")
                }
              >
                <SelectTrigger className="w-40">
                  <SelectValue>
                    {STATUS_FILTER_LABELS[statusFilter]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isTestCasesError ? (
              <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
                <div className="flex items-center gap-2 font-medium text-destructive">
                  <AlertCircle className="size-4" />
                  <span>Failed to load test cases</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {testCasesError instanceof Error
                    ? testCasesError.message
                    : "Could not load test cases."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchTestCases()}
                >
                  <RefreshCw />
                  Retry
                </Button>
              </div>
            ) : isTestCasesLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Card key={index}>
                    <CardHeader className="space-y-2">
                      <Skeleton className="h-5 w-64" />
                      <Skeleton className="h-4 w-full" />
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : testCases && testCases.length > 0 ? (
              <div className="space-y-3">
                {testCases.map((tc) => (
                  <Card
                    key={tc.id}
                    className={`shadow-xs transition-shadow hover:shadow-sm ${STATUS_BORDER_ACCENT[tc.status]}`}
                  >
                    <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <CardTitle className="text-base leading-snug">
                          {tc.title}
                        </CardTitle>
                        <TestCaseStatusBadge status={tc.status} />
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={tc.status === "approved"}
                          onClick={() =>
                            statusMutation.mutate({
                              testCaseId: tc.id,
                              status: "approved",
                            })
                          }
                        >
                          <Check className="text-emerald-600" />
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={tc.status === "rejected"}
                          onClick={() =>
                            statusMutation.mutate({
                              testCaseId: tc.id,
                              status: "rejected",
                            })
                          }
                        >
                          <X className="text-red-600" />
                          Reject
                        </Button>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Edit ${tc.title}`}
                                onClick={() => setTestCaseToEdit(tc)}
                              />
                            }
                          >
                            <Pencil className="size-4" />
                          </TooltipTrigger>
                          <TooltipContent>Edit test case</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete ${tc.title}`}
                                onClick={() => setTestCaseToDelete(tc)}
                              />
                            }
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </TooltipTrigger>
                          <TooltipContent>Delete test case</TooltipContent>
                        </Tooltip>
                      </div>
                    </CardHeader>
                    <CardContent className="grid gap-3 border-t pt-3 text-sm md:grid-cols-2">
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Steps
                        </p>
                        <ol className="list-inside list-decimal space-y-1 text-muted-foreground">
                          {tc.steps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Expected Result
                        </p>
                        <p className="text-foreground/90">
                          {tc.expected_result}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No test cases found
                  {statusFilter !== "all"
                    ? ` with status "${statusFilter}"`
                    : ""}
                  .
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Right Column: Add Test Case + Run History */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-4">
          <CreateTestCaseForm componentId={id} />
          <RunHistoryCard
            componentId={id}
            activeRunId={activeRunId}
            onSelectRun={(runId) => setActiveRunId(runId)}
          />
        </div>
      </div>

      {/* Edit Test Case Dialog */}
      <EditTestCaseDialog
        componentId={id}
        testCase={testCaseToEdit}
        onClose={() => setTestCaseToEdit(null)}
      />

      {/* Delete Test Case AlertDialog */}
      <AlertDialog
        open={testCaseToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setTestCaseToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete test case?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{testCaseToDelete?.title}
              &rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteTestCaseMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteTestCaseMutation.isPending}
              onClick={() => {
                if (testCaseToDelete) {
                  deleteTestCaseMutation.mutate(testCaseToDelete.id);
                }
              }}
            >
              {deleteTestCaseMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
