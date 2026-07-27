import redis from "../../shared/redis/redis.js";

export const protect = async (req, res, next) => {
  try {
    let sessionId = req?.cookies?.session;

    if (!sessionId && req.headers.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && parts[0] === "Bearer") {
        sessionId = parts[1];
      }
    }

    if (!sessionId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const session = await redis.get(`session:${sessionId}`);
    if (!session) {
      return res.status(401).json({ message: "Session Expired" });
    }

    req.user = JSON.parse(session);
    req.sessionId = sessionId;
    next();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};