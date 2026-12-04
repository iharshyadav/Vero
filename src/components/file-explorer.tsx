"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  FileCode2Icon,
  FileIcon,
  FolderIcon,
  FolderOpenIcon,
} from "lucide-react";

import { CodeView, languageFor } from "@/components/code-view";
import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { cn, convertFilesToTreeItems } from "@/lib/utils";
import type { TreeItem } from "@/types";

type FileCollection = Record<string, string>;

const CODE_EXTENSIONS = /\.(tsx?|jsx?|mjs|cjs|css|json|html)$/;

function TreeNode({
  item,
  parentPath,
  depth,
  selected,
  onSelect,
}: {
  item: TreeItem;
  parentPath: string;
  depth: number;
  selected: string | null;
  onSelect: (path: string) => void;
}) {
  const [name, ...children] = Array.isArray(item) ? item : [item];
  const path = parentPath ? `${parentPath}/${name}` : name;
  const [open, setOpen] = useState(true);
  const indent = { paddingLeft: `${depth * 14 + 8}px` };

  if (children.length === 0) {
    const Icon = CODE_EXTENSIONS.test(name) ? FileCode2Icon : FileIcon;
    const isSelected = selected === path;
    return (
      <li>
        <button
          type="button"
          onClick={() => onSelect(path)}
          aria-current={isSelected ? "true" : undefined}
          style={indent}
          className={cn(
            "flex w-full items-center gap-2 rounded-md py-1 pr-2 text-left text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-ink",
            isSelected && "bg-cobalt-soft text-ink"
          )}
        >
          <Icon className="size-3.5 shrink-0" />
          <span className="truncate">{name}</span>
        </button>
      </li>
    );
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        style={indent}
        className="flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-[13px] text-ink hover:bg-accent"
      >
        <ChevronRightIcon
          className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-90")}
        />
        {open ? (
          <FolderOpenIcon className="size-3.5 shrink-0 text-cobalt" />
        ) : (
          <FolderIcon className="size-3.5 shrink-0 text-cobalt" />
        )}
        <span className="truncate">{name}</span>
      </button>
      {open && (
        <ul>
          {children.map((child, index) => (
            <TreeNode
              key={index}
              item={child}
              parentPath={path}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function pickDefaultFile(files: FileCollection) {
  const paths = Object.keys(files);
  return (
    paths.find((p) => /(^|\/)app\/page\.tsx$/.test(p)) ?? paths.sort()[0] ?? null
  );
}

export default function FileExplorer({ files }: { files: FileCollection }) {
  const [selected, setSelected] = useState<string | null>(() => pickDefaultFile(files));
  const [copied, setCopied] = useState(false);
  const tree = useMemo(() => convertFilesToTreeItems(files), [files]);

  const copy = useCallback(async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(files[selected]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [files, selected]);

  const fileCount = Object.keys(files).length;

  return (
    <ResizablePanelGroup direction="horizontal">
      <ResizablePanel defaultSize={26} minSize={18} className="flex flex-col bg-sheet">
        <div className="border-b px-3 py-2 text-xs text-muted-foreground">
          {fileCount} {fileCount === 1 ? "file" : "files"}
        </div>
        <ul className="flex-1 overflow-auto p-1.5 scrollbar-thin" aria-label="Files">
          {tree.map((item, index) => (
            <TreeNode
              key={index}
              item={item}
              parentPath=""
              depth={0}
              selected={selected}
              onSelect={setSelected}
            />
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize={74} minSize={40} className="flex min-w-0 flex-col">
        {selected && files[selected] !== undefined ? (
          <>
            <div className="flex h-10 items-center gap-2 border-b bg-sheet px-3">
              <span className="truncate font-mono text-xs text-muted-foreground">
                {selected}
              </span>
              <Hint text={copied ? "Copied" : "Copy file"} side="bottom">
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto size-7"
                  onClick={copy}
                  aria-label="Copy file contents"
                >
                  {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
                </Button>
              </Hint>
            </div>
            <div className="flex-1 overflow-auto bg-paper scrollbar-thin">
              <CodeView code={files[selected]} lang={languageFor(selected)} />
            </div>
          </>
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Pick a file to read it.
          </div>
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
