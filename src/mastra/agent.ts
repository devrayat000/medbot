import { Agent } from "@mastra/core/agent";
import { systemPrompts } from "./prompts";
import { qdrantQueryTool } from "./qdrant";

export const ragAgent = new Agent({
  id: "rag-agent",
  model: "google/gemini-3.1-flash-lite",
  name: "RAG Agent",
  instructions: systemPrompts[0],
  tools: {
    retrievalTool: qdrantQueryTool,
  },
});
