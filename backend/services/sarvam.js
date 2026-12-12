const axios = require("axios");
const FormData = require("form-data");
const { toSarvamLanguageCode } = require("../utils/language");

async function transcribeAudio(file, language) {
  const sarvamKey = String(process.env.SARVAM_API_KEY || "").trim();

  if (!sarvamKey) {
    const error = new Error("SARVAM_API_KEY is missing in backend/.env");
    error.status = 503;
    throw error;
  }

  if (!file?.buffer) {
    const error = new Error("Audio file is required");
    error.status = 400;
    throw error;
  }

  if (!String(file.mimetype || "").startsWith("audio/")) {
    const error = new Error("Uploaded file must be audio");
    error.status = 415;
    throw error;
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

  return {
    transcript: response.data?.transcript || "",
    languageCode: response.data?.language_code || ""
  };
}

module.exports = { transcribeAudio };
