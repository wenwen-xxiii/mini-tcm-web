"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, updateTestCase } from "@/lib/api";
import type { TestCase, TestCaseStatus } from "@/lib/types";

const STATUS_LABELS: Record<TestCaseStatus, string> = {
  draft: "Draft",
  pending_review: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  outdated: "Outdated",
};

export function EditTestCaseDialog({
  componentId,
  testCase,
  onClose,
}: {
  componentId: string;
  testCase: TestCase | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [expectedResult, setExpectedResult] = useState("");
  const [status, setStatus] = useState<TestCaseStatus>("draft");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (testCase) {
      setTitle(testCase.title);
      setStepsText(testCase.steps.join("\n"));
      setExpectedResult(testCase.expected_result);
      setStatus(testCase.status);
      setFieldErrors({});
    }
  }, [testCase]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!testCase) throw new Error("No test case selected.");

      const steps = stepsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      return updateTestCase(testCase.id, {
        title,
        steps,
        expected_result: expectedResult,
        status,
      });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["test-cases", componentId] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success(`Test case "${updated.title}" updated.`);
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        setFieldErrors(error.errors);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to update test case."
      );
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Dialog
      open={testCase !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit test case</DialogTitle>
          <DialogDescription>
            Update the title, steps, expected result, or status.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="edit-tc-title" className="text-sm font-medium">
              Title
            </label>
            <Input
              id="edit-tc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.title[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-tc-status" className="text-sm font-medium">
              Status
            </label>
            <Select
              value={status}
              onValueChange={(value) =>
                setStatus((value as TestCaseStatus) ?? "draft")
              }
            >
              <SelectTrigger id="edit-tc-status" className="w-full">
                <SelectValue>{STATUS_LABELS[status]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
            {fieldErrors.status?.[0] && (
              <p className="text-xs text-destructive">
                {fieldErrors.status[0]}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-tc-steps" className="text-sm font-medium">
              Steps (one per line)
            </label>
            <Textarea
              id="edit-tc-steps"
              rows={4}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              aria-invalid={Boolean(fieldErrors.steps)}
            />
            {fieldErrors.steps?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.steps[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-tc-expected" className="text-sm font-medium">
              Expected Result
            </label>
            <Textarea
              id="edit-tc-expected"
              rows={2}
              value={expectedResult}
              onChange={(e) => setExpectedResult(e.target.value)}
              aria-invalid={Boolean(fieldErrors.expected_result)}
            />
            {fieldErrors.expected_result?.[0] && (
              <p className="text-xs text-destructive">
                {fieldErrors.expected_result[0]}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
