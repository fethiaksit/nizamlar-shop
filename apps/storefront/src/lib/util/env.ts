export const getBaseURL = () => {
  const configured = process.env.NEXT_PUBLIC_BASE_URL
  if (process.env.NODE_ENV === "production") {
    // Production metadata must never advertise a development origin.
    const productionURL = "https://shop.nizamlarbaski.com"
    if (!configured) return productionURL
    try {
      const url = new URL(configured)
      if (["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(url.hostname)) {
        return productionURL
      }
      if (url.protocol !== "https:" && url.protocol !== "http:") return productionURL
      return url.origin
    } catch {
      return productionURL
    }
  }
  return configured || "http://localhost:8000"
}
