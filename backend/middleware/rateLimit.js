function createRateLimiter({ windowMs, max }) {
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new TypeError("windowMs must be a positive number");
  }
  if (!Number.isInteger(max) || max <= 0) {
    throw new TypeError("max must be a positive integer");
  }

  const clients = new Map();
  let requestsSinceCleanup = 0;

  return (req, res, next) => {
    const now = Date.now();
    requestsSinceCleanup += 1;

    // Avoid retaining one entry forever for every address that ever connects.
    if (requestsSinceCleanup >= 100) {
      requestsSinceCleanup = 0;
      for (const [client, entry] of clients) {
        if (now >= entry.resetAt) clients.delete(client);
      }
    }

    const key = req.ip || req.socket.remoteAddress || "unknown";
    const current = clients.get(key);

    if (!current || now >= current.resetAt) {
      clients.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    current.count += 1;
    if (current.count > max) {
      res.set("Retry-After", String(Math.ceil((current.resetAt - now) / 1000)));
      return res.status(429).json({ error: "Too many voice requests; please try again shortly" });
    }

    return next();
  };
}

module.exports = { createRateLimiter };
