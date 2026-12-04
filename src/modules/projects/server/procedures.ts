import { TRPCError } from "@trpc/server";
import { generateSlug } from "random-word-slugs";
import { z } from "zod";

import { inngest } from "@/inngest/client";
import type { CodeAgentEventData } from "@/inngest/function";
import { prisma } from "@/lib/prisma";
import { consumeCredits, refundCredits } from "@/lib/usage";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const PROMPT_MAX_LENGTH = 10000;

export const projectRouter = createTRPCRouter({
  getOne: protectedProcedure
    .input(z.object({ id: z.string().min(1, { message: "ID is required" }) }))
    .query(async ({ input, ctx }) => {
      const project = await prisma.project.findUnique({
        where: { id: input.id, userId: ctx.auth.userId },
      });

      if (!project) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }

      return project;
    }),

  getMany: protectedProcedure.query(async ({ ctx }) => {
    const projects = await prisma.project.findMany({
      where: { userId: ctx.auth.userId },
      orderBy: { updatedAt: "desc" },
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { role: true, type: true, createdAt: true },
        },
        _count: { select: { messages: true } },
      },
    });

    return projects.map(({ messages, _count, ...project }) => {
      const last = messages[0];
      const status: "building" | "ready" | "failed" = !last
        ? "ready"
        : last.role === "USER"
          ? "building"
          : last.type === "ERROR"
            ? "failed"
            : "ready";

      return {
        ...project,
        status,
        messageCount: _count.messages,
        lastActivityAt: last?.createdAt ?? project.updatedAt,
      };
    });
  }),

  create: protectedProcedure
    .input(
      z.object({
        value: z
          .string()
          .trim()
          .min(1, { message: "Describe what you want to build" })
          .max(PROMPT_MAX_LENGTH, { message: "The prompt is too long" }),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.auth.userId;
      await consumeCredits(userId);

      try {
        const project = await prisma.project.create({
          data: {
            userId,
            name: generateSlug(2, { format: "kebab" }),
            messages: {
              create: { content: input.value, role: "USER", type: "RESULT" },
            },
          },
        });

        await inngest.send({
          name: "code-agent/run",
          data: {
            value: input.value,
            projectId: project.id,
            userId,
          } satisfies CodeAgentEventData,
        });

        return project;
      } catch (error) {
        await refundCredits(userId);
        throw error;
      }
    }),

  rename: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1).max(80),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { count } = await prisma.project.updateMany({
        where: { id: input.id, userId: ctx.auth.userId },
        data: { name: input.name },
      });
      if (!count) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }
      return { id: input.id };
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const { count } = await prisma.project.deleteMany({
        where: { id: input.id, userId: ctx.auth.userId },
      });
      if (!count) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Project not found" });
      }
      return { id: input.id };
    }),
});
