import axios from "axios";

export const deductCredits = async (

    userId,

    agent

) => {

    try {

    const rawAuthUrl = process.env.AUTH_SERVICE;
    const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
    let authUrl = isProd ? "https://nexus-auth-wxhe.onrender.com" : "http://localhost:8001";
    if (rawAuthUrl && rawAuthUrl.startsWith("http") && !rawAuthUrl.includes("nexus-auth:") && !rawAuthUrl.includes("auth-service:")) {
      if (!isProd || (!rawAuthUrl.includes("localhost") && !rawAuthUrl.includes("127.0.0.1"))) {
        authUrl = rawAuthUrl.replace(/\/$/, "");
      }
    }

    if (!userId || userId === "guest_user") return;

    await axios.patch(
      `${authUrl}/internal/deduct-credits`,
      {
        userId,
        agent
      },
      {
        timeout: 4000,
        headers: {
          "x-internal-key": process.env.INTERNAL_API_KEY
        }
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