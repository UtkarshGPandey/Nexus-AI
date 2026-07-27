const isProduction = () => process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

const resolveServiceUrl = (envVar, fallbackRenderUrl, fallbackLocalUrl) => {
  if (envVar && typeof envVar === "string" && envVar.startsWith("http")) {
    return envVar.replace(/\/$/, "");
  }
  return isProduction() ? fallbackRenderUrl : fallbackLocalUrl;
};

export { resolveServiceUrl, isProduction };
