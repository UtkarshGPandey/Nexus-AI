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

const geminiKey = process.env.GOOGLE_API_KEY;
const hasGemini = geminiKey && geminiKey.startsWith("AIza") && !geminiKey.includes("your_");
const gemini = hasGemini
  ? new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash",
      temperature: 0.2,
      maxOutputTokens: 2048,
      apiKey: geminiKey
    })
  : null;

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
      return gemini || groq;
    case "vision":
      return gemini || groq;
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