import {
  createAgent,
  createNetwork,
  createState,
  createTool,
  type Message,
  type Tool,
} from "@inngest/agent-kit";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { refundCredits } from "@/lib/usage";

import { inngest } from "./client";
import { codeModel, copyModel } from "./model";
import { FRAGMENT_TITLE_PROMPT, PROMPT, RESPONSE_PROMPT } from "./prompt";
import {
  createSandbox,
  getSandbox,
  lastAssistantTextMessageContent,
  parseAgentOutput,
  previewUrl,
} from "./utils";

interface AgentState {
  summary: string;
  files: { [path: string]: string };
}

export interface CodeAgentEventData {
  value: string;
  projectId: string;
  /** Owner of the project; used to refund credits if the run fails. */
  userId?: string;
}

const FAILURE_MESSAGE =
  "The build didn't finish. Your credit was refunded. Try again, or describe the change in a different way.";

const HISTORY_LIMIT = 6;

export const codeAgentFunction = inngest.createFunction(
  {
    id: "code-agent",
    retries: 1,
    onFailure: async ({ event, error }) => {
      const data = event.data.event.data as CodeAgentEventData;
      console.error("[code-agent] failed:", error.message);

      await prisma.message.create({
        data: {
          projectId: data.projectId,
          content: FAILURE_MESSAGE,
          role: "ASSISTANT",
          type: "ERROR",
        },
      });
      if (data.userId) await refundCredits(data.userId);
    },
  },
  { event: "code-agent/run" },
  async ({ event, step }) => {
    const data = event.data as CodeAgentEventData;

    const sandboxId = await step.run("create-sandbox", async () => {
      const sandbox = await createSandbox();
      return sandbox.sandboxId;
    });

    const previousMessages = await step.run("get-previous-messages", async () => {
      const messages = await prisma.message.findMany({
        where: { projectId: data.projectId },
        orderBy: { createdAt: "desc" },
        take: HISTORY_LIMIT + 1,
      });

      // The newest message is the prompt being answered right now; it is
      // passed to network.run below, so leave it out of the history.
      const [latest, ...rest] = messages;
      const history =
        latest?.role === "USER" && latest.content === data.value
          ? rest
          : messages;

      return history
        .slice(0, HISTORY_LIMIT)
        .reverse()
        .map<Message>((message) => ({
          type: "text",
          role: message.role === "ASSISTANT" ? "assistant" : "user",
          content: message.content,
        }));
    });

    const state = createState<AgentState>(
      { summary: "", files: {} },
      { messages: previousMessages }
    );

    const codeAgent = createAgent<AgentState>({
      name: "code-agent",
      description: "An expert coding agent",
      system: PROMPT,
      model: codeModel,
      tools: [
        createTool({
          name: "terminal",
          description: "Use the terminal to run commands",
          parameters: z.object({ command: z.string() }),
          handler: async ({ command }, { step }: Tool.Options<AgentState>) => {
            return step?.run("terminal", async () => {
              const buffers = { stdout: "", stderr: "" };
              try {
                const sandbox = await getSandbox(sandboxId);
                const result = await sandbox.commands.run(command, {
                  onStdout: (chunk: string) => {
                    buffers.stdout += chunk;
                  },
                  onStderr: (chunk: string) => {
                    buffers.stderr += chunk;
                  },
                });
                return result.stdout;
              } catch (error) {
                return `Command failed: ${error}\nstdout: ${buffers.stdout}\nstderr: ${buffers.stderr}`;
              }
            });
          },
        }),
        createTool({
          name: "createOrUpdateFiles",
          description: "Create or update files in the sandbox",
          parameters: z.object({
            files: z.array(z.object({ path: z.string(), content: z.string() })),
          }),
          handler: async (
            { files },
            { step, network }: Tool.Options<AgentState>
          ) => {
            const newFiles = await step?.run("createOrUpdateFiles", async () => {
              try {
                const updatedFiles = { ...(network.state.data.files || {}) };
                const sandbox = await getSandbox(sandboxId);
                for (const file of files) {
                  await sandbox.files.write(file.path, file.content);
                  updatedFiles[file.path] = file.content;
                }
                return updatedFiles;
              } catch (error) {
                return `Error: ${error}`;
              }
            });

            if (typeof newFiles === "object" && newFiles !== null) {
              network.state.data.files = newFiles;
              return `Wrote ${files.length} file(s).`;
            }
            return newFiles;
          },
        }),
        createTool({
          name: "readFiles",
          description: "Read files from the sandbox",
          parameters: z.object({ files: z.array(z.string()) }),
          handler: async ({ files }, { step }: Tool.Options<AgentState>) => {
            return step?.run("readFiles", async () => {
              try {
                const sandbox = await getSandbox(sandboxId);
                const contents = [];
                for (const file of files) {
                  const content = await sandbox.files.read(file);
                  contents.push({ path: file, content });
                }
                return JSON.stringify(contents);
              } catch (error) {
                return `Error: ${error}`;
              }
            });
          },
        }),
      ],
      lifecycle: {
        onResponse: async ({ result, network }) => {
          const text = lastAssistantTextMessageContent(result);
          if (text && network && text.includes("<task_summary>")) {
            network.state.data.summary = text;
          }
          return result;
        },
      },
    });

    const network = createNetwork<AgentState>({
      name: "coding-agent-network",
      agents: [codeAgent],
      maxIter: 15,
      defaultState: state,
      router: async ({ network }) => {
        if (network.state.data.summary) return;
        return codeAgent;
      },
    });

    const result = await network.run(data.value, { state });

    const summary = result.state.data.summary;
    const files = result.state.data.files || {};
    const isError = !summary || Object.keys(files).length === 0;

    if (isError) {
      await step.run("save-error", async () => {
        await prisma.message.create({
          data: {
            projectId: data.projectId,
            content: FAILURE_MESSAGE,
            role: "ASSISTANT",
            type: "ERROR",
          },
        });
        if (data.userId) await refundCredits(data.userId);
      });
      return { error: true };
    }

    const fragmentTitleGenerator = createAgent({
      name: "fragment-title-generator",
      description: "A fragment title generator",
      system: FRAGMENT_TITLE_PROMPT,
      model: copyModel,
    });

    const responseGenerator = createAgent({
      name: "response-generator",
      description: "A response generator",
      system: RESPONSE_PROMPT,
      model: copyModel,
    });

    const { output: titleOutput } = await fragmentTitleGenerator.run(summary);
    const { output: responseOutput } = await responseGenerator.run(summary);

    const title = parseAgentOutput(titleOutput, "Untitled build").replace(
      /^["']|["']$/g,
      ""
    );
    const response = parseAgentOutput(
      responseOutput,
      "Here's your build. Open the preview to try it."
    );

    const sandboxUrl = await step.run("get-sandbox-url", async () => {
      const sandbox = await getSandbox(sandboxId);
      return previewUrl(sandbox);
    });

    await step.run("save-result", async () => {
      const priorBuilds = await prisma.fragment.count({
        where: { message: { projectId: data.projectId } },
      });

      await prisma.message.create({
        data: {
          projectId: data.projectId,
          content: response,
          role: "ASSISTANT",
          type: "RESULT",
          fragment: { create: { sandboxUrl, title, files } },
        },
      });

      // Name the project after its first build instead of the random slug,
      // and bump updatedAt so the project list is ordered by activity.
      await prisma.project.update({
        where: { id: data.projectId },
        data: priorBuilds === 0 ? { name: title } : { updatedAt: new Date() },
      });
    });

    return { url: sandboxUrl, title, files, summary };
  }
);
