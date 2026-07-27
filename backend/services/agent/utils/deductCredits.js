import axios from "axios";
import { resolveServiceUrl } from "../../../shared/resolveServiceUrl.js";

export const deductCredits = async (

    userId,

    agent,

    options = {}

) => {

    try {

    const authUrl = resolveServiceUrl(process.env.AUTH_SERVICE, "https://nexus-auth-wxhe.onrender.com", "http://localhost:8001");

    if (!userId || userId === "guest_user") return;

    const headers = {
      "x-internal-key": process.env.INTERNAL_API_KEY
    };

    if (options.email) {
      headers["x-user-email"] = options.email;
    }

    await axios.patch(
      `${authUrl}/internal/deduct-credits`,
      {
        userId,
        agent
      },
      {
        timeout: 4000,
        headers
      }
    );

    }

    catch (error) {

        const response =
            error.response?.data;

        const err =
            new Error(

                response?.message ||

                "Failed to deduct credits."

            );

        err.status =
            error.response?.status || 500;

        err.data = {

            success: false,

            title:

                response?.title ||

                "Insufficient Credits",

            message:

                response?.message ||

                "You don't have enough credits. Please upgrade your plan."

        };

        throw err;

    }

};