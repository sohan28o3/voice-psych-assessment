const express = require("express");
const pool = require("../db");

const router = express.Router();

function normalizeLanguage(value) {
  const language = String(value || "").toLowerCase().trim();
  if (language.startsWith("hi")) return "hi";
  if (language.startsWith("te")) return "te";
  return "en";
}

function getTextColumn(language) {
  if (language === "hi") return "hindi_text";
  if (language === "te") return "telugu_text";
  return "english_text";
}

router.get("/", async (req, res) => {
  try {
    const language = normalizeLanguage(req.query.lang);
    const textColumn = getTextColumn(language);

    const result = await pool.query(
      `SELECT question_id, q_order, ${textColumn} AS text
       FROM questions
       WHERE instrument = 'PSS-10'
       ORDER BY q_order ASC`
    );

    return res.json({
      language,
      questions: result.rows.map((question) => ({
        ...question,
        audioUrl: `/audio/questions/${language}/q${String(
          question.q_order
        ).padStart(2, "0")}.wav`
      }))
    });
  } catch (error) {
    console.error("Failed to fetch questions:", error);
    return res.status(500).json({ error: "Failed to fetch questions" });
  }
});

module.exports = router;
