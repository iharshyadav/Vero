"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, useClerk } from "@clerk/nextjs";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { PromptComposer } from "@/components/prompt-composer";
import { useTRPC } from "@/trpc/client";
import { useUsage } from "@/modules/usage/ui/credits-indicator";

import { PROJECT_TEMPLATES } from "../../constants";

const DRAFT_KEY = "vero:draft";

export function ProjectForm() {
  const router = useRouter();
  const trpc = useTRPC();
  const clerk = useClerk();
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState("");
  const { data: usage } = useUsage();

  // Restore a prompt typed before signing in.
  useEffect(() => {
    const draft = window.localStorage.getItem(DRAFT_KEY);
    if (draft) setValue(draft);
  }, []);

  useEffect(() => {
    if (value) window.localStorage.setItem(DRAFT_KEY, value);
    else window.localStorage.removeItem(DRAFT_KEY);
  }, [value]);

  const createProject = useMutation(
    trpc.projects.create.mutationOptions({
      onSuccess: (project) => {
        setValue("");
        window.localStorage.removeItem(DRAFT_KEY);
        queryClient.invalidateQueries(trpc.projects.getMany.queryFilter());
        queryClient.invalidateQueries(trpc.usage.status.queryFilter());
        router.push(`/projects/${project.id}`);
      },
      onError: (error) => {
        if (error.data?.code === "UNAUTHORIZED") {
          clerk.openSignIn();
          return;
        }
        if (error.data?.code === "TOO_MANY_REQUESTS") {
          toast.error(error.message, {
            action: { label: "See plans", onClick: () => router.push("/pricing") },
          });
          return;
        }
        toast.error(error.message);
      },
    })
  );

  const submit = () => {
    if (!isSignedIn) {
      clerk.openSignIn();
      return;
    }
    createProject.mutate({ value: value.trim() });
  };

  const pickTemplate = (prompt: string) => {
    setValue(prompt);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(prompt.length, prompt.length);
    });
  };

  const outOfCredits = usage?.remaining === 0;

  return (
    <div className="space-y-5">
      <PromptComposer
        ref={textareaRef}
        label="Describe the app you want to build"
        value={value}
        onChange={setValue}
        onSubmit={submit}
        pending={createProject.isPending}
        disabled={outOfCredits}
        minRows={3}
        placeholder="A booking page for a dog-walking business, with a calendar, a price calculator and a contact form…"
        footer={
          !isSignedIn ? (
            "Sign in to build. Your prompt is kept."
          ) : outOfCredits ? (
            <span className="text-danger">
              You&apos;re out of credits.{" "}
              <Link href="/pricing" className="underline underline-offset-2">
                See plans
              </Link>
            </span>
          ) : usage ? (
            `Uses 1 credit. ${usage.remaining} left.`
          ) : (
            "Enter to send, Shift+Enter for a new line"
          )
        }
      />

      <div className="flex flex-wrap gap-2" aria-label="Starter prompts">
        {PROJECT_TEMPLATES.map((template) => (
          <button
            key={template.title}
            type="button"
            onClick={() => pickTemplate(template.prompt)}
            className="rounded-full border bg-sheet/70 px-3 py-1.5 text-[13px] text-muted-foreground transition-colors hover:border-cobalt/50 hover:text-ink"
          >
            {template.title}
          </button>
        ))}
      </div>
    </div>
  );
}
