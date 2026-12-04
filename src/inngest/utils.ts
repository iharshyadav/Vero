import { Sandbox } from "@e2b/code-interpreter";
import type { AgentResult, Message, TextMessage } from "@inngest/agent-kit";

/** E2B template built from sandbox-templates/nextjs. */
export const SANDBOX_TEMPLATE = process.env.E2B_TEMPLATE || "nextjs-demo-1274";

/** How long a sandbox (and so its preview URL) stays alive after last use. */
export const SANDBOX_TIMEOUT_MS = 30 * 60 * 1000;

export async function createSandbox() {
  return Sandbox.create(SANDBOX_TEMPLATE, { timeoutMs: SANDBOX_TIMEOUT_MS });
}

/** Reconnects to a running sandbox and pushes its expiry forward. */
export async function getSandbox(sandboxId: string) {
  const sandbox = await Sandbox.connect(sandboxId);
  await sandbox.setTimeout(SANDBOX_TIMEOUT_MS);
  return sandbox;
}

export function previewUrl(sandbox: Sandbox) {
  return `https://${sandbox.getHost(3000)}`;
}

/** Waits until the dev server inside the sandbox answers on port 3000. */
export async function waitForDevServer(sandbox: Sandbox, attempts = 30) {
  for (let i = 0; i < attempts; i++) {
    const result = await sandbox.commands
      .run(
        "curl -s -o /dev/null -w '%{http_code}' http://localhost:3000 || true"
      )
      .catch(() => null);
    if (result?.stdout.trim() === "200") return true;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

function textOf(message: TextMessage) {
  return typeof message.content === "string"
    ? message.content
    : message.content.map((part) => part.text).join("");
}

export function lastAssistantTextMessageContent(result: AgentResult) {
  const index = result.output.findLastIndex(
    (message) => message.role === "assistant"
  );
  const message = result.output[index] as TextMessage | undefined;
  return message?.content ? textOf(message) : undefined;
}

/** First text message of an agent run, or the fallback if there is none. */
export function parseAgentOutput(value: Message[], fallback: string) {
  const output = value.find((message) => message.type === "text") as
    | TextMessage
    | undefined;
  const text = output ? textOf(output).trim() : "";
  return text || fallback;
}
