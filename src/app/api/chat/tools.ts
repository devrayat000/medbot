import {
  tool,
  generateObject,
  Experimental_Agent as Agent,
  stepCountIs,
} from "ai";
import { z } from "zod";
import { findRelevantContent } from "@/lib/ai/retrieval";
import { google, GoogleGenerativeAIProviderOptions } from "@ai-sdk/google";

export const decomposeQueryTool = tool({
  //   id: "decomposeQuery",
  description:
    "Decompose a complex question into simpler sub-questions to facilitate targeted information retrieval. Run ONLY ONCE.",
  providerOptions: {
    google: {} satisfies GoogleGenerativeAIProviderOptions,
  },
  type: "function",
  inputSchema: z.object({
    question: z
      .string()
      .describe(`A complex user question that may require decomposition.`),
  }),
  async execute({ question }, { messages, abortSignal, experimental_context }) {
    try {
      const { object: subQuestions } = await generateObject({
        system: `You are an expert at rewriting user questions into effective search queries for a vector database.\
        Based on the conversation history and the latest user question, formulate a list of self-contained search queries.\
        Each query should be concise, rich in keywords, and stripped of conversational filler.\
        They should capture the core semantic intent of the user's request.`,
        model: google("gemini-2.5-pro"),
        abortSignal,
        messages,
        schema: z
          .array(z.string())
          .describe(
            "An array of simpler sub-questions derived from the main question.",
          ),
      });

      return subQuestions;
    } catch (error) {
      console.error("Error in decomposeQueryTool:", error);
    }
  },
});

export const getContextTool = tool({
  description:
    "Retrieve relevant context information based on the user's query.",
  providerOptions: {
    google: {} satisfies GoogleGenerativeAIProviderOptions,
  },
  inputSchema: z.object({
    question: z.string().describe("A search query to retrieve context for."),
  }),
  type: "function",
  async execute({ question }) {
    try {
      const results = await findRelevantContent(question, {
        topK: 5,
      });
      // Return compact context for the model
      return results.map((r) => ({ content: r.content, score: r.score }));
    } catch (err) {
      const message = err instanceof Error ? err.message : "unknown error";
      return [{ content: "", score: 0, error: `retrieval failed: ${message}` }];
    }
  },
});

export const ragAgent = new Agent({
  model: google(process.env.GOOGLE_MODEL ?? "gemini-2.5-pro"),
  temperature: 0.2,
  stopWhen: stepCountIs(10),
  // system: systemPrompts[promptIndex],
  tools: {
    decomposeQuery: decomposeQueryTool,
    getContext: getContextTool,
  },
  prepareStep({ stepNumber, steps }) {
    console.log(stepNumber, steps);
    if (stepNumber === 0) {
      return {
        toolChoice: { type: "tool", toolName: "decomposeQuery" }, // MUST call tool now
      };
    }

    if (stepNumber > 0) {
      const firstToolResult = steps[0].staticToolResults[0];
      console.log("First tool result:", steps[0].content);
      if (
        firstToolResult &&
        firstToolResult.toolName === "decomposeQuery" &&
        firstToolResult.output
      ) {
        const subQuestions: string[] = firstToolResult.output;
        if (stepNumber - 1 < subQuestions.length) {
          return {
            toolChoice: { type: "tool", toolName: "getContext" }, // MUST call tool now
          };
        }
      }
    }

    return {
      toolChoice: "none", // no tools, generate text
    };
  },
});
