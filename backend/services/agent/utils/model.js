import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenRouter } from "@langchain/openrouter";
import dotenv from "dotenv";
dotenv.config();

const openRouterApiKey = process.env.OPENROUTER_API_KEY || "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";
process.env.OPENROUTER_API_KEY = openRouterApiKey;

const getOpenRouterModel = () => new ChatOpenRouter({
  model: "deepseek/deepseek-chat",
  temperature: 0.7,
  maxTokens: 2500,
  openAIApiKey: openRouterApiKey,
  apiKey: openRouterApiKey
});

const getGeminiModel = () => new ChatGoogleGenerativeAI({
  model: "gemini-1.5-flash",
  apiKey: process.env.GOOGLE_API_KEY
});

const getGroqModel = () => new ChatGroq({
  model: "llama-3.3-70b-versatile",
  temperature: 0,
  maxTokens: undefined,
  maxRetries: 2,
  apiKey: process.env.GROQ_API_KEY
});

export const gemini = getGeminiModel();

export const getModel = (agent) => {
  const hasOpenRouter = Boolean(openRouterApiKey);
  const hasGemini = Boolean(process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.startsWith("AIza"));
  const hasGroq = Boolean(process.env.GROQ_API_KEY);

  const defaultModel = hasOpenRouter ? getOpenRouterModel() : (hasGemini ? getGeminiModel() : (hasGroq ? getGroqModel() : getOpenRouterModel()));

  switch (agent) {
    case "coding":
      return getOpenRouterModel();
    case "vision":
      return hasGemini ? getGeminiModel() : defaultModel;
    case "chat":
    case "search":
    case "image":
    default:
      return defaultModel;
  }
};