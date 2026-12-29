"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileCode2,
  GitPullRequest,
  Pencil,
  Play,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { CreateTestCaseForm } from "@/components/create-test-case-form";
import { DocEditorPanel } from "@/components/doc-editor-panel";
import { EditTestCaseDialog } from "@/components/edit-test-case-dialog";
import { ProposalDiffPanel } from "@/components/proposal-diff-panel";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  getCurrentUser,
  getEnvironments,
  getTestCases,
  startTestRun,
  updateTestCase,
} from "@/lib/api";
import type {
  BrowserType,
  TestCase,
  TestCaseStatus,
  TestCaseStatusFilter,
} from "@/lib/types";

const STATUS_BORDER_ACCENT: Record<TestCaseStatus, string> = {
  draft: "border-l-4 border-l-zinc-400 dark:border-l-zinc-600",
  pending_review: "border-l-4 border-l-amber-500",
  approved: "border-l-4 border-l-emerald-500",
  rejected: "border-l-4 border-l-red-500",
  outdated: "border-l-4 border-l-orange-500",
};

const STATUS_FILTER_LABELS: Record<TestCaseStatusFilter, string> = {
  all: "All statuses",
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  outdated: "Outdated",
};

type ComponentTab = "doc" | "diffs" | "cases";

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

  const [activeTab, setActiveTab] = useState<ComponentTab>("doc");
  const [statusFilter, setStatusFilter] = useState<TestCaseStatusFilter>("all");
  const [selectedBrowsers, setSelectedBrowsers] = useState<BrowserType[]>([
    "chromium",
  ]);
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [selectedEnvId, setSelectedEnvId] = useState<string>("default");
  const [activeRunId, setActiveRunId] = useState<number | null>(null);
  const [deleteComponentOpen, setDeleteComponentOpen] = useState(false);
  const [testCaseToEdit, setTestCaseToEdit] = useState<TestCase | null>(null);
  const [testCaseToDelete, setTestCaseToDelete] = useState<TestCase | null>(
    null
  );

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    staleTime: 60_000,
  });

  const canMutate = user?.role === "admin" || user?.role === "member";
  const isAdmin = user?.role === "admin";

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

  const statusMutation = useMutation({
    mutationFn: ({
      testCaseId,
      status,
    }: {
      testCaseId: number;
      status: TestCaseStatus;
    }) => updateTestCase(testCaseId, { status }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["test-cases", id] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Test case marked as ${variables.status}.`);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update test case status."
      );
    },
  });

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

  const runTestsMutation = useMutation({
    mutationFn: () =>
      startTestRun(id, {
        browsers: selectedBrowsers,
        test_environment_id: activeEnvId ? Number(activeEnvId) : null,
      }),
    onSuccess: (run) => {
      setRunDialogOpen(false);
      setActiveRunId(run.id);
      queryClient.setQueryData(["run", run.id], run);
      queryClient.invalidateQueries({ queryKey: ["runs", id] });
      queryClient.invalidateQueries({ queryKey: ["global-runs"] });
      toast.success(`Test run #${run.id} queued.`);
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to start test run."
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

  const pendingProposals = (component?.proposals ?? []).filter(
    (p) => p.status === "pending_review"
  );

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
          <Button variant="outline" size="sm" onClick={() => refetchComponent()}>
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
                {component.is_outdated && (
                  <Badge variant="outline" className="border-orange-300 text-orange-700">
                    Tests outdated
                  </Badge>
                )}
              </div>
              <CardDescription>{component.description}</CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canMutate && (
                <>
                  <div className="flex items-center gap-1">
                    {(["chromium", "firefox", "webkit"] as BrowserType[]).map(
                      (b) => (
                        <Button
                          key={b}
                          type="button"
                          size="sm"
                          variant={
                            selectedBrowsers.includes(b) ? "secondary" : "ghost"
                          }
                          onClick={() => toggleBrowser(b)}
                        >
                          {b}
                        </Button>
                      )
                    )}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => setRunDialogOpen(true)}
                    disabled={runTestsMutation.isPending}
                  >
                    <Play />
                    {runTestsMutation.isPending ? "Starting..." : "Run tests"}
                  </Button>
                </>
              )}

              {isAdmin && (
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
                        This will permanently delete &ldquo;{component.name}
                        &rdquo; and all of its docs, test cases, and test runs.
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
              )}
            </div>
          </CardHeader>
        </Card>
      ) : null}

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3">
        <Button
          size="sm"
          variant={activeTab === "doc" ? "default" : "outline"}
          onClick={() => setActiveTab("doc")}
        >
          <FileCode2 />
          Doc Editor
        </Button>
        <Button
          size="sm"
          variant={activeTab === "diffs" ? "default" : "outline"}
          onClick={() => setActiveTab("diffs")}
        >
          <GitPullRequest />
          AI Diffs ({pendingProposals.length})
        </Button>
        <Button
          size="sm"
          variant={activeTab === "cases" ? "default" : "outline"}
          onClick={() => setActiveTab("cases")}
        >
          Test Cases ({testCases?.length ?? 0})
        </Button>
      </div>

      {/* Main Content */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <ActiveRunCard
            componentId={id}
            activeRunId={activeRunId}
            onClose={() => setActiveRunId(null)}
          />

          {activeTab === "doc" && component && (
            <DocEditorPanel component={component} canEdit={canMutate} />
          )}

          {activeTab === "diffs" && component && (
            <div className="space-y-4">
              {(component.proposals ?? []).length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-muted-foreground">
                    No AI test proposals yet. Save component documentation in
                    the Doc Editor tab to generate Playwright test diffs.
                  </CardContent>
                </Card>
              ) : (
                (component.proposals ?? []).map((proposal) => (
                  <ProposalDiffPanel
                    key={proposal.id}
                    proposal={proposal}
                    canReview={canMutate}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === "cases" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Test Cases
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Filter by status, inspect Playwright specs, or manage cases.
                  </p>
                </div>

                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter((value as TestCaseStatusFilter) ?? "all")
                  }
                >
                  <SelectTrigger className="w-44">
                    <SelectValue>
                      {STATUS_FILTER_LABELS[statusFilter]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="pending_review">
                      Pending Review
                    </SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="outdated">Outdated</SelectItem>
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
                <Skeleton className="h-40 w-full rounded-lg" />
              ) : testCases && testCases.length > 0 ? (
                <div className="space-y-3">
                  {testCases.map((tc) => (
                    <Card
                      key={tc.id}
                      className={`shadow-xs ${STATUS_BORDER_ACCENT[tc.status]}`}
                    >
                      <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <CardTitle className="text-base leading-snug">
                            {tc.title}
                          </CardTitle>
                          <div className="flex flex-wrap items-center gap-2">
                            <TestCaseStatusBadge status={tc.status} />
                            {tc.spec_file_path && (
                              <code className="font-mono text-xs text-muted-foreground">
                                {tc.spec_file_path}
                              </code>
                            )}
                          </div>
                        </div>

                        {canMutate && (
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
                        )}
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
                    No test cases found.
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:sticky lg:top-20 lg:col-span-4">
          {canMutate && <CreateTestCaseForm componentId={id} />}
          <RunHistoryCard
            componentId={id}
            activeRunId={activeRunId}
            onSelectRun={(runId) => router.push(`/runs/${runId}`)}
          />
        </div>
      </div>

      <Dialog open={runDialogOpen} onOpenChange={setRunDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Run Playwright Tests</DialogTitle>
            <DialogDescription>
              Select a saved environment to run Playwright tests against.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-muted-foreground">
                  Target Environment
                </label>
                <Link
                  href="/environments"
                  className="text-xs text-primary underline"
                >
                  Manage environments
                </Link>
              </div>
              {environments.length === 0 ? (
                <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                  No saved environments yet. Add one in{" "}
                  <Link href="/environments" className="underline">
                    Environments
                  </Link>{" "}
                  or start with the default `.env` target.
                </p>
              ) : (
                <Select
                  value={activeEnvId}
                  onValueChange={(v) => setSelectedEnvId(v ?? "default")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select environment..." />
                  </SelectTrigger>
                  <SelectContent>
                    {environments.map((env) => (
                      <SelectItem key={env.id} value={String(env.id)}>
                        {env.name} — {env.target_url}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRunDialogOpen(false)}
              disabled={runTestsMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => runTestsMutation.mutate()}
              disabled={runTestsMutation.isPending}
            >
              <Play />
              {runTestsMutation.isPending ? "Starting..." : "Start Run"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditTestCaseDialog
        componentId={id}
        testCase={testCaseToEdit}
        onClose={() => setTestCaseToEdit(null)}
      />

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
