import axios from "axios";
import { getModel } from "../utils/model.js";
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getDownloadUrl } from "../utils/getDownloadUrl.js";
import { checkAgentLimit } from "../config/agentRateLimit.js";
import { deductCredits } from "../utils/deductCredits.js";
import redis from "../../../shared/redis/redis.js";

export const imageAgent = async (state) => {

  try {

    await checkAgentLimit(state.userId, "image");
    await deductCredits(state.userId, "image");

    const prevPrompt = state.conversationId
      ? await redis.get(`image_ctx:${state.conversationId}`).catch(() => null)
      : null;

    const contextBlock = prevPrompt
      ? `\nPrevious image was generated with this prompt: "${prevPrompt}"\nThe user wants to modify/continue from that. Create a new prompt that reflects the change.\n\n`
      : "";

    const llm = getModel("image");

    const promptResponse = await llm.invoke(`

Create a concise image generation prompt (under 300 chars) for:

${state.prompt}
${contextBlock}
Requirements: cinematic, realistic, high quality, sharp focus.

Return ONLY the prompt text, nothing else.

`);

    const enhancedPrompt = promptResponse.content.trim().slice(0, 500);

    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}`;

    const imageResponse = await axios.get(imageUrl, { responseType: "arraybuffer", timeout: 120000 });

    const imageBuffer = Buffer.from(imageResponse.data);
    const fileName = `image-${Date.now()}.png`;

    await uploadToS3(imageBuffer, fileName, "image/png");
    const downloadUrl = await getDownloadUrl(fileName, 24*60*60);

    return {
      ...state,
      _imagePrompt: enhancedPrompt,
      response: `
# 🖼️ Image Generated Successfully

![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

⏳ Link expires in 24 hours.
`
    };

  } catch (error) {
    console.log("Image Agent Error:", error);
    return {
      ...state,
      response: error?.data?.message || error?.message || "❌ Failed to generate image."
    };
  }
};