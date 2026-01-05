export function getGeo(req) {
  return {
    ip: req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress || null,
    country: req.headers["x-vercel-ip-country"] || null,
    region: req.headers["x-vercel-ip-region"] || null,
    city: req.headers["x-vercel-ip-city"] || null,
    latitude: req.headers["x-vercel-ip-latitude"] || null,
    longitude: req.headers["x-vercel-ip-longitude"] || null,
  };
}
