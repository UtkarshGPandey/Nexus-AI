const isProduction = () => process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

const isRenderInternalHostname = (url) => {
  return url.includes("nexus-") ||
    url.includes("auth-service") ||
    url.includes("chat-service") ||
    url.includes("agent-service") ||
    url.includes("billing-service") ||
    url.includes("gateway");
};

const resolveServiceUrl = (envVar, fallbackRenderUrl, fallbackLocalUrl) => {
  if (envVar && typeof envVar === "string" && envVar.startsWith("http")) {
    if (isProduction() && isRenderInternalHostname(envVar)) {
      return fallbackRenderUrl;
    }
    if (envVar.includes("localhost") || envVar.includes("127.0.0.1")) {
      return fallbackLocalUrl || fallbackRenderUrl;
    }
    return envVar.replace(/\/$/, "");
  }
  return isProduction() ? fallbackRenderUrl : fallbackLocalUrl;
};

export { resolveServiceUrl, isProduction };
