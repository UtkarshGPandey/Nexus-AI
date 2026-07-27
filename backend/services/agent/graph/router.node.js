import { getModel } from "../utils/model.js";

export const routerNode =
async(state)=>{


if (

    state.agent &&

    state.agent !== "auto"

) {

    return {

        ...state,

        agent: state.agent

    };

}


if(state.file){

    if(

        state.file.mimetype.startsWith("image/")

    ){

        return{

            ...state,

            agent:"vision"

        };

    }

}

if(state.file){

    if(state.file.mimetype==="application/pdf"){

        return{

            ...state,

            agent:"pdf_rag"

        };

    }

}


  let chosenAgent = "chat";
  try {
    const llm = getModel("router");
    const result = await llm.invoke(`
You are an agent router.

Available agents:
- chat
- search
- coding
- pdf
- ppt
- image 

Rules:
chat: General conversation, explanations, learning, questions.
search: Current events, latest information, news, internet lookup.
coding: Generate code, debug code, build projects, architecture.
pdf: Questions about generating PDFs.
ppt: Questions about generating PPTs.

Return ONLY one word: chat, search, coding, pdf, ppt, image.

User Query:
${state.prompt}
`);
    const parsed = result?.content?.trim()?.toLowerCase();
    if (parsed && ["chat", "search", "coding", "pdf", "ppt", "image"].includes(parsed)) {
      chosenAgent = parsed;
    }
  } catch (err) {
    console.warn("Router LLM warning, defaulting to chat:", err.message);
  }

  return {
    ...state,
    agent: chosenAgent
  };

};