"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, createTestCase } from "@/lib/api";

export function CreateTestCaseForm({ componentId }: { componentId: string }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [expectedResult, setExpectedResult] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const mutation = useMutation({
    mutationFn: () => {
      const steps = stepsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      return createTestCase(componentId, {
        title,
        steps,
        expected_result: expectedResult,
      });
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["test-cases", componentId] });
      queryClient.invalidateQueries({ queryKey: ["components"] });
      setTitle("");
      setStepsText("");
      setExpectedResult("");
      setFieldErrors({});
      toast.success(`Test case "${created.title}" created.`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        setFieldErrors(error.errors);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to create test case."
      );
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add Test Case</CardTitle>
        <CardDescription>
          Enter a title, steps (one per line), and the expected result.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="tc-title" className="text-sm font-medium">
              Title
            </label>
            <Input
              id="tc-title"
              placeholder="e.g. User can log in with valid credentials"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.title[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tc-steps" className="text-sm font-medium">
              Steps (one per line)
            </label>
            <Textarea
              id="tc-steps"
              rows={4}
              placeholder={
                "Open the login page.\nEnter a valid email and password.\nClick Sign In."
              }
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              aria-invalid={Boolean(fieldErrors.steps)}
            />
            {fieldErrors.steps?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.steps[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tc-expected" className="text-sm font-medium">
              Expected Result
            </label>
            <Textarea
              id="tc-expected"
              rows={2}
              placeholder="e.g. User is redirected to the dashboard."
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

          <Button type="submit" size="sm" disabled={mutation.isPending}>
            <Plus />
            {mutation.isPending ? "Adding..." : "Add test case"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
