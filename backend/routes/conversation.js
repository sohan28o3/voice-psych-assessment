const express = require("express");
const axios = require("axios");
const multer = require("multer");
const FormData = require("form-data");
const { handleConversationState, normalizeLanguage } = require("../services/conversationManager");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

function toSarvamLanguageCode(language) {
  const lang = normalizeLanguage(language);
  if (lang === "hi") return "hi-IN";
  if (lang === "te") return "te-IN";
  return "en-IN";
}

async function transcribeAudio(file, language) {
  const sarvamKey = process.env.SARVAM_API_KEY;

  if (!sarvamKey) {
    throw new Error("SARVAM_API_KEY is missing in backend/.env");
  }

  const form = new FormData();
  form.append("file", file.buffer, {
    filename: file.originalname || "answer.webm",
    contentType: file.mimetype || "audio/webm"
  });
  form.append("model", "saaras:v3");
  form.append("mode", "transcribe");
  form.append("language_code", toSarvamLanguageCode(language));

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

  return response.data?.transcript || "";
}

router.post("/process", upload.single("file"), async (req, res) => {
  try {
    const { sessionId, userId, language, action = "answer" } = req.body;

    if (!sessionId || !userId) {
      return res.status(400).json({
        error: "sessionId and userId are required"
      });
    }

    let transcript = "";

    if (req.file) {
      transcript = await transcribeAudio(req.file, language);
    }

    const conversation = await handleConversationState({
      sessionId,
      transcript,
      userId,
      clientLanguage: language,
      action
    });

    return res.json({
      transcript,
      nextText: conversation.text,
      state: conversation.state,
      language: conversation.language,
      questionIndex: conversation.questionIndex,
      answerValue: conversation.answerValue ?? null,
      playQuestionAudio: Boolean(conversation.playQuestionAudio)
    });
  } catch (error) {
    console.error(
      "Conversation error:",
      error.response?.data || error.message
    );

    const status = error.response?.status || 500;
    return res.status(status).json({
      error: "Conversation flow failed",
      details: error.response?.data?.error || error.message
    });
  }
});

module.exports = router;
