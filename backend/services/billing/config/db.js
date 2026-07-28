import mongoose from "mongoose";
import dotenv from "dotenv";

const connectDB = async () => {
  dotenv.config();
  const rawUrl = process.env.MONGODB_URL;
  const mongoUrl = rawUrl.replace(/^["']|["']$/g, "").trim();

  try {
    await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 4000 });
    console.log("✅ Billing DB Connected");
  } catch (error) {
    console.error("Billing DB Error:", error.message);
    throw error;
  }
};

export default connectDB;