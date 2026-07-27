import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getMemory } from "../utils/memory.js";
import { getModel } from "../utils/model.js";
import { checkAgentLimit } from "../config/agentRateLimit.js";
import { deductCredits } from "../utils/deductCredits.js";


export const chatAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "chat");
    await deductCredits(state.userId, "chat", { email: state.userEmail, sessionId: state.sessionId });

    const llm = getModel("chat");
    const history = await getMemory(state.conversationId);

    const formattedResults = state.searchResults?.results
      ? state.searchResults.results.map(r => `Title: ${r.title}\nURL: ${r.url}\nContent: ${r.content}`).join("\n\n")
      : (typeof state.searchResults === 'string' ? state.searchResults : JSON.stringify(state.searchResults));

    const searchContext = state.searchResults
      ? `\nWeb Search Results:\n\n${formattedResults}\n\nAnswer the user using only the above search results.\n`
      : "";

    const messages = [
      new SystemMessage(
        `You are NexusAI, an intelligent AI assistant.\n${searchContext}\nIf searchContext exists:\n- Use search results to answer.\n- Do not mention internal tools.\nRules:\n- For simple questions, greetings, and short queries, respond naturally in plain text.\n- For technical, educational, coding, or detailed topics, use clean Markdown.\nFormatting:\n- Use # for titles and ## for sections.\n- Leave a blank line after headings.\n- Use bullet points for lists.\n- Use numbered lists for steps.\n- Use fenced code blocks with language tags for code.\n- Keep paragraphs short and readable.\n- Never write headings and content on the same line.\n- Never generate large walls of text.`
      )
    ];

    history.forEach((msg) => {
      if (msg.role === "user") {
        messages.push(new HumanMessage(msg.content));
      }
      if (msg.role === "assistant") {
        messages.push(new AIMessage(msg.content));
      }
    });

    messages.push(new HumanMessage(state.prompt));

    const response = await llm.invoke(messages);
    const images = state.searchResults?.images || [];

    return {
      ...state,
      response: response.content,
      images: images
    };
  } catch (error) {
    console.error("Chat Agent Error:", error);
    return {
      ...state,
      response: error?.data?.message || error?.message || "Failed to generate chat response."
    };
  }
};