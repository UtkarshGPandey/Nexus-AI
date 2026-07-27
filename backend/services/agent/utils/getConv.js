import axios from "axios";
import { resolveServiceUrl } from "../../../shared/resolveServiceUrl.js";

export const getConversationHistory = async (conversationId) => {
  if (!conversationId) return [];

  try {
    const chatUrl = resolveServiceUrl(process.env.CHAT_SERVICE, "https://nexus-chat-xcye.onrender.com", "http://localhost:8002");

    const response = await axios.get(`${chatUrl}/get-messages/${conversationId}`, {
      timeout: 3500
    });
    return response.data || [];
  } catch (err) {
    console.warn("⚠️ getConversationHistory skipped or timed out:", err.message);
    return [];
  }
};