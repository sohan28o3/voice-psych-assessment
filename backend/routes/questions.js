const express = require("express");
const pool = require("../db");
const { getQuestionTextColumn, normalizeLanguage } = require("../utils/language");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const language = normalizeLanguage(req.query.lang);
    const textColumn = getQuestionTextColumn(language);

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
