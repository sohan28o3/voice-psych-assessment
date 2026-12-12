const express = require("express");
const multer = require("multer");
const { handleConversationState } = require("../services/conversationManager");
const { transcribeAudio } = require("../services/sarvam");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 }
});

router.post("/process", upload.single("file"), async (req, res) => {
  try {
    const { sessionId, userId, language, action = "answer" } = req.body;

    const numericUserId = Number(userId);
    const safeSessionId = String(sessionId || "").trim();
    const allowedActions = new Set(["start", "answer", "confirm", "retry"]);

    if (!safeSessionId || safeSessionId.length > 128) {
      return res.status(400).json({
        error: "sessionId is required and must be at most 128 characters"
      });
    }

    if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
      return res.status(400).json({ error: "userId must be a positive integer" });
    }

    if (!allowedActions.has(action)) {
      return res.status(400).json({ error: "Invalid conversation action" });
    }

    if (action === "answer" && !req.file) {
      return res.status(400).json({ error: "Audio is required for an answer action" });
    }

    let transcript = "";

    if (req.file) {
      ({ transcript } = await transcribeAudio(req.file, language));
    }

    const conversation = await handleConversationState({
      sessionId: safeSessionId,
      transcript,
      userId: numericUserId,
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
      interpretationSource: conversation.interpretationSource || null,
      interpretationConfidence:
        Number.isFinite(conversation.interpretationConfidence)
          ? conversation.interpretationConfidence
          : null,
      playQuestionAudio: Boolean(conversation.playQuestionAudio)
    });
  } catch (error) {
    console.error(
      "Conversation error:",
      error.response?.data || error.message
    );

    const status = error.status || error.response?.status || 500;
    return res.status(status).json({
      error: "Conversation flow failed",
      details:
        process.env.NODE_ENV === "production"
          ? undefined
          : error.response?.data?.error || error.message
    });
  }
});

module.exports = router;
