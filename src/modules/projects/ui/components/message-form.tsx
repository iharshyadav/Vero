"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { PromptComposer } from "@/components/prompt-composer";
import { useTRPC } from "@/trpc/client";
import { useUsage } from "@/modules/usage/ui/credits-indicator";

export function MessageForm({
  projectId,
  isBuilding,
}: {
  projectId: string;
  isBuilding: boolean;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const { data: usage } = useUsage();

  const createMessage = useMutation(
    trpc.messages.create.mutationOptions({
      onSuccess: () => {
        setValue("");
        queryClient.invalidateQueries(
          trpc.messages.getMany.queryFilter({ projectId })
        );
        queryClient.invalidateQueries(trpc.usage.status.queryFilter());
      },
      onError: (error) => {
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

  const outOfCredits = usage?.remaining === 0;

  return (
    <PromptComposer
      label="Ask for a change"
      value={value}
      onChange={setValue}
      onSubmit={() => createMessage.mutate({ projectId, value: value.trim() })}
      pending={createMessage.isPending}
      disabled={isBuilding || outOfCredits}
      minRows={2}
      maxRows={8}
      placeholder={
        isBuilding
          ? "Vero is building. You can type your next change now."
          : "Ask for a change, e.g. “make the header sticky and add a dark mode toggle”"
      }
      footer={
        outOfCredits ? (
          <span className="text-danger">
            You&apos;re out of credits.{" "}
            <Link href="/pricing" className="underline underline-offset-2">
              See plans
            </Link>
          </span>
        ) : isBuilding ? (
          "Send becomes available when this build finishes."
        ) : usage ? (
          `Uses 1 credit. ${usage.remaining} left.`
        ) : (
          "Enter to send, Shift+Enter for a new line"
        )
      }
    />
  );
}
