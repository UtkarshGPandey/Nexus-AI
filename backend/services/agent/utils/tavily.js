import { TavilySearch } from "@langchain/tavily";
import dotenv from "dotenv";
dotenv.config();

const tavilyApiKey = process.env.TAVILY_API_KEY || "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";
process.env.TAVILY_API_KEY = tavilyApiKey;

export const searchTool = new TavilySearch({
  maxResults: 5,
  topic: "general",
  includeImages: true,
  tavilyApiKey: tavilyApiKey
});
