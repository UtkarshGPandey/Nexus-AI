import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenRouter } from "@langchain/openrouter";
import dotenv from "dotenv";
dotenv.config();

const openRouterApiKey = process.env.OPENROUTER_API_KEY || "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";
process.env.OPENROUTER_API_KEY = openRouterApiKey;

const createOpenRouterModel = (modelName, maxTokens = 4096) => new ChatOpenRouter({
  model: modelName,
  temperature: 0.7,
  maxTokens: maxTokens,
  openAIApiKey: openRouterApiKey,
  apiKey: openRouterApiKey
});

const getGeminiModel = () => {
  if (process.env.GOOGLE_API_KEY && process.env.GOOGLE_API_KEY.startsWith("AIza")) {
    return new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash",
      apiKey: process.env.GOOGLE_API_KEY
    });
  }
  return null;
};

const getGroqModel = () => {
  if (process.env.GROQ_API_KEY && !process.env.GROQ_API_KEY.includes("your_") && process.env.GROQ_API_KEY.startsWith("gsk_")) {
    return new ChatGroq({
      model: "llama-3.3-70b-versatile",
      temperature: 0,
      maxRetries: 2,
      apiKey: process.env.GROQ_API_KEY
    });
  }
  return null;
};

export const invokeWithFallback = async (input, agentType = "chat") => {
  const attempts = [];

  if (openRouterApiKey) {
    if (agentType === "coding") {
      attempts.push({ name: "OpenRouter deepseek-chat", instance: createOpenRouterModel("deepseek/deepseek-chat", 8192) });
      attempts.push({ name: "OpenRouter llama-3.3-70b", instance: createOpenRouterModel("meta-llama/llama-3.3-70b-instruct", 8192) });
      attempts.push({ name: "OpenRouter mistral-small", instance: createOpenRouterModel("mistralai/mistral-small-24b-instruct-2501", 8192) });
      attempts.push({ name: "OpenRouter qwen-2.5-coder", instance: createOpenRouterModel("qwen/qwen-2.5-coder-32b-instruct", 8192) });
    } else {
      attempts.push({ name: "OpenRouter deepseek-chat", instance: createOpenRouterModel("deepseek/deepseek-chat", 4096) });
      attempts.push({ name: "OpenRouter llama-3.3-70b", instance: createOpenRouterModel("meta-llama/llama-3.3-70b-instruct", 4096) });
      attempts.push({ name: "OpenRouter qwen-2.5-coder", instance: createOpenRouterModel("qwen/qwen-2.5-coder-32b-instruct", 4096) });
      attempts.push({ name: "OpenRouter mistral-small", instance: createOpenRouterModel("mistralai/mistral-small-24b-instruct-2501", 4096) });
    }
  }

  const geminiModel = getGeminiModel();
  if (geminiModel) attempts.push({ name: "Google Gemini", instance: geminiModel });

  const groqModel = getGroqModel();
  if (groqModel) attempts.push({ name: "Groq Llama 3.3", instance: groqModel });

  let lastError = null;
  for (const attempt of attempts) {
    try {
      const response = await attempt.instance.invoke(input);
      if (response && response.content) {
        const text = typeof response.content === "string" ? response.content.trim() : "";
        const isTruncated = text.endsWith("<h") || text.endsWith("<") || text.endsWith("class=") ||
          (agentType === "coding" && text.includes("<!DOCTYPE") && !text.includes("</html>") && text.length < 1200);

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