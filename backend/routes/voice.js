const express = require("express");
const axios = require("axios");
const multer = require("multer");
const FormData = require("form-data");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

function normalizeLanguage(value) {
  const language = String(value || "").toLowerCase().trim();
  if (language.startsWith("hi")) return "hi";
  if (language.startsWith("te")) return "te";
  return "en";
}

function toSarvamLanguageCode(language) {
  const lang = normalizeLanguage(language);
  if (lang === "hi") return "hi-IN";
  if (lang === "te") return "te-IN";
  return "en-IN";
}

// This route keeps Speech-to-Text available for other clients.
// Text-to-Speech is intentionally not used because question audio
// is served from prerecorded files in frontend/public/audio/questions.
router.post("/stt", upload.single("file"), async (req, res) => {
  try {
    const sarvamKey = process.env.SARVAM_API_KEY;

    if (!sarvamKey) {
      return res.status(500).json({
        error: "SARVAM_API_KEY is missing in backend/.env"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        error: 'Audio file is required using field name "file"'
      });
    }

    const form = new FormData();
    form.append("file", req.file.buffer, {
      filename: req.file.originalname || "answer.webm",
      contentType: req.file.mimetype || "audio/webm"
    });
    form.append("model", "saaras:v3");
    form.append("mode", "transcribe");
    form.append("language_code", toSarvamLanguageCode(req.body?.language));

    const response = await axios.post(
      "https://api.sarvam.ai/speech-to-text",
      form,
      {
        headers: {
          "api-subscription-key": sarvamKey,
          ...form.getHeaders()
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: 60000
      }
    );

    return res.json({
      transcript: response.data?.transcript || "",
      languageCode: response.data?.language_code || ""
    });
  } catch (error) {
    console.error("Sarvam STT error:", error.response?.data || error.message);

    const status = error.response?.status || 500;
    return res.status(status).json({
      error: "STT failed",
      details: error.response?.data?.error || error.message
    });
  }
});

module.exports = router;
