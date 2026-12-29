"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";

import { ProposalDiffPanel } from "@/components/proposal-diff-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser, getReviews } from "@/lib/api";

type ReviewFilter = "pending_review" | "approved" | "rejected" | "all";

export default function ReviewsPage() {
  const [status, setStatus] = useState<ReviewFilter>("pending_review");

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    staleTime: 60_000,
  });

  const canReview = user?.role === "admin" || user?.role === "member";

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["reviews", status],
    queryFn: () => getReviews({ status }),
  });

  const proposals = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Test Case Review
          </h1>
          <p className="text-sm text-muted-foreground">
            Review AI-generated Playwright test diffs before committing to{" "}
            <code className="font-mono">sc-frontend-e2e</code> via Pull Request.
          </p>
        </div>

        <Select
          value={status}
          onValueChange={(v) => setStatus((v as ReviewFilter) ?? "pending_review")}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending_review">Pending Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="all">All Proposals</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load review queue</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Could not load proposals."}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      ) : proposals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <CheckCircle2 className="size-8 text-emerald-600" />
            <p className="font-medium">All caught up</p>
            <p className="text-sm text-muted-foreground">
              No test case proposals match this filter. Save a component doc to
              generate updated proposals.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal) => (
            <ProposalDiffPanel
              key={proposal.id}
              proposal={proposal}
              canReview={canReview}
            />
          ))}
        </div>
      )}
    </div>
  );
}
