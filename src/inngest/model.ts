import { openai } from "@inngest/agent-kit";

/**
 * The agents talk to any OpenAI-compatible endpoint.
 *
 * - Vercel AI Gateway is preferred when AI_GATEWAY_API_KEY is set.
 * - Otherwise falls back to GitHub Models with OPENAI_API_KEY.
 *
 * AI_MODEL overrides the model id (gateway ids look like "openai/gpt-4.1"
 * or "anthropic/claude-sonnet-4.5").
 */
const useGateway = Boolean(process.env.AI_GATEWAY_API_KEY);

const apiKey = useGateway
  ? process.env.AI_GATEWAY_API_KEY!
  : process.env.OPENAI_API_KEY!;

const baseUrl = useGateway
  ? "https://ai-gateway.vercel.sh/v1/"
  : "https://models.github.ai/inference/";

const modelId = process.env.AI_MODEL || "openai/gpt-4.1";

/** The coding agent: low temperature, follows tool instructions closely. */
export const codeModel = openai({
  apiKey,
  baseUrl,
  model: modelId,
  defaultParameters: { temperature: 0.1 },
});

/** Short copy (titles, the reply to the user). */
export const copyModel = openai({
  apiKey,
  baseUrl,
  model: modelId,
  defaultParameters: { temperature: 0.4 },
});
