import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { inngest } from "@/inngest/client";
import type { CodeAgentEventData } from "@/inngest/function";
import { prisma } from "@/lib/prisma";
import { consumeCredits, refundCredits } from "@/lib/usage";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const messageRouter = createTRPCRouter({
  getMany: protectedProcedure
    .input(
      z.object({
        projectId: z.string().min(1, { message: "Project ID is required" }),
      })
    )
    .query(async ({ input, ctx }) => {
      return prisma.message.findMany({
        where: {
          projectId: input.projectId,
          project: { userId: ctx.auth.userId },
        },
        include: { fragment: true },
        orderBy: { createdAt: "asc" },
      });
    }),

  create: protectedProcedure
    .input(
      z.object({
        value: z
          .string()
          .trim()
          .min(1, { message: "Describe the change you want" })
          .max(10000, { message: "The prompt is too long" }),
        projectId: z.string().min(1, { message: "Project ID is required" }),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.auth.userId;

      const project = await prisma.project.findUnique({
        where: { id: input.projectId, userId },
        include: {
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      if (project.messages[0]?.role === "USER") {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Vero is still working on your last request.",
        });
      }

      await consumeCredits(userId);

      try {
        const message = await prisma.message.create({
          data: {
            projectId: project.id,
            content: input.value,
            role: "USER",
            type: "RESULT",
          },
        });

        await prisma.project.update({
          where: { id: project.id },
          data: { updatedAt: new Date() },
        });

        await inngest.send({
          name: "code-agent/run",
          data: {
            value: input.value,
            projectId: project.id,
            userId,
          } satisfies CodeAgentEventData,
        });

        return message;
      } catch (error) {
        await refundCredits(userId);
        throw error;
      }
    }),
});
