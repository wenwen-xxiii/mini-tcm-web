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
import { Textarea } from "@/components/ui/textarea";
import { ApiError, updateComponent } from "@/lib/api";
import type { Component } from "@/lib/types";

export function EditComponentDialog({
  component,
  onClose,
}: {
  component: Component | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [route, setRoute] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (component) {
      setName(component.name);
      setRoute(component.route);
      setDescription(component.description);
      setFieldErrors({});
    }
  }, [component]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!component) throw new Error("No component selected.");
      return updateComponent(component.id, { name, route, description });
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["components"] });
      queryClient.invalidateQueries({
        queryKey: ["component", String(updated.id)],
      });
      toast.success(`Component "${updated.name}" updated.`);
      onClose();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        setFieldErrors(error.errors);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to update component."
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
      open={component !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit component</DialogTitle>
          <DialogDescription>
            Update the component name, route, or description.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="edit-comp-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="edit-comp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-comp-route" className="text-sm font-medium">
              Route
            </label>
            <Input
              id="edit-comp-route"
              placeholder="e.g. /login"
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              aria-invalid={Boolean(fieldErrors.route)}
            />
            {fieldErrors.route?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.route[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="edit-comp-description"
              className="text-sm font-medium"
            >
              Description
            </label>
            <Textarea
              id="edit-comp-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description?.[0] && (
              <p className="text-xs text-destructive">
                {fieldErrors.description[0]}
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
