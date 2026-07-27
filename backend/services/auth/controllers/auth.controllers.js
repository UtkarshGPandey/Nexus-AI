import crypto from "crypto";
import mongoose from "mongoose";

import { getAuth }
  from "firebase-admin/auth";
import User from "../models/user.model.js";
import redis from "../../../shared/redis/redis.js";
import { app } from "../config/firebase.js";
import connectDB from "../config/db.js";

const ensureStorageReady = async () => {
  if (mongoose.connection.readyState === 1) return;

  if (mongoose.connection.readyState === 2) {
    await new Promise((resolve, reject) => {
      mongoose.connection.once("open", resolve);
      mongoose.connection.once("error", reject);
    });
    return;
  }

  await connectDB();
};

export const login = async (req, res) => {
  try {
    const { token } = req.body;
    console.log("🔑 Login request received with token length:", token?.length);

    if (!token) {
      return res.status(400).json({ message: "No token provided" });
    }

    await ensureStorageReady();

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Authentication service is temporarily unavailable. Please try again in a moment.",
      });
    }

    const decoded = await getAuth(app).verifyIdToken(token);
    console.log("✅ Token verified for user:", decoded.email);

    let user = await User.findOne({
      firebaseUid: decoded.uid,
    });

    if (!user) {
      user = await User.create({
        firebaseUid: decoded.uid,
        email: decoded.email,
        name: decoded.name || decoded.email?.split("@")[0],
        avatar: decoded.picture || "",
        provider: decoded.firebase?.sign_in_provider || "google.com",
      });
      console.log("👤 New user created in DB:", user.email);
    }

    const sessionId = crypto.randomUUID();

    try {
      await redis.set(
        `user-session:${user._id}`,
        sessionId,
        "EX",
        60 * 60 * 24 * 7
      );

      await redis.set(
        `session:${sessionId}`,
        JSON.stringify({
          userId: user._id,
          email: user.email,
          avatar: user.avatar,
          name: user.name,
          plan: user.plan,
          credits: user.credits,
          totalCredits: user.totalCredits
        }),
        "EX",
        60 * 60 * 24 * 7
      );
    } catch (redisError) {
      console.error("⚠️ Redis session write failed:", redisError.message);
      return res.status(503).json({
        success: false,
        message: "Authentication service is temporarily unavailable. Please try again in a moment.",
      });
    }

    const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER) || (process.env.FRONTEND_URL && process.env.FRONTEND_URL.includes("https"));

    res.cookie(
      "session",
      sessionId,
      {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7,
      }
    );

    console.log("🎉 Session cookie created for:", user.email);

    return res.json({
      success: true,
      token: sessionId,
      user,
    });

  } catch (error) {
    console.error("❌ Login error in auth controller:", error);
    const statusCode = error?.code === "auth/argument-error" || error?.code === "auth/id-token-expired" || error?.code === "auth/invalid-id-token"
      ? 401
      : 500;

    return res.status(statusCode).json({
      message: error.message || "Login failed. Please try again.",
    });
  }
};

export const logout = async (req, res) => {
  try {
    let sessionId = req.cookies?.session;
    if (!sessionId && req.headers.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && parts[0] === "Bearer") {
        sessionId = parts[1];
      }
    }
    if (sessionId) {
      await redis.del(`session:${sessionId}`);
    }

      const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER) || (process.env.FRONTEND_URL && process.env.FRONTEND_URL.includes("https"));

      res.clearCookie(
        "session",
        {
          httpOnly: true,
          secure: isProduction,
          sameSite: isProduction ? "none" : "lax"
        }
      );

      return res.status(200).json({

        success: true,

        message: "Logged out successfully"

      });

    } catch (error) {

      return res.status(500).json({

        success: false,

        message: error.message

      });

    }

  };



export const updatePlan = async (req, res) => {

  try {

    const {

      userId,

      plan,

      credits

    } = req.body;

    let user = null;
    if (userId && userId !== "undefined") {
      if (mongoose.isValidObjectId(userId)) {
        user = await User.findById(userId);
      }
      if (!user) {
        user = await User.findOne({
          $or: [{ email: userId }, { firebaseUid: userId }]
        });
      }
    }

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "User not found, skipping plan update"
      });
    }



    user.plan = plan;

    user.credits += credits;

    user.totalCredits += credits;

    user.planExpiresAt = new Date(

      Date.now() +

      30 * 24 * 60 * 60 * 1000

    );

    await user.save();


    const sessionId = await redis.get(
      `user-session:${user._id}`
    );

    if (sessionId) {

      await redis.set(

        `session:${sessionId}`,

        JSON.stringify({

          userId: user._id,

          email: user.email,

          avatar: user.avatar,

          name: user.name,

          plan: user.plan,

          credits: user.credits,

          totalCredits: user.totalCredits

        }),

        "EX",

        60 * 60 * 24 * 7

      );

    }

    return res.json({

      success: true

    });

  }

  catch (error) {

    console.log(error);

    return res.status(500).json({

      success: false,

      message: error.message

    });

  }

};





export const deductCredits = async (req, res) => {

    try {

        const {

            userId,

            agent

        } = req.body;

        const COST = {

             chat:1,

  search:5,

  coding:10,

  pdf:10,

  ppt:10,

  image:10,

  pdf_rag:5

        };

        let user = null;
        if (userId && userId !== "undefined" && userId !== "guest_user") {
          if (mongoose.isValidObjectId(userId)) {
            user = await User.findById(userId);
          }
          if (!user) {
            user = await User.findOne({
              $or: [{ email: userId }, { firebaseUid: userId }]
            });
          }
        }

        if (!user) {
          console.warn("User not found for ID:", userId, " - proceeding without credit deduction");
          return res.status(200).json({
            success: true,
            message: "Proceeding without credit deduction"
          });
        }

        const requiredCredits =
        COST[agent] || 1;

        if(user.credits < requiredCredits){

            return res.status(400).json({

                success:false,

                message:"Not enough credits."

            });

        }

        user.credits -= requiredCredits;

        await user.save();

        const sessionId =
        await redis.get(
            `user-session:${user._id}`
        );

        if(sessionId){

            await redis.set(

                `session:${sessionId}`,

                JSON.stringify({

                    userId:user._id,

                    email:user.email,

                    avatar:user.avatar,

                    name:user.name,

                    plan:user.plan,

                    credits:user.credits,

                    totalCredits:user.totalCredits

                }),

                "EX",

                60*60*24*7

            );

        }

        return res.json({

            success:true,

            credits:user.credits

        });

    }

    catch(error){

        console.log(error);
          console.log(error)
        return res.status(500).json({

            success:false,

            message:error.message

        });

    }

};