import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenRouter } from "@langchain/openrouter";
import dotenv from "dotenv";
dotenv.config();

const openRouterApiKey = process.env.OPENROUTER_API_KEY || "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";
process.env.OPENROUTER_API_KEY = openRouterApiKey;

const createOpenRouterModel = (modelName, maxTokens = 8192, temperature = 0.2) => new ChatOpenRouter({
  model: modelName,
  temperature: temperature,
  maxTokens: maxTokens,
  max_tokens: maxTokens,
  openAIApiKey: openRouterApiKey,
  apiKey: openRouterApiKey
});

const getGeminiModel = (temperature = 0.2) => {
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.startsWith("AIza")) {
    return new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash",
      temperature: temperature,
      maxOutputTokens: 8192,
      apiKey: process.env.GOOGLE_API_KEY
    });
  }
  return null;
};

const getGroqModel = (temperature = 0) => {
  if (process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes("your_") && process.env.GROQ_API_KEY.startsWith("gsk_")) {
    return new ChatGroq({
      model: "llama-3.3-70b-versatile",
      temperature: temperature,
      maxTokens: 8192,
      maxRetries: 2,
      apiKey: process.env.GROQ_API_KEY
    });
  }
  return null;
};

const isTruncatedOutput = (text, agentType) => {
  if (!text || typeof text !== "string") return true;
  const trimmed = text.trim();

  if (
    trimmed.endsWith("<") ||
    trimmed.endsWith("</") ||
    trimmed.endsWith("<h") ||
    trimmed.endsWith("<d") ||
    trimmed.endsWith("<s") ||
    trimmed.endsWith("class=") ||
    trimmed.endsWith("style=") ||
    trimmed.endsWith("id=") ||
    trimmed.endsWith("=") ||
    trimmed.endsWith("...") ||
    trimmed.endsWith("/*") ||
    trimmed.endsWith("//")
  ) {
    return true;
  }

  if (agentType === "coding") {
    const hasHtmlStart = trimmed.includes("<!DOCTYPE") || trimmed.includes("<html") || trimmed.includes("FILE: index.html");
    const hasHtmlEnd = trimmed.includes("</html>");
    if (hasHtmlStart && !hasHtmlEnd) {
      return true;
    }
  }

  return false;
};

export const invokeWithFallback = async (input, agentType = "chat") => {
  const attempts = [];
  const temp = agentType === "coding" ? 0.1 : 0.7;

  // 1. Primary Verified Working Provider (OpenRouter DeepSeek Chat)
  if (openRouterApiKey) {
    if (agentType === "coding") {
      attempts.push({ name: "OpenRouter deepseek-chat", instance: createOpenRouterModel("deepseek/deepseek-chat", 8192, temp) });
      attempts.push({ name: "OpenRouter qwen-2.5-coder", instance: createOpenRouterModel("qwen/qwen-2.5-coder-32b-instruct", 8192, temp) });
      attempts.push({ name: "OpenRouter llama-3.3-70b", instance: createOpenRouterModel("meta-llama/llama-3.3-70b-instruct", 8192, temp) });
    } else {
      attempts.push({ name: "OpenRouter deepseek-chat", instance: createOpenRouterModel("deepseek/deepseek-chat", 4096, temp) });
      attempts.push({ name: "OpenRouter llama-3.3-70b", instance: createOpenRouterModel("meta-llama/llama-3.3-70b-instruct", 4096, temp) });
      attempts.push({ name: "OpenRouter qwen-2.5-coder", instance: createOpenRouterModel("qwen/qwen-2.5-coder-32b-instruct", 4096, temp) });
    }
  }

  // 2. High-speed Groq provider (if valid key is set)
  const groqModel = getGroqModel(temp);
  if (groqModel) attempts.push({ name: "Groq Llama 3.3", instance: groqModel });

  // 3. Google Gemini Flash provider (if valid key is set)
  const geminiModel = getGeminiModel(temp);
  if (geminiModel) attempts.push({ name: "Google Gemini Flash", instance: geminiModel });

  let lastError = null;
  for (const attempt of attempts) {
    try {
      const response = await attempt.instance.invoke(input);
      if (response && response.content) {
        const text = typeof response.content === "string" ? response.content.trim() : "";
        const isTruncated = isTruncatedOutput(text, agentType);

        if (isTruncated) {
          console.warn(`⚠️ Model output truncated (${attempt.name}). Cascading to next fallback model...`);
          continue;
        }
        return response;
      }
    } catch (err) {
      console.warn(`⚠️ Model attempt failed (${attempt.name}): ${err.message}. Trying next fallback model...`);
      lastError = err;
    }
  }

  throw lastError || new Error("All AI model providers failed or are rate limited. Please try again.");
};

export const gemini = getGeminiModel();

export const getModel = (agent) => {
  return {
    invoke: async (input) => {
      return await invokeWithFallback(input, agent);
    }
  };
};