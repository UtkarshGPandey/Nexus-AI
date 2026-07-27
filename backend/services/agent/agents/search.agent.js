import { checkAgentLimit } from "../config/agentRateLimit.js";
import { deductCredits } from "../utils/deductCredits.js";
import { searchTool } from "../utils/tavily.js";



export const searchAgent = async (state) => {
  try {
    await checkAgentLimit(state.userId, "search");
    await deductCredits(state.userId, "search", { email: state.userEmail, sessionId: state.sessionId });

    const results = await searchTool.invoke({
      query: state.prompt
    });

    console.log(results);

    return {
      ...state,
      searchResults: results
    };
  } catch (error) {
    console.log("Search Agent Error:", error);
    return {
      ...state,
      searchResults: [],
      response: error?.data?.message || error?.message || "Search failed."
    };
  }
};