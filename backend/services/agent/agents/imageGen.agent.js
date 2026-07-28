import axios from "axios";
import { getModel } from "../utils/model.js";
import { getConversationHistory } from "../utils/getConv.js";
import { uploadToS3 } from "../utils/uploadToS3.js";
import { getDownloadUrl } from "../utils/getDownloadUrl.js";
import { checkAgentLimit } from "../config/agentRateLimit.js";
import { deductCredits } from "../utils/deductCredits.js";

export const imageAgent = async (state) => {

  try {

    await checkAgentLimit(state.userId, "image");
    await deductCredits(state.userId, "image");

    let prevPrompt = "";
    if (state.conversationId) {
      const history = await getConversationHistory(state.conversationId);
      for (let i = history.length - 1; i >= 1; i--) {
        const artifacts = history[i]?.artifacts;
        if (history[i].role === "assistant" && artifacts?.length) {
          const promptFile = artifacts
            .find(a => a.type === "image_meta")
            ?.files?.find(f => f.name === "prompt.txt");
          if (promptFile) {
            prevPrompt = promptFile.content;
          }
          break;
        }
      }
    }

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
      response: `
# 🖼️ Image Generated Successfully

![Generated Image](${downloadUrl})

📥 [Download Image](${downloadUrl})

⏳ Link expires in 24 hours.
`,
      artifacts: [{
        id: Date.now(),
        type: "image_meta",
        title: "Generated Image",
        files: [
          { name: "prompt.txt", content: enhancedPrompt },
          { name: "url.txt", content: downloadUrl }
        ]
      }]
    };

  } catch (error) {
    console.log("Image Agent Error:", error);
    return {
      ...state,
      response: error?.data?.message || error?.message || "❌ Failed to generate image."
    };
  }
};