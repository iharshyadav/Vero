"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckIcon,
  CodeIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  Loader2Icon,
  MonitorIcon,
  MoonStarIcon,
  RotateCwIcon,
  SmartphoneIcon,
  TabletIcon,
} from "lucide-react";
import { toast } from "sonner";

import { WireframeSketch } from "@/components/brand/wireframe-sketch";
import FileExplorer from "@/components/file-explorer";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { useTRPC } from "@/trpc/client";

import type { ProjectFragment } from "../../types";

type Device = "desktop" | "tablet" | "phone";

const DEVICE_WIDTH: Record<Device, string> = {
  desktop: "100%",
  tablet: "820px",
  phone: "390px",
};

function CenteredState({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "blueprint-grid flex h-full flex-col items-center justify-center gap-6 p-8 text-center",
        className
      )}
    >
      {children}
    </div>
  );
}

function BuildingState({ firstBuild }: { firstBuild: boolean }) {
  return (
    <CenteredState>
      <div className="w-full max-w-md rounded-2xl border bg-sheet p-4 shadow-composer">
        <WireframeSketch loop />
      </div>
      <div>
        <p className="font-display text-xl font-semibold tracking-tight">
          {firstBuild ? "Building your first version" : "Building the next version"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          The preview opens here as soon as it&apos;s ready.
        </p>
      </div>
    </CenteredState>
  );
}

function ExpiredState({ fragment }: { fragment: ProjectFragment }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const restart = useMutation(
    trpc.fragments.restart.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries(trpc.messages.getMany.queryFilter());
        queryClient.invalidateQueries(trpc.fragments.status.queryFilter({ id: fragment.id }));
        toast.success("Preview restarted");
      },
      onError: (error) => toast.error(`Couldn't restart the preview. ${error.message}`),
    })
  );

  return (
    <CenteredState>
      <span className="flex size-12 items-center justify-center rounded-xl bg-cobalt-soft text-cobalt">
        <MoonStarIcon className="size-6" />
      </span>
      <div className="max-w-sm">
        <p className="font-display text-xl font-semibold tracking-tight">
          This preview has gone to sleep
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Previews pause 30 minutes after they were last used. Restarting loads this
          version&apos;s code into a fresh sandbox and doesn&apos;t use a credit.
        </p>
      </div>
      <Button onClick={() => restart.mutate({ id: fragment.id })} disabled={restart.isPending}>
        {restart.isPending ? <Loader2Icon className="animate-spin" /> : <RotateCwIcon />}
        {restart.isPending ? "Restarting preview…" : "Restart preview"}
      </Button>
    </CenteredState>
  );
}

function LivePreview({ fragment, device, reloadKey }: {
  fragment: ProjectFragment;
  device: Device;
  reloadKey: number;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const src = fragment.sandboxUrl;
  const frameKey = `${src}#${reloadKey}`;
  const loading = loadedSrc !== frameKey;

  return (
    <div className={cn("relative h-full", device !== "desktop" && "bg-muted/60 p-4")}>
      <div
        className={cn(
          "relative mx-auto h-full overflow-hidden bg-white transition-[width] duration-300",
          device !== "desktop" && "rounded-xl border shadow-composer"
        )}
        style={{ width: DEVICE_WIDTH[device], maxWidth: "100%" }}
      >
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-sheet">
            <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            <span className="sr-only">Loading preview</span>
          </div>
        )}
        <iframe
          key={frameKey}
          title={`Preview of ${fragment.title}`}
          src={src}
          onLoad={() => setLoadedSrc(frameKey)}
          className="size-full border-0"
          sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-modals"
        />
      </div>
    </div>
  );
}

interface PreviewPanelProps {
  fragment: ProjectFragment | null;
  isBuilding: boolean;
  hasAnyBuild: boolean;
  lastFailed: boolean;
}

export function PreviewPanel({ fragment, isBuilding, hasAnyBuild, lastFailed }: PreviewPanelProps) {
  const trpc = useTRPC();
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<Device>("desktop");
  const [reloadKey, setReloadKey] = useState(0);
  const [copied, setCopied] = useState(false);

  const status = useQuery(
    trpc.fragments.status.queryOptions(
      { id: fragment?.id ?? "" },
      { enabled: !!fragment, staleTime: 60_000, refetchOnWindowFocus: true }
    )
  );
  const expired = status.data?.alive === false;

  const copyUrl = async () => {
    if (!fragment) return;
    await navigator.clipboard.writeText(fragment.sandboxUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const showBuilding = isBuilding && (!fragment || !hasAnyBuild);

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as "preview" | "code")}
      className="flex h-full flex-col gap-0"
    >
      <div className="flex h-12 shrink-0 items-center gap-2 border-b bg-sheet px-2">
        <TabsList className="h-8">
          <TabsTrigger value="preview" className="px-2.5">
            <EyeIcon /> Preview
          </TabsTrigger>
          <TabsTrigger value="code" className="px-2.5" disabled={!fragment}>
            <CodeIcon /> Code
          </TabsTrigger>
        </TabsList>

        {fragment && tab === "preview" && (
          <>
            <div className="mx-1 hidden min-w-0 flex-1 items-center gap-1 rounded-md border bg-paper pl-3 pr-1 sm:flex">
              <span className="min-w-0 flex-1 truncate py-1 font-mono text-xs text-muted-foreground">
                {fragment.sandboxUrl}
              </span>
              <Hint text={copied ? "Copied" : "Copy URL"} side="bottom">
                <Button variant="ghost" size="icon" className="size-6" onClick={copyUrl} aria-label="Copy preview URL">
                  {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
                </Button>
              </Hint>
            </div>

            <ToggleGroup
              type="single"
              value={device}
              onValueChange={(v) => v && setDevice(v as Device)}
              className="hidden lg:flex"
              aria-label="Preview width"
            >
              <ToggleGroupItem value="desktop" aria-label="Desktop width" className="size-8">
                <MonitorIcon />
              </ToggleGroupItem>
              <ToggleGroupItem value="tablet" aria-label="Tablet width" className="size-8">
                <TabletIcon />
              </ToggleGroupItem>
              <ToggleGroupItem value="phone" aria-label="Phone width" className="size-8">
                <SmartphoneIcon />
              </ToggleGroupItem>
            </ToggleGroup>

            <div className="ml-auto flex items-center sm:ml-0">
              <Hint text="Reload" side="bottom">
                <Button variant="ghost" size="icon" className="size-8" onClick={() => setReloadKey((k) => k + 1)} aria-label="Reload preview">
                  <RotateCwIcon />
                </Button>
              </Hint>
              <Hint text="Open in new tab" side="bottom">
                <Button asChild variant="ghost" size="icon" className="size-8">
                  <a href={fragment.sandboxUrl} target="_blank" rel="noopener noreferrer" aria-label="Open preview in a new tab">
                    <ExternalLinkIcon />
                  </a>
                </Button>
              </Hint>
            </div>
          </>
        )}
      </div>

      <TabsContent value="preview" className="min-h-0 flex-1">
        {showBuilding ? (
          <BuildingState firstBuild={!hasAnyBuild} />
        ) : fragment ? (
          expired ? (
            <ExpiredState fragment={fragment} />
          ) : (
            <LivePreview fragment={fragment} device={device} reloadKey={reloadKey} />
          )
        ) : lastFailed ? (
          <CenteredState>
            <p className="font-display text-xl font-semibold tracking-tight">
              No preview yet
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              The first build didn&apos;t finish. Send your request again, or describe it
              in a different way, and the preview will open here.
            </p>
          </CenteredState>
        ) : (
          <CenteredState>
            <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
          </CenteredState>
        )}
      </TabsContent>

      <TabsContent value="code" className="min-h-0 flex-1">
        {fragment && (
          <FileExplorer key={fragment.id} files={fragment.files as Record<string, string>} />
        )}
      </TabsContent>
    </Tabs>
  );
}
