const express = require("express");
const axios = require("axios");
const multer = require("multer");
const FormData = require("form-data");
const { handleConversationState } = require("../services/conversationManager");
const pool = require("../db");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const SARVAM_KEY = process.env.SARVAM_API_KEY;

/**
 * Main IVR entry point
 * Request: { audio file, sessionId, userId }
 */
router.post("/process", upload.single("file"), async (req, res) => {
    try {
        const { sessionId, userId } = req.body;
        console.log(`Processing conversation for Session: ${sessionId}, User: ${userId}`);

        if (!sessionId || !userId) {
            return res.status(400).json({ error: "sessionId and userId are required" });
        }

        let transcript = "";
        let lang = 'en-IN';

        // 1. STT if file exists
        if (req.file) {
            const form = new FormData();
            form.append("file", req.file.buffer, {
                filename: "audio.webm",
                contentType: "audio/webm"
            });
            form.append("model", "saaras:v3");

            const sttResp = await axios.post("https://api.sarvam.ai/speech-to-text", form, {
                headers: { "api-subscription-key": SARVAM_KEY, ...form.getHeaders() }
            });
            transcript = sttResp.data?.transcript || "";
            lang = sttResp.data?.language_code || 'en-IN';
        }

        // 2. Handle State Machine
        const conversation = await handleConversationState(sessionId, transcript, userId);

        // 3. TTS for next response
        const ttsLang = conversation.state === 'LANGUAGE_SELECTION' ? 'en-IN' : 
                        (conversation.language === 'hi' ? 'hi-IN' : (conversation.language === 'ta' ? 'ta-IN' : 'en-IN'));

        const ttsResp = await axios.post(
            "https://api.sarvam.ai/text-to-speech",
            {
                text: conversation.text,
                target_language_code: ttsLang,
                model: "bulbul:v3"
            },
            { headers: { "api-subscription-key": SARVAM_KEY } }
        );

        const audioBase64 = ttsResp.data?.audios?.[0];

        res.json({
            transcript,
            nextText: conversation.text,
            audioBase64,
            state: conversation.state,
            language: conversation.language
        });

    } catch (err) {
        console.error("Conversation error:", err.response?.data || err.message);
        res.status(500).json({ error: "Flow failed", details: err.message });
    }
});

module.exports = router;
