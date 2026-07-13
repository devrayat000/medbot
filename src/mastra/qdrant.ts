import { QdrantVector } from "@mastra/qdrant";
import { ModelRouterEmbeddingModel } from "@mastra/core/llm";
import { createVectorQueryTool } from "@mastra/rag";
import { GoogleGenerativeAIEmbeddingProviderOptions } from "@ai-sdk/google";

const vectorStore = new QdrantVector({
  id: "qdrant-vector-store",
  apiKey: process.env.QDRANT_API_KEY,
  url: process.env.QDRANT_URL,
});

const embeddingModel = new ModelRouterEmbeddingModel(
  "google/gemini-embedding-001",
);

export const qdrantQueryTool = createVectorQueryTool({
  indexName: process.env.QDRANT_COLLECTION || "default",
  vectorStore,
  model: embeddingModel,
  enableFilter: true,
  providerOptions: {
    google: {
      outputDimensionality: 3072, // Choose 768, 1536, or 3072
      taskType: "SEMANTIC_SIMILARITY", // Optional: optimizes retrieval quality
    } satisfies GoogleGenerativeAIEmbeddingProviderOptions,
  },
  // includeSources: false,
});
