import dns from "dns";
dns.setDefaultResultOrder("ipv4first");

import Redis from "ioredis";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const rawRedisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
// If REDIS_URL points to docker container name 'redis' but we are not inside docker, fallback to 127.0.0.1
const redisUrl = rawRedisUrl.includes("redis://redis:") && !process.env.DOCKER_CONTAINER
  ? rawRedisUrl.replace("redis://redis:", "redis://127.0.0.1:")
  : rawRedisUrl;

let isConnected = false;
const memoryStore = new Map();

const ATLAS_FALLBACK = "mongodb+srv://guptavedant847_db_user:NVSaHKVKQioEjd9Z@cluster0.mqwlaxt.mongodb.net/nexusai";

// Mongo Session schema for resilient multi-process session persistence when Redis is unavailable
const sessionSchema = new mongoose.Schema(
  {
    _id: String,
    value: String,
    expiresAt: { type: Date, expires: 0 }
  },
  { timestamps: true }
);

let SessionModel;
try {
  SessionModel = mongoose.model("Session");
} catch {
  SessionModel = mongoose.model("Session", sessionSchema);
}

const ensureMongoConnected = async () => {
  if (mongoose.connection.readyState === 1) return true;
  if (mongoose.connection.readyState === 2) {
    try {
      await new Promise((resolve, reject) => {
        mongoose.connection.once("open", resolve);
        mongoose.connection.once("error", reject);
      });
      return true;
    } catch {
      return false;
    }
  }
  const mongoUrl = (process.env.MONGODB_URL || ATLAS_FALLBACK).replace(/^["']|["']$/g, "").trim();
  try {
    await mongoose.connect(mongoUrl, { serverSelectionTimeoutMS: 4000 });
    return true;
  } catch {
    try {
      await mongoose.connect(ATLAS_FALLBACK, { serverSelectionTimeoutMS: 4000 });
      return true;
    } catch {
      return false;
    }
  }
};

const client = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  lazyConnect: true,
  retryStrategy(times) {
    if (times > 3) return null; // Stop retrying after 3 attempts, use fallback
    return Math.min(times * 100, 1000);
  },
});

client.connect().then(() => {
  isConnected = true;
  console.log("✅ Redis Connected");
}).catch((err) => {
  console.warn("⚠️ Redis not available, using MongoDB/in-memory store fallback for sessions:", err.message);
});

client.on("connect", () => {
  isConnected = true;
});

client.on("error", () => {
  isConnected = false;
});

// Resilient wrapper with shared MongoDB session fallback across microservices
const redisWrapper = {
  async get(key) {
    if (isConnected) {
      try {
        const val = await client.get(key);
        if (val !== null) return val;
      } catch {
        // fallback
      }
    }
    if (memoryStore.has(key)) {
      return memoryStore.get(key);
    }
    try {
      const dbReady = await ensureMongoConnected();
      if (dbReady) {
        const doc = await SessionModel.findById(key);
        if (doc && (!doc.expiresAt || doc.expiresAt > new Date())) {
          memoryStore.set(key, doc.value);
          return doc.value;
        }
      }
    } catch {
      // ignore
    }
    return null;
  },

  async set(key, value, ...args) {
    const valStr = String(value);
    memoryStore.set(key, valStr);
    
    if (isConnected) {
      try {
        await client.set(key, value, ...args);
      } catch {
        // ignore
      }
    }

    try {
      let ttlSeconds = 60 * 60 * 24 * 7; // default 7 days
      if (args && args.length >= 2) {
        const exIdx = args.findIndex(arg => typeof arg === "string" && arg.toUpperCase() === "EX");
        if (exIdx !== -1 && args[exIdx + 1]) {
          ttlSeconds = parseInt(args[exIdx + 1], 10) || ttlSeconds;
        }
      }
      const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
      const dbReady = await ensureMongoConnected();
      if (dbReady) {
        await SessionModel.findByIdAndUpdate(
          key,
          { value: valStr, expiresAt },
          { upsert: true, new: true }
        );
      }
    } catch {
      // ignore Mongo write errors
    }
    return "OK";
  },

  async del(key) {
    memoryStore.delete(key);
    if (isConnected) {
      try {
        await client.del(key);
      } catch {
        // ignore
      }
    }
    try {
      const dbReady = await ensureMongoConnected();
      if (dbReady) {
        await SessionModel.deleteOne({ _id: key });
      }
    } catch {
      // ignore
    }
    return 1;
  },

  async exists(key) {
    if (memoryStore.has(key)) return 1;
    if (isConnected) {
      try {
        const ex = await client.exists(key);
        if (ex) return ex;
      } catch {
        // fallback
      }
    }
    try {
      const dbReady = await ensureMongoConnected();
      if (dbReady) {
        const doc = await SessionModel.findById(key);
        if (doc && (!doc.expiresAt || doc.expiresAt > new Date())) {
          return 1;
        }
      }
    } catch {
      // ignore
    }
    return 0;
  },

  async incr(key) {
    if (isConnected) {
      try {
        return await client.incr(key);
      } catch {
        // fallback
      }
    }
    const current = parseInt(memoryStore.get(key) || "0", 10);
    const nextVal = current + 1;
    memoryStore.set(key, String(nextVal));
    return nextVal;
  },

  async expire(key, seconds) {
    if (isConnected) {
      try {
        return await client.expire(key, seconds);
      } catch {
        // fallback
      }
    }
    memoryStore.set(`${key}:ttl`, Date.now() + seconds * 1000);
    return 1;
  },

  async ttl(key) {
    if (isConnected) {
      try {
        return await client.ttl(key);
      } catch {
        // fallback
      }
    }
    const expireTime = memoryStore.get(`${key}:ttl`);
    if (!expireTime) return 60;
    const remaining = Math.ceil((expireTime - Date.now()) / 1000);
    return remaining > 0 ? remaining : 0;
  }
};

export default redisWrapper;