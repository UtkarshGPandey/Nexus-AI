import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import connectDB from "./config/db.js";
import dotenv from "dotenv";
import router from "./routes/auth.routes.js";
dotenv.config();
const app = express();
app.use(express.json());
const port = process.env.PORT || 8001;

app.get("/", (req, res) => {
  res.status(200).json({
    service: "auth",
    status: "ok"
  });
});

app.use("/", router);

const startServer = async () => {
  try {
    await connectDB();
  } catch (error) {
    console.warn("⚠️ Auth service started without a database connection:", error.message);
  }

  app.listen(port, () => {
    console.log(`auth service running on ${port}`);
  });
};

startServer();
