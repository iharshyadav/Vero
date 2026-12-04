"use client";

import Link from "next/link";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronDownIcon, HomeIcon, PlusIcon } from "lucide-react";

import { LogoMark } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserControl } from "@/components/user-control";
import { useTRPC } from "@/trpc/client";
import { CreditsIndicator } from "@/modules/usage/ui/credits-indicator";

export function ProjectHeader({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const { data: project } = useSuspenseQuery(
    trpc.projects.getOne.queryOptions({ id: projectId })
  );

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-sheet px-3">
      <Link href="/" aria-label="All projects" className="rounded-md p-1">
        <LogoMark className="size-7" />
      </Link>
      <span aria-hidden className="text-lg text-rule">
        /
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="max-w-[16rem] gap-1.5 px-2 font-medium">
            <span className="truncate">{project.name}</span>
            <ChevronDownIcon className="text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-52">
          <DropdownMenuItem asChild>
            <Link href="/">
              <HomeIcon /> All projects
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/">
              <PlusIcon /> New project
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="ml-auto flex items-center gap-2">
        <CreditsIndicator />
        <ThemeToggle />
        <UserControl />
      </div>
    </header>
  );
}
