import axios from "axios";

export const deductCredits = async (

    userId,

    agent

) => {

    try {

    const authUrl = (process.env.AUTH_SERVICE && !process.env.AUTH_SERVICE.includes("localhost"))
      ? process.env.AUTH_SERVICE
      : (process.env.NODE_ENV === "production" ? "https://nexus-auth-wxhe.onrender.com" : "http://localhost:8001");

    await axios.patch(
      `${authUrl}/internal/deduct-credits`,
      {
        userId,
        agent
      },
      {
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