import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TestCaseStatus, TestRunStatus, UserRole } from "@/lib/types";

const testCaseStatusStyles: Record<TestCaseStatus, string> = {
  draft:
    "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  pending_review:
    "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300",
  approved:
    "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  rejected:
    "border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
  outdated:
    "border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-300",
};

const testCaseStatusLabels: Record<TestCaseStatus, string> = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  outdated: "Outdated",
};

export function TestCaseStatusBadge({ status }: { status: TestCaseStatus }) {
  return (
    <Badge variant="outline" className={testCaseStatusStyles[status]}>
      {testCaseStatusLabels[status]}
    </Badge>
  );
}

const testRunStatusStyles: Record<TestRunStatus, string> = {
  queued:
    "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  running:
    "border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300",
  passed:
    "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  failed:
    "border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300",
  errored:
    "border-rose-400 bg-rose-100 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300",
};

const testRunStatusLabels: Record<TestRunStatus, string> = {
  queued: "Queued",
  running: "Running",
  passed: "Passed",
  failed: "Failed",
  errored: "Errored",
};

export function TestRunStatusBadge({ status }: { status: TestRunStatus }) {
  return (
    <Badge variant="outline" className={testRunStatusStyles[status]}>
      {status === "running" && <Loader2 className="mr-1 size-3 animate-spin" />}
      {testRunStatusLabels[status]}
    </Badge>
  );
}

export function UserRoleBadge({ role }: { role?: UserRole }) {
  if (!role) return null;
  const styles: Record<UserRole, string> = {
    admin:
      "border-purple-300 bg-purple-100 text-purple-800 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300",
    member:
      "border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300",
    viewer:
      "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  };

  return (
    <Badge variant="outline" className={`text-[10px] uppercase ${styles[role]}`}>
      {role}
    </Badge>
  );
}
