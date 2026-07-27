import redis from "../../../shared/redis/redis.js";
import { graph } from "../graph/supervisor.graph.js";
import { addMessage } from "../utils/memory.js";
import axios from "axios";

export const chat = async (req, res, next) => {
  try {
    const { prompt, conversationId, agent } = req.body;

    console.log("Chat prompt received:", prompt);

    await addMessage(conversationId, "user", prompt);

    const rawChatUrl = process.env.CHAT_SERVICE;
    const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
    let chatUrl = isProd ? "https://nexus-chat-xcye.onrender.com" : "http://localhost:8002";
    if (rawChatUrl && rawChatUrl.startsWith("http") && !rawChatUrl.includes("nexus-chat:") && !rawChatUrl.includes("chat-service:")) {
      if (!isProd || (!rawChatUrl.includes("localhost") && !rawChatUrl.includes("127.0.0.1"))) {
        chatUrl = rawChatUrl.replace(/\/$/, "");
      }
    }

    try {
      await axios.post(`${chatUrl}/save-message`, {
        conversationId,
        role: "user",
        content: prompt
      }, { timeout: 3500 }).catch(err => console.warn("Save user message warning:", err.message));
    } catch (e) {
      console.warn("Save user message error:", e.message);
    }

    const result = await graph.invoke({
      prompt,
      conversationId,
      userId: req.headers["x-user-id"] || req.body?.userId || "guest_user",
      agent,
      file: req.file
    });

    console.log("Graph execution completed");

    await addMessage(conversationId, "assistant", result.response);

    try {
      await axios.post(`${chatUrl}/save-message`, {
        conversationId,
        role: "assistant",
        content: result.response || result.aiResponse || "No response generated.",
        images: result.images,
        artifacts: result.artifacts || []
      }, { timeout: 3500 }).catch(err => console.warn("Save assistant message warning:", err.message));
    } catch (e) {
      console.warn("Save assistant message error:", e.message);
    }

    return res.json({
      success: true,
      answer: result.response || result.aiResponse || "No response generated.",
      images: result.images || [],
      artifacts: result.artifacts || []
    });
  } catch (error) {
    console.error("Agent chat controller error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "An error occurred while processing your request."
    });
  }
};

import { uploadToS3 } from "../utils/uploadToS3.js";
import crypto from "crypto";

export const deploy = async (req, res, next) => {
  try {
    const { title, files } = req.body;
    if (!files || !Array.isArray(files) || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files provided for deployment"
      });
    }

    const deployId = crypto.randomBytes(6).toString("hex");

    for (const file of files) {
      const buffer = Buffer.from(file.content, "utf-8");
      const path = `deploys/site-${deployId}/${file.name}`;
      
      let contentType = "text/plain";
      if (file.name.endsWith(".html")) contentType = "text/html";
      else if (file.name.endsWith(".css")) contentType = "text/css";
      else if (file.name.endsWith(".js")) contentType = "application/javascript";
      else if (file.name.endsWith(".json")) contentType = "application/json";
      else if (file.name.endsWith(".svg")) contentType = "image/svg+xml";

      await uploadToS3(buffer, path, contentType, "public-read");
    }

    const bucket = process.env.AWS_BUCKET_NAME;
    const region = process.env.AWS_REGION || "ap-south-1";
    const url = `https://${bucket}.s3.${region}.amazonaws.com/deploys/site-${deployId}/index.html`;

    return res.json({
      success: true,
      url,
      deployId
    });
  } catch (error) {
    next(error);
  }
};