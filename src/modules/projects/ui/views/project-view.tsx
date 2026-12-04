"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";

import { MessageCard } from "../components/message-card";
import { MessageForm } from "../components/message-form";
import { MessageLoading } from "../components/message-loading";
import { PreviewPanel } from "../components/preview-panel";
import { ProjectHeader } from "../components/project-header";

export function ProjectWorkspaceSkeleton() {
  return (
    <div className="flex h-dvh flex-col" aria-busy="true" aria-label="Loading project">
      <div className="flex h-14 items-center gap-3 border-b bg-sheet px-3">
        <Skeleton className="size-7" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="ml-auto h-8 w-24" />
        <Skeleton className="size-8" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex w-full flex-col gap-6 p-5 md:w-[36%] md:border-r">
          <Skeleton className="ml-auto h-16 w-3/4 rounded-2xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="mt-3 h-14 w-64 rounded-lg" />
          </div>
          <Skeleton className="mt-auto h-28 w-full rounded-xl" />
        </div>
        <div className="hidden flex-1 flex-col md:flex">
          <div className="flex h-12 items-center gap-2 border-b bg-sheet px-2">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-7 flex-1" />
          </div>
          <div className="blueprint-grid flex-1" />
        </div>
      </div>
    </div>
  );
}

export default function ProjectView({ projectId }: { projectId: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [mobileTab, setMobileTab] = useState<"chat" | "preview">("chat");
  const [selectedFragmentId, setSelectedFragmentId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const latestSeenFragmentRef = useRef<string | null>(null);

  const { data: messages } = useSuspenseQuery(
    trpc.messages.getMany.queryOptions(
      { projectId },
      {
        // Poll only while a build is running.
        refetchInterval: (query) => {
          const list = query.state.data;
          return list && list[list.length - 1]?.role === "USER" ? 2000 : false;
        },
      }
    )
  );

  const lastMessage = messages[messages.length - 1];
  const isBuilding = lastMessage?.role === "USER";
  const lastFailed = lastMessage?.role === "ASSISTANT" && lastMessage.type === "ERROR";

  const { versions, fragments } = useMemo(() => {
    const versions = new Map<string, number>();
    const fragments = new Map<string, NonNullable<(typeof messages)[number]["fragment"]>>();
    for (const message of messages) {
      if (message.fragment && message.type === "RESULT") {
        versions.set(message.fragment.id, versions.size + 1);
        fragments.set(message.fragment.id, message.fragment);
      }
    }
    return { versions, fragments };
  }, [messages]);

  const latestFragmentId = Array.from(fragments.keys()).pop() ?? null;

  // When a new build lands, show it (and refresh project name + credits).
  useEffect(() => {
    if (latestFragmentId && latestFragmentId !== latestSeenFragmentRef.current) {
      const isFirstLoad = latestSeenFragmentRef.current === null;
      latestSeenFragmentRef.current = latestFragmentId;
      setSelectedFragmentId(latestFragmentId);
      if (!isFirstLoad) {
        setMobileTab("preview");
        queryClient.invalidateQueries(trpc.projects.getOne.queryFilter({ id: projectId }));
      }
    }
  }, [latestFragmentId, projectId, queryClient, trpc]);

  // A failed build refunds its credit, so refresh the balance.
  const lastMessageId = lastMessage?.id;
  useEffect(() => {
    if (lastFailed) queryClient.invalidateQueries(trpc.usage.status.queryFilter());
  }, [lastFailed, lastMessageId, queryClient, trpc]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, mobileTab]);

  const activeFragment =
    (selectedFragmentId && fragments.get(selectedFragmentId)) ||
    (latestFragmentId ? fragments.get(latestFragmentId)! : null);

  const chat = (
    <div className="flex h-full min-h-0 flex-col bg-paper">
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6">
          {messages.map((message) => (
            <MessageCard
              key={message.id}
              message={message}
              version={message.fragment ? (versions.get(message.fragment.id) ?? null) : null}
              isActive={!!message.fragment && activeFragment?.id === message.fragment.id}
              onSelectFragment={(id) => {
                setSelectedFragmentId(id);
                setMobileTab("preview");
              }}
            />
          ))}
          {isBuilding && <MessageLoading since={lastMessage.createdAt} />}
          <div ref={bottomRef} />
        </div>
      </div>
      <div className="mx-auto w-full max-w-2xl px-4 pb-4">
        <MessageForm projectId={projectId} isBuilding={isBuilding} />
      </div>
    </div>
  );

  const preview = (
    <PreviewPanel
      fragment={activeFragment}
      isBuilding={isBuilding}
      hasAnyBuild={fragments.size > 0}
      lastFailed={lastFailed}
    />
  );

  return (
    <div className="flex h-dvh flex-col">
      <ProjectHeader projectId={projectId} />

      {isMobile ? (
        <>
          <div role="tablist" aria-label="Workspace" className="grid grid-cols-2 border-b bg-sheet p-1">
            {(["chat", "preview"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={mobileTab === tab}
                onClick={() => setMobileTab(tab)}
                className={cn(
                  "rounded-md py-1.5 text-sm font-medium capitalize text-muted-foreground",
                  mobileTab === tab && "bg-accent text-ink"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1">{mobileTab === "chat" ? chat : preview}</div>
        </>
      ) : (
        <ResizablePanelGroup direction="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize={36} minSize={26} maxSize={55}>
            {chat}
          </ResizablePanel>
          <ResizableHandle className="transition-colors hover:bg-cobalt data-[resize-handle-state=drag]:bg-cobalt" />
          <ResizablePanel defaultSize={64} minSize={40}>
            {preview}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </div>
  );
}
