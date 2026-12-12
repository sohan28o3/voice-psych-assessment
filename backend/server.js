require("dotenv").config();

const express = require("express");
const cors = require("cors");

const questionsRoute = require("./routes/questions");
const responsesRoute = require("./routes/responses");
const voiceRoute = require("./routes/voice");
const conversationRoute = require("./routes/conversation");
const { router: dashboardRoute } = require("./routes/dashboard");
const { createRateLimiter } = require("./middleware/rateLimit");

const PORT = Number(process.env.PORT) || 4000;

const configuredOrigins = String(process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set({
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer"
    });
    next();
  });
  app.use(cors({
    origin(origin, callback) {
      if (!origin || configuredOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Origin is not allowed by CORS"));
    }
  }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (req, res) => res.send("Backend running"));
  app.get("/health", (req, res) => res.json({ ok: true }));

  app.use("/questions", questionsRoute);
  app.use("/responses", responsesRoute);
  app.use(
    ["/voice", "/conversation"],
    createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 })
  );
  app.use("/voice", voiceRoute);
  app.use("/conversation", conversationRoute);
  app.use("/dashboard", dashboardRoute);

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.message === "Origin is not allowed by CORS") {
      return res.status(403).json({ error: error.message });
    }
    console.error("Unhandled request error:", error);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

module.exports = { app, createApp };
