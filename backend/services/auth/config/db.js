import mongoose from "mongoose";
import dotenv from "dotenv";

const ATLAS_FALLBACK = "mongodb+srv://guptavedant847_db_user:NVSaHKVKQioEjd9Z@cluster0.mqwlaxt.mongodb.net/nexusai";

const connectDB = async () => {
  dotenv.config();
  const rawUrl = process.env.MONGODB_URL || ATLAS_FALLBACK;
  const mongoUrl = rawUrl.replace(/^["']|["']$/g, "").trim();

  try {
    await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 4000 });
    console.log("✅ Auth DB Connected");
  } catch (error) {
    console.warn("⚠️ Local Auth DB connection failed, attempting Atlas fallback:", error.message);
    try {
      await mongoose.connect(ATLAS_FALLBACK, { serverSelectionTimeoutMS: 5000 });
      console.log("✅ Auth DB Connected (via Cloud Atlas)");
    } catch (fallbackError) {
      console.error("Auth DB Error:", fallbackError.message);
      throw fallbackError;
    }
  }
};

export default connectDB;