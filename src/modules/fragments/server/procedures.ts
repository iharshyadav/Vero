import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  createSandbox,
  getSandbox,
  previewUrl,
  waitForDevServer,
} from "@/inngest/utils";
import { prisma } from "@/lib/prisma";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

/** Pulls the E2B sandbox id out of a preview URL like https://3000-<id>.e2b.app */
function sandboxIdFromUrl(url: string) {
  try {
    const host = new URL(url).hostname;
    const match = host.match(/^\d+-([^.]+)\./);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

async function findOwnedFragment(id: string, userId: string) {
  const fragment = await prisma.fragment.findFirst({
    where: { id, message: { project: { userId } } },
  });
  if (!fragment) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Build not found" });
  }
  return fragment;
}

export const fragmentRouter = createTRPCRouter({
  /** Whether the sandbox behind a preview is still running. */
  status: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(async ({ input, ctx }) => {
      const fragment = await findOwnedFragment(input.id, ctx.auth.userId);
      const sandboxId = sandboxIdFromUrl(fragment.sandboxUrl);
      if (!sandboxId) return { alive: false };

      try {
        await getSandbox(sandboxId);
        return { alive: true };
      } catch {
        return { alive: false };
      }
    }),

  /**
   * Starts a fresh sandbox for an expired preview, writes the build's files
   * into it and points the build at the new URL. Does not use credits.
   */
  restart: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const fragment = await findOwnedFragment(input.id, ctx.auth.userId);
      const files = (fragment.files ?? {}) as Record<string, string>;

      const sandbox = await createSandbox();
      for (const [path, content] of Object.entries(files)) {
        await sandbox.files.write(path, content);
      }
      await waitForDevServer(sandbox);

      return prisma.fragment.update({
        where: { id: fragment.id },
        data: { sandboxUrl: previewUrl(sandbox) },
      });
    }),
});
