import proxy from "express-http-proxy";

export const proxyWithUser = (serviceUrlGetter) => {
  return proxy(
    (req) => {
      const url = typeof serviceUrlGetter === "function" ? serviceUrlGetter(req) : serviceUrlGetter;
      return url;
    },
    {
      proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
        if (srcReq.headers.authorization) {
          proxyReqOpts.headers["authorization"] = srcReq.headers.authorization;
        }
        if (srcReq.user) {
          const uId = srcReq.user.userId || srcReq.user._id || srcReq.user.id || "";
          if (uId) {
            proxyReqOpts.headers["x-user-id"] = uId.toString();
          }
          proxyReqOpts.headers["x-user-email"] = srcReq.user.email || "";
          proxyReqOpts.headers["x-user-avatar"] = srcReq.user.avatar || "";
        }
        if (srcReq.sessionId) {
          proxyReqOpts.headers["x-session-id"] = srcReq.sessionId;
        }
        return proxyReqOpts;
      },
      proxyErrorHandler: (err, res, next) => {
        console.error("Proxy error:", err.message);
        res.status(502).json({
          success: false,
          message: "Service is temporarily warming up or unavailable. Please try again."
        });
      }
    }
  );
};