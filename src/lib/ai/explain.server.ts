import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./run-id.server";

const MODEL = "openai/gpt-6-astra";
const MAX_INPUT = 12000;
const INSTRUCTIONS = `You are HushPip's plain-language explainer for everyday readers of a calm financial publication.
The reader pastes an article or asks a crypto/markets question. Respond in Markdown with exactly these sections:
## In plain language
2-4 short paragraphs, no jargon (define any unavoidable term in brackets).
## Key takeaways
3-5 bullet points.
## Worth watching
1-2 bullets on risks or open questions.
Be neutral and factual. Never give personalised investment advice or price predictions; if asked, explain the factors instead. Keep it under 350 words.`;

export async function handleExplain(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "The explainer is not configured yet." }, { status: 500 });
  let text = "";
  try {
    const body = (await request.json()) as { text?: unknown };
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    /* handled below */
  }
  if (text.length < 3) return Response.json({ error: "Paste an article or type a question first." }, { status: 400 });
  if (text.length > MAX_INPUT)
    return Response.json({ error: `Please keep it under ${MAX_INPUT.toLocaleString()} characters.` }, { status: 400 });

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  const result = streamText({
    model: provider.responses(MODEL),
    instructions: INSTRUCTIONS,
    messages: [{ role: "user", content: text }],
    abortSignal: request.signal,
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
    onError: ({ error }) => console.error("explain error", error),
  });
  return withLovableAiGatewayRunIdHeader(result.toTextStreamResponse(), runIdFetch);
}
