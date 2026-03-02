const express = require("express");
const axios = require("axios");
const multer = require("multer");
const FormData = require("form-data");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const SARVAM_KEY = process.env.SARVAM_API_KEY;

if (!SARVAM_KEY) {
  console.warn("⚠️ SARVAM_API_KEY is missing in backend/.env");
}

router.post("/tts", async (req, res) => {
  try {
    if (!SARVAM_KEY) {
      return res.status(500).json({ error: "SARVAM_API_KEY is missing in backend/.env" });
    }

    const { text, lang } = req.body || {};
    if (!text) return res.status(400).json({ error: "text is required" });

    const target_language_code = lang === "hi" ? "hi-IN" : "en-IN";

    const resp = await axios.post(
      "https://api.sarvam.ai/text-to-speech",
      {
        text,
        target_language_code,
        model: "bulbul:v3"
        // speaker omitted (default)
      },
      {
        headers: {
          "api-subscription-key": SARVAM_KEY,
          "Content-Type": "application/json"
        },
        timeout: 60000
      }
    );

    const audioBase64 = resp.data?.audios?.[0];
    if (!audioBase64) return res.status(500).json({ error: "No audio returned from Sarvam" });

    res.json({ audioBase64, mime: "audio/wav" });
  } catch (err) {
    console.log("Sarvam TTS status:", err.response?.status);
    console.log("Sarvam TTS data:", err.response?.data);

    const status = err.response?.status || 500;
    res.status(status).json({
      error: "TTS failed",
      details: err.response?.data?.error || err.response?.data || err.message
    });
  }
});

router.post("/stt", upload.single("file"), async (req, res) => {
  try {
    if (!SARVAM_KEY) {
      return res.status(500).json({ error: "SARVAM_API_KEY is missing in backend/.env" });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required (field name must be "file")' });
    }

    const form = new FormData();
    form.append("file", req.file.buffer, {
      filename: req.file.originalname || "audio.webm",
      contentType: req.file.mimetype || "audio/webm"
    });

    form.append("model", "saaras:v3");
    form.append("mode", "transcribe");

    const resp = await axios.post("https://api.sarvam.ai/speech-to-text", form, {
      headers: {
        "api-subscription-key": SARVAM_KEY,
        ...form.getHeaders()
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      timeout: 60000
    });

    res.json({
      transcript: resp.data?.transcript || "",
      language_code: resp.data?.language_code || ""
    });
  } catch (err) {
    console.log("Sarvam STT status:", err.response?.status);
    console.log("Sarvam STT data:", err.response?.data);

    const status = err.response?.status || 500;
    res.status(status).json({
      error: "STT failed",
      details: err.response?.data?.error || err.response?.data || err.message
    });
  }
});

module.exports = router;