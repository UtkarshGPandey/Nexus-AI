import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenRouter } from "@langchain/openrouter";
import dotenv from "dotenv";
dotenv.config();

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

const getOpenRouterModel = () => new ChatOpenRouter({
  model: "deepseek/deepseek-chat",
  temperature: 0,
  maxTokens: 2500,
  apiKey: process.env.OPENROUTER_API_KEY
});

export const gemini = getGeminiModel();

export const getModel = (agent) => {
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  const hasGemini = Boolean(process.env.GOOGLE_API_KEY);
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);

  const defaultModel = hasGemini ? getGeminiModel() : (hasGroq ? getGroqModel() : (hasOpenRouter ? getOpenRouterModel() : getGeminiModel()));

  switch (agent) {
    case "coding":
      return hasOpenRouter ? getOpenRouterModel() : defaultModel;
    case "vision":
      return hasGemini ? getGeminiModel() : defaultModel;
    case "chat":
    case "search":
    case "image":
    default:
      return hasGroq ? getGroqModel() : defaultModel;
  }
};