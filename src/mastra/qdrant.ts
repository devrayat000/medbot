import type { GoogleGenerativeAIEmbeddingProviderOptions } from "@ai-sdk/google";
import { ModelRouterEmbeddingModel } from "@mastra/core/llm";
import { QdrantVector } from "@mastra/qdrant";
import { createVectorQueryTool } from "@mastra/rag";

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
  // Filtering is disabled. Qdrant requires a payload index for every filtered
  // field, so LLM-generated filters would otherwise 400. Re-enabling requires
  // payload indexes on the filterable fields (subject, chapter, page_number, …).
  enableFilter: false,
  // The collection stores vectors under a named vector ("embedding"), not the
  // default unnamed vector. Without this, Qdrant rejects queries with
  // 400 "Not existing vector name error".
  databaseConfig: {
    qdrant: {
      using: "embedding",
    },
  },
  providerOptions: {
    google: {
      outputDimensionality: 3072, // Choose 768, 1536, or 3072
      taskType: "SEMANTIC_SIMILARITY", // Optional: optimizes retrieval quality
    } satisfies GoogleGenerativeAIEmbeddingProviderOptions,
  },
  // includeSources: false,
});
