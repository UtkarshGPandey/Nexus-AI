import axios from "axios";

export const getConversationHistory = async (conversationId) => {
  if (!conversationId) return [];

  try {
    const rawChatUrl = process.env.CHAT_SERVICE;
    const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
    let chatUrl = isProd ? "https://nexus-chat-xcye.onrender.com" : "http://localhost:8002";
    if (rawChatUrl && rawChatUrl.startsWith("http") && !rawChatUrl.includes("nexus-chat:") && !rawChatUrl.includes("chat-service:")) {
      chatUrl = rawChatUrl.replace(/\/$/, "");
    }

    const response = await axios.get(`${chatUrl}/get-messages/${conversationId}`, {
      timeout: 3500
    });
    return response.data || [];
  } catch (err) {
    console.warn("⚠️ getConversationHistory skipped or timed out:", err.message);
    return [];
  }
};