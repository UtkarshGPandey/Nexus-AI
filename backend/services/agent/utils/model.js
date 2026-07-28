import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenRouter } from "@langchain/openrouter";
import dotenv from "dotenv";
dotenv.config();

const groq = new ChatGroq({
  model: "llama-3.3-70b-versatile",
  temperature: 0,
  maxTokens: 2048,
  apiKey: process.env.GROQ_API_KEY
});

const gemini = new ChatGoogleGenerativeAI({
  model: "gemini-1.5-flash",
  temperature: 0.2,
  maxOutputTokens: 2048,
  apiKey: process.env.GOOGLE_API_KEY
});

const openrouter = new ChatOpenRouter({
  model: "deepseek/deepseek-chat",
  temperature: 0,
  maxTokens: 2500
});

export const getModel = (agent) => {
  switch (agent) {
    case "chat":
      return groq;
    case "search":
      return groq;
    case "router":
      return groq;
    case "coding":
      return openrouter;
    case "image":
      return gemini;
    case "vision":
      return gemini;
    case "pdf":
      return groq;
    case "ppt":
      return groq;
    case "pdf-rag":
      return groq;
    default:
      return groq;
  }
};