import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

import express from "express";
import dotenv from "dotenv";
import router from "./routes/chat.routes.js";
import connectDB from "./config/db.js";

dotenv.config();
const app = express();
app.use(express.json());
const port=process.env.PORT || 8002;


app.use("/",router)


app.listen(port, "0.0.0.0", () => {
    connectDB()
  console.log(
    `chat service running on ${port}`
  );
});
