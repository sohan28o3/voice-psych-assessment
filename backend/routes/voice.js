const express = require("express");
const multer = require("multer");
const { transcribeAudio } = require("../services/sarvam");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

// This route keeps Speech-to-Text available for other clients.
// Text-to-Speech is intentionally not used because question audio
// is served from prerecorded files in frontend/public/audio/questions.
router.post("/stt", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'Audio file is required using field name "file"'
      });
    }

    return res.json(await transcribeAudio(req.file, req.body?.language));
  } catch (error) {
    console.error("Sarvam STT error:", error.response?.data || error.message);

    const status = error.status || error.response?.status || 500;
    return res.status(status).json({
      error: "STT failed",
      details:
        process.env.NODE_ENV === "production"
          ? undefined
          : error.response?.data?.error || error.message
    });
  }
});

module.exports = router;
