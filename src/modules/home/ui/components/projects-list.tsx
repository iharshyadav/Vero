"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";

type Status = "building" | "ready" | "failed";

const STATUS_COPY: Record<Status, string> = {
  building: "Building",
  ready: "Ready",
  failed: "Needs attention",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        status === "building" && "bg-marker/25 text-ink",
        status === "ready" && "bg-success/12 text-success",
        status === "failed" && "bg-danger/12 text-danger"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "building" && "animate-pulse bg-ink",
          status === "ready" && "bg-success",
          status === "failed" && "bg-danger"
        )}
      />
      {STATUS_COPY[status]}
    </span>
  );
}

function ProjectsSkeleton() {
  return (
    <div aria-hidden className="divide-y rounded-xl border bg-sheet">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="ml-auto h-5 w-16 rounded-full" />
          <Skeleton className="hidden h-4 w-24 sm:block" />
          <Skeleton className="size-8" />
        </div>
      ))}
    </div>
  );
}

export function ProjectsList() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: projects, isPending, isError, refetch } = useQuery(
    trpc.projects.getMany.queryOptions(undefined, {
      refetchInterval: (query) =>
        query.state.data?.some((p) => p.status === "building") ? 4000 : false,
    })
  );

  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries(trpc.projects.getMany.queryFilter());

  const rename = useMutation(
    trpc.projects.rename.mutationOptions({
      onSuccess: () => {
        toast.success("Project renamed");
        setRenaming(null);
        invalidate();
      },
      onError: (error) => toast.error(error.message),
    })
  );

  const remove = useMutation(
    trpc.projects.delete.mutationOptions({
      onSuccess: () => {
        toast.success("Project deleted");
        setDeleting(null);
        invalidate();
      },
      onError: (error) => toast.error(error.message),
    })
  );

  return (
    <section aria-labelledby="projects-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="projects-heading"
          className="font-display text-2xl font-semibold tracking-[-0.02em]"
        >
          Your projects
        </h2>
        {projects && projects.length > 0 && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </span>
        )}
      </div>

      {isPending ? (
        <ProjectsSkeleton />
      ) : isError ? (
        <div className="flex items-center justify-between rounded-xl border bg-sheet px-5 py-4 text-sm">
          <span>Your projects couldn&apos;t be loaded.</span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-sheet/60 px-6 py-12 text-center">
          <p className="font-medium">No projects yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe an app above, or pick a starter prompt, and your first build will
            show up here.
          </p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-sheet">
          {projects.map((project) => (
            <li
              key={project.id}
              className="group relative flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-accent/60"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={`/projects/${project.id}`}
                  className="block truncate font-medium text-ink after:absolute after:inset-0"
                >
                  {project.name}
                </Link>
                <p className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  {formatDistanceToNow(project.lastActivityAt, { addSuffix: true })}
                </p>
              </div>
              <StatusBadge status={project.status} />
              <span className="hidden w-32 text-right text-sm text-muted-foreground tabular-nums sm:block">
                {formatDistanceToNow(project.lastActivityAt, { addSuffix: true })}
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative z-10 size-8"
                    aria-label={`Options for ${project.name}`}
                  >
                    <MoreHorizontalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() => setRenaming({ id: project.id, name: project.name })}
                  >
                    <PencilIcon /> Rename
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setDeleting({ id: project.id, name: project.name })}
                  >
                    <Trash2Icon /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!renaming} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (renaming?.name.trim()) {
                rename.mutate({ id: renaming.id, name: renaming.name.trim() });
              }
            }}
            className="space-y-5"
          >
            <DialogHeader>
              <DialogTitle>Rename project</DialogTitle>
            </DialogHeader>
            <Input
              autoFocus
              aria-label="Project name"
              maxLength={80}
              value={renaming?.name ?? ""}
              onChange={(event) =>
                setRenaming((r) => (r ? { ...r, name: event.target.value } : r))
              }
            />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRenaming(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={rename.isPending || !renaming?.name.trim()}>
                Save name
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The conversation and every build in this project are removed for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) remove.mutate({ id: deleting.id });
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
