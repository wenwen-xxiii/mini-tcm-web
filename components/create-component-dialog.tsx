"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, createComponent } from "@/lib/api";

export function CreateComponentDialog() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [route, setRoute] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const mutation = useMutation({
    mutationFn: createComponent,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["components"] });
      setName("");
      setRoute("");
      setDescription("");
      setFieldErrors({});
      setOpen(false);
      toast.success(`Component "${created.name}" created.`);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 422 && error.errors) {
        setFieldErrors(error.errors);
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Failed to create component."
      );
    },
  });

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setFieldErrors({});
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFieldErrors({});
    mutation.mutate({ name, route, description });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus />
        New component
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New component</DialogTitle>
          <DialogDescription>
            Add a new application component to manage its test cases.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="component-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="component-name"
              placeholder="e.g. Login Form"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
            />
            {fieldErrors.name?.[0] && (
              <p className="text-xs text-destructive">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="component-route" className="text-sm font-medium">
              Route
            </label>
            <Input
              id="component-route"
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
              htmlFor="component-description"
              className="text-sm font-medium"
            >
              Description
            </label>
            <Textarea
              id="component-description"
              placeholder="What does this component do?"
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
              onClick={() => handleOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
