"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Globe,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createEnvironment,
  deleteEnvironment,
  getCurrentUser,
  getEnvironments,
  updateEnvironment,
} from "@/lib/api";
import type { TestEnvironment } from "@/lib/types";

export default function EnvironmentsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TestEnvironment | null>(null);
  const [toDelete, setToDelete] = useState<TestEnvironment | null>(null);

  const [name, setName] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isDefault, setIsDefault] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: getCurrentUser,
    staleTime: 60_000,
  });

  const canManage = user?.role === "admin" || user?.role === "member";

  const {
    data: environments = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["environments"],
    queryFn: getEnvironments,
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      if (editing) {
        return updateEnvironment(editing.id, {
          name: name.trim(),
          target_url: targetUrl.trim(),
          e2e_test_user_email: email.trim() || null,
          e2e_test_user_password: password || undefined,
          is_default: isDefault,
        });
      }
      return createEnvironment({
        name: name.trim(),
        target_url: targetUrl.trim(),
        e2e_test_user_email: email.trim() || null,
        e2e_test_user_password: password || null,
        is_default: isDefault,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments"] });
      setDialogOpen(false);
      toast.success(editing ? "Environment updated." : "Environment added.");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to save environment."
      );
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (env: TestEnvironment) =>
      updateEnvironment(env.id, { is_default: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments"] });
      toast.success("Default environment updated.");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to update default."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteEnvironment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["environments"] });
      setToDelete(null);
      toast.success("Environment deleted.");
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete environment."
      );
    },
  });

  const openCreate = () => {
    setEditing(null);
    setName("");
    setTargetUrl("");
    setEmail("");
    setPassword("");
    setIsDefault(environments.length === 0);
    setDialogOpen(true);
  };

  const openEdit = (env: TestEnvironment) => {
    setEditing(env);
    setName(env.name);
    setTargetUrl(env.target_url);
    setEmail(env.e2e_test_user_email ?? "");
    setPassword("");
    setIsDefault(env.is_default);
    setDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !targetUrl.trim()) {
      toast.error("Name and Website URL are required.");
      return;
    }
    saveMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Environments
          </h1>
          <p className="text-sm text-muted-foreground">
            Save multiple target website URLs and E2E test credentials so you
            can pick them when running Playwright tests.
          </p>
        </div>

        {canManage && (
          <Button onClick={openCreate}>
            <Plus />
            Add Environment
          </Button>
        )}
      </div>

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 font-medium text-destructive">
            <AlertCircle className="size-4" />
            <span>Failed to load environments</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "Could not load environments."}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-36 w-full rounded-lg" />
          <Skeleton className="h-36 w-full rounded-lg" />
        </div>
      ) : environments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Globe className="size-8 text-muted-foreground" />
            <div className="space-y-1">
              <p className="font-medium">No environments saved yet</p>
              <p className="text-sm text-muted-foreground">
                Add your first target website URL and optional test login
                credentials.
              </p>
            </div>
            {canManage && (
              <Button size="sm" onClick={openCreate}>
                <Plus />
                Add Environment
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {environments.map((env) => (
            <Card key={env.id} className="shadow-xs">
              <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{env.name}</CardTitle>
                    {env.is_default && (
                      <Badge variant="secondary" className="text-[11px]">
                        Default
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="truncate font-mono text-xs">
                    {env.target_url}
                  </CardDescription>
                </div>

                {canManage && (
                  <div className="flex shrink-0 items-center gap-1">
                    {!env.is_default && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title="Set as default"
                        disabled={setDefaultMutation.isPending}
                        onClick={() => setDefaultMutation.mutate(env)}
                      >
                        <Star className="size-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Edit environment"
                      onClick={() => openEdit(env)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Delete environment"
                      onClick={() => setToDelete(env)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="border-t pt-3 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    Email:{" "}
                    <code className="font-mono text-foreground">
                      {env.e2e_test_user_email || "None"}
                    </code>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <KeyRound className="size-3" />
                    Password: {env.has_password ? "Saved (encrypted)" : "None"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>
                {editing ? "Edit Environment" : "Add Environment"}
              </DialogTitle>
              <DialogDescription>
                Save a target website URL and optional test login credentials
                for Playwright runs.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-4">
              <div className="space-y-1">
                <label
                  htmlFor="env-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Environment Name
                </label>
                <Input
                  id="env-name"
                  placeholder="e.g. Local Dev, Staging, Preview"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="env-url"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Website URL
                </label>
                <Input
                  id="env-url"
                  type="url"
                  placeholder="http://localhost:3000"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="env-email"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Test User Email (optional)
                </label>
                <Input
                  id="env-email"
                  type="email"
                  placeholder="demo@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="env-password"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Test User Password{" "}
                  {editing?.has_password
                    ? "(leave blank to keep current)"
                    : "(optional)"}
                </label>
                <Input
                  id="env-password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-sm">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                Set as default environment
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saveMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save Environment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => {
          if (!open) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete environment?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &ldquo;{toDelete?.name}&rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (toDelete) deleteMutation.mutate(toDelete.id);
              }}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
