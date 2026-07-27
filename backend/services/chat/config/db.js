import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const mongoUrl = (process.env.MONGODB_URL || "").replace(/^["']|["']$/g, "").trim();
    await mongoose.connect(mongoUrl);
    console.log("✅ DB Connected");
  } catch (error) {
    console.log("Db Error", error);
  }
};

export default connectDB;