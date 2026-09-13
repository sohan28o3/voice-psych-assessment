require("dotenv").config();

const express = require("express");
const cors = require("cors");

const questionsRoute = require("./routes/questions");
const responsesRoute = require("./routes/responses");
const voiceRoute = require("./routes/voice");
const conversationRoute = require("./routes/conversation");

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => res.send("Backend running"));
app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/questions", questionsRoute);
app.use("/responses", responsesRoute);
app.use("/voice", voiceRoute);
app.use("/conversation", conversationRoute);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
