import { Agent } from "@mastra/core/agent";
import { systemPrompts } from "./prompts";
import { QDRANT_PROMPT } from "@mastra/qdrant";
import { qdrantQueryTool } from "./qdrant";

export const ragAgent = new Agent({
  id: "rag-agent",
  model: "google/gemini-3.1-flash-lite",
  name: "RAG Agent",
  instructions: `\
    ${systemPrompts[0]}
    
    ${QDRANT_PROMPT}`,
  tools: {
    retrievalTool: qdrantQueryTool,
  },
});
