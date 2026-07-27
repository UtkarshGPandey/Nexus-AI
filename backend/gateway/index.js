import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import redis from "../shared/redis/redis.js";
import dotenv from "dotenv";
import proxy from "express-http-proxy";
import { proxyWithUser } from "./utils/proxyWithHeaders.js";
import { protect } from "./middlewares/auth.middleware.js";
import { getCurrentUser } from "./controllers/user.controller.js";
import cookieParser from "cookie-parser";
import { swaggerSpec } from "./config/swagger.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const docsHTML = fs.readFileSync(path.join(__dirname, "config", "docs.html"), "utf-8");
const tryHTML = fs.readFileSync(path.join(__dirname, "config", "try.html"), "utf-8");

const app = express();
app.set("trust proxy", 1);
const port=process.env.PORT || 5000
const allowedOrigins = process.env.FRONTEND_URL 
  ? process.env.FRONTEND_URL.split(",").map(url => url.trim())
  : ["http://localhost:5173", "http://localhost"];

app.use(cors({
    origin: function (origin, callback) {
      if (!origin || origin.includes("onrender.com") || origin.includes("localhost") || origin.includes("127.0.0.1")) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    credentials: true
}));
app.use(
  "/uploads",
  express.static("uploads")
);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginOpenerPolicy: false
}));
app.use(morgan("dev"));
app.use(cookieParser());
app.use(express.json());

app.get("/api/docs/json", (req, res) => {
  res.json(swaggerSpec);
});

app.get("/api/docs", (req, res) => {
  res.type("html").send(docsHTML);
});

app.get("/api/docs/try", (req, res) => {
  res.type("html").send(tryHTML);
});

const getAuthServiceUrl = () => {
  const envUrl = process.env.AUTH_SERVICE || "";
  if (!envUrl) {
    return process.env.NODE_ENV === "production" ? "https://nexus-auth-wxhe.onrender.com" : "http://localhost:8001";
  }
  if (envUrl.includes("nexus-auth:") || envUrl.includes("localhost:8001")) {
    return process.env.NODE_ENV === "production" ? "https://nexus-auth-wxhe.onrender.com" : "http://localhost:8001";
  }
  return envUrl;
};

app.use("/api/auth", proxy(getAuthServiceUrl, {
  proxyReqPathResolver: (req) => {
    console.log("🔀 Gateway proxying auth request to", getAuthServiceUrl(), ":", req.method, req.url);
    return req.url;
  }
}));
const getChatServiceUrl = () => {
  const envUrl = process.env.CHAT_SERVICE || "";
  if (!envUrl) {
    return process.env.NODE_ENV === "production" ? "https://nexus-chat-xcye.onrender.com" : "http://localhost:8002";
  }
  if (envUrl.includes("nexus-chat:") || envUrl.includes("localhost:8002")) {
    return process.env.NODE_ENV === "production" ? "https://nexus-chat-xcye.onrender.com" : "http://localhost:8002";
  }
  return envUrl;
};

const getAgentServiceUrl = () => {
  const envUrl = process.env.AGENT_SERVICE || "";
  if (!envUrl) {
    return process.env.NODE_ENV === "production" ? "https://nexus-agent-7hh2.onrender.com" : "http://localhost:8003";
  }
  if (envUrl.includes("nexus-agent:") || envUrl.includes("localhost:8003")) {
    return process.env.NODE_ENV === "production" ? "https://nexus-agent-7hh2.onrender.com" : "http://localhost:8003";
  }
  return envUrl;
};

app.use("/api/me", protect, getCurrentUser);
app.use("/api/chat", protect, proxyWithUser(getChatServiceUrl));
app.use("/api/agent", protect, proxyWithUser(getAgentServiceUrl));
app.use("/api/billing", protect, proxyWithUser(process.env.BILLING_SERVICE));


app.get("/", (req, res) => {
  res.status(200).json({
    service: "gateway",
    status: "ok"
  });
});


app.listen(port, () => {
  console.log(
    `Gateway running on ${port}`
  );
});
