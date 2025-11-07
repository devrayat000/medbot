import { getWritable } from "workflow";
import {
  convertToModelMessages,
  generateObject,
  type UIMessageChunk,
  type UIMessage,
  type ModelMessage,
  tool,
} from "ai";
import { DurableAgent } from "@/lib/agent/durable-agent";
import { systemPrompts } from "@/lib/ai/prompts";
import { google, GoogleGenerativeAIProviderOptions } from "@ai-sdk/google";
import z from "zod";
import { findRelevantContent } from "@/lib/ai/retrieval";

async function decomposeQuery(messages: ModelMessage[]) {
  "use step";
  try {
    const { object: subQuestions } = await generateObject({
      system: `You are an expert at rewriting user questions into effective search queries for a vector database.\
            Based on the conversation history and the latest user question, formulate a list of self-contained search queries.\
            Each query should be concise, rich in keywords, and stripped of conversational filler.\
            They should capture the core semantic intent of the user's request.`,
      model: google("gemini-2.5-pro"),
      //   abortSignal,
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
    throw error;
  }
}

async function findContext(questions: string[]) {
  "use step";

  try {
    const results = await Promise.all(
      questions.map((question) => findRelevantContent(question, { topK: 5 })),
    );
    // Return compact context for the model
    return results.map((result, index) => ({
      question: questions[index],
      contexts: result,
    }));
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    return [];
  }
}

async function findContent(question: string) {
  "use step";

  try {
    const result = await findRelevantContent(question, { topK: 5 });
    return {
      question,
      contexts: result,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    console.error("Error in findContent:", message);
    return {
      question,
      contexts: [],
    };
  }
}

const getInformationTool = tool({
  description:
    "get information from your Qdrant knowledge base to answer questions",
  inputSchema: z.object({
    question: z
      .string()
      .describe(`A self-contained search query formulated from the user's request and conversation history.\
            The query should be concise, keyword-rich, and capture the core semantic intent for searching a vector database.`),
  }),
  providerOptions: {
    google: {} satisfies GoogleGenerativeAIProviderOptions,
  },
  type: "function",
  async execute({ question }) {
    console.log("Executing getInformationTool", { question });
    // const decomposedQueries = await decomposeQuery(messages);
    // console.log("Decomposed Queries:", decomposedQueries);
    // const contexts = await findContext(decomposedQueries);
    // console.log("Retrieved Contexts:", contexts);
    return [];
  },
});

export async function ragWorkflow(messages: UIMessage[]) {
  "use workflow";

  console.log("Starting workflow");

  const writable = getWritable<UIMessageChunk>();

  const agent = new DurableAgent({
    model: "google/gemini-2.5-pro",
    system: systemPrompts[0],
    tools: {
      getInformation: {
        description:
          "get information from your Qdrant knowledge base to answer questions",
        inputSchema: z.object({
          question: z
            .string()
            .describe(`A self-contained search query formulated from the user's request and conversation history.\
            The query should be concise, keyword-rich, and capture the core semantic intent for searching a vector database.`),
        }),
        providerOptions: {
          google: {} satisfies GoogleGenerativeAIProviderOptions,
        },
        type: "function",
        async execute({ question }) {
          console.log("Executing getInformationTool", { question });
          // const decomposedQueries = await decomposeQuery(messages);
          // console.log("Decomposed Queries:", decomposedQueries);
          // const contexts = await findContext(decomposedQueries);
          // console.log("Retrieved Contexts:", contexts);
          const contexts = await findContent(question);
          return contexts;
        },
      },
    },
  });

  await agent.stream({
    messages: convertToModelMessages(messages),
    writable,
  });

  console.log("Finished workflow");
}
