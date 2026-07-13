import { Mastra } from "@mastra/core";
import { ragAgent } from "./agent";

export const mastra = new Mastra({
  agents: {
    ragAgent,
  },
});
