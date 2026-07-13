import { createUIMessageStreamResponse } from "ai";
import { handleChatStream } from "@mastra/ai-sdk";
import { ragAgent } from "@/mastra/agent";
import { mastra } from "@/mastra";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const params = await req.json();

  const stream = await handleChatStream({
    agentId: ragAgent.id,
    mastra,
    params,
    version: "v6",
    messageMetadata: () => ({ createdAt: new Date().toISOString() }),
  });

  return createUIMessageStreamResponse({ stream });
}
