import { google, GoogleGenerativeAIProviderOptions } from "@ai-sdk/google";
import {
  convertToModelMessages,
  streamText,
  type UIMessage,
  tool,
  stepCountIs,
  generateText,
} from "ai";
import { findRelevantContent } from "@/lib/ai/retrieval";
import { z } from "zod";
import { systemPrompts } from "@/lib/ai/prompts";
import { decomposeQueryTool, ragAgent } from "./tools";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  // allow selecting which system prompt to use via ?prompt=<index>
  const url = new URL(req.url);
  const promptParam = url.searchParams.get("prompt");
  let promptIndex = 0;
  if (promptParam) {
    const p = Number(promptParam);
    if (!Number.isNaN(p) && p >= 0 && p < systemPrompts.length) promptIndex = p;
  }
  // const result = streamText({
  //   // make model configurable via env var; fallback to a sensible default
  //   model: google(process.env.GOOGLE_MODEL ?? "gemini-2.5-pro"),
  //   temperature: 0.2,
  //   messages: convertToModelMessages(messages),
  //   system: systemPrompts[promptIndex],
  //   // maxOutputTokens: 512,
  //   // stopWhen: stepCountIs(2),
  //   // prepareStep forces the first step to call the tool to retrieve context
  //   prepareStep: ({ stepNumber }) => {
  //     if (stepNumber === 0) {
  //       return {
  //         toolChoice: { type: "tool", toolName: "getInformation" }, // MUST call tool now
  //       };
  //     }
  //     return {
  //       toolChoice: "none", // no tools, generate text
  //     };
  //   },
  //   tools: {
  //     // getInformation: tool({
  //     //   description:
  //     //     "get information from your Qdrant knowledge base to answer questions",
  //     //   inputSchema: z.object({
  //     //     question: z
  //     //       .string()
  //     //       .describe(`A self-contained search query formulated from the user's request and conversation history.\
  //     //       The query should be concise, keyword-rich, and capture the core semantic intent for searching a vector database.`),
  //     //   }),
  //     //   providerOptions: {
  //     //     google: {} satisfies GoogleGenerativeAIProviderOptions,
  //     //   },
  //     //   type: "function",
  //     //   execute: async ({ question }, { messages, abortSignal }) => {
  //     //     console.log("Executing getInformation tool with question:", question);
  //     //     try {
  //     //       const prompt = await generateText({
  //     //         model: google(
  //     //           process.env.GOOGLE_RERANK_MODEL ?? "gemini-2.5-flash",
  //     //         ),
  //     //         messages,
  //     //         system: `You are an expert at rewriting user questions into effective search queries for a vector database.\
  //     //         Based on the conversation history and the latest user question, formulate a self-contained search query.\
  //     //         The query should be concise, rich in keywords, and stripped of conversational filler.\
  //     //         It should capture the core semantic intent of the user's request.`,
  //     //         // prompt: question,
  //     //         abortSignal,
  //     //       });

  //     //       const results = await findRelevantContent(prompt.text, {
  //     //         topK: 5,
  //     //       });
  //     //       // Return compact context for the model
  //     //       return results.map((r) => ({ content: r.content, score: r.score }));
  //     //     } catch (err) {
  //     //       const message =
  //     //         err instanceof Error ? err.message : "unknown error";
  //     //       return [
  //     //         { content: "", score: 0, error: `retrieval failed: ${message}` },
  //     //       ];
  //     //     }
  //     //   },
  //     // }),
  //     decomposeQuery: decomposeQueryTool,
  //   },
  //   // toolChoice: { toolName: "getInformation", type: "tool" },
  // });

  const result = ragAgent.stream({
    system: systemPrompts[promptIndex],
    messages: convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}
