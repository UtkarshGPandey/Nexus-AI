export const routerNode = async (state) => {

  if (state.agent && state.agent !== "auto") {
    return { ...state, agent: state.agent };
  }

  if (state.file) {
    if (state.file.mimetype.startsWith("image/")) {
      return { ...state, agent: "vision" };
    }
    if (state.file.mimetype === "application/pdf") {
      return { ...state, agent: "pdf_rag" };
    }
  }

  const prompt = state.prompt?.toLowerCase() || "";
  const imageKeywords = ["generate image", "create image", "make an image", "draw", "generate a picture", "create a picture", "generate a photo", "create a photo", "generate a logo", "create an image", "modify the image", "change the image", "edit the image", "make it more", "make it look", "make this", "modify this"];
  const searchKeywords = ["search for", "look up", "find information", "what is the latest", "current news", "google", "who is", "latest", "news about", "search the web", "tell me about recent"];
  const codingKeywords = ["write code", "create a website", "build an app", "develop a", "programming", "code a", "generate code", "create a project", "build a", "make a website", "create a landing page", "build a landing page"];
  const pdfKeywords = ["generate pdf", "create pdf", "make a pdf", "pdf about", "document about"];
  const pptKeywords = ["generate ppt", "create presentation", "make a presentation", "create ppt", "make a ppt", "presentation about", "powerpoint", "slides about"];

  if (imageKeywords.some(k => prompt.includes(k))) return { ...state, agent: "image" };
  if (searchKeywords.some(k => prompt.includes(k))) return { ...state, agent: "search" };
  if (codingKeywords.some(k => prompt.includes(k))) return { ...state, agent: "coding" };
  if (pdfKeywords.some(k => prompt.includes(k))) return { ...state, agent: "pdf" };
  if (pptKeywords.some(k => prompt.includes(k))) return { ...state, agent: "ppt" };

  return { ...state, agent: "chat" };

};