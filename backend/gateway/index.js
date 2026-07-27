import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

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
const port=process.env.PORT || 8000;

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

const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

const resolveServiceUrl = (envVar, fallbackRenderUrl, fallbackLocalUrl) => {
  if (envVar && typeof envVar === "string" && envVar.startsWith("http")) {
    const isDockerHostname = envVar.includes("http://nexus-") || envVar.includes("http://auth-service") || envVar.includes("http://agent-service") || envVar.includes("http://chat-service") || envVar.includes("http://billing-service");
    const isLocalhost = envVar.includes("localhost") || envVar.includes("127.0.0.1");
    if (isProduction && (isDockerHostname || isLocalhost)) {
      return fallbackRenderUrl;
    }
    return envVar.replace(/\/$/, "");
  }
  return isProduction ? fallbackRenderUrl : fallbackLocalUrl;
};

const getAuthServiceUrl = () => resolveServiceUrl(process.env.AUTH_SERVICE, "https://nexus-auth-wxhe.onrender.com", "http://localhost:8001");
const getChatServiceUrl = () => resolveServiceUrl(process.env.CHAT_SERVICE, "https://nexus-chat-xcye.onrender.com", "http://localhost:8002");
const getAgentServiceUrl = () => resolveServiceUrl(process.env.AGENT_SERVICE, "https://nexus-agent-7hh2.onrender.com", "http://localhost:8003");
const getBillingServiceUrl = () => resolveServiceUrl(process.env.BILLING_SERVICE, "https://nexus-billing.onrender.com", "http://localhost:8004");

app.all("/api/auth/logout", async (req, res) => {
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
    res.clearCookie("session", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/"
    });
    res.clearCookie("session", { path: "/" });
    return res.status(200).json({ success: true, message: "Logged out successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.use("/api/auth", proxy(getAuthServiceUrl, {
  proxyReqPathResolver: (req) => {
    console.log("🔀 Gateway proxying auth request to", getAuthServiceUrl(), ":", req.method, req.url);
    return req.url;
  },
  proxyErrorHandler: (err, res, next) => {
    console.error("Auth proxy error:", err.message);
    res.status(502).json({
      success: false,
      message: "Authentication service is starting up or unavailable. Please try again."
    });
  }
}));

app.use("/api/me", protect, getCurrentUser);
app.use("/api/chat", protect, proxyWithUser(getChatServiceUrl));
app.use("/api/agent", protect, proxyWithUser(getAgentServiceUrl));
app.use("/api/billing", protect, proxyWithUser(getBillingServiceUrl));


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
