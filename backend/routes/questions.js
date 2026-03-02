const express = require("express");
const router = express.Router();
const pool = require("../db");

// GET /questions?lang=en|hi
router.get("/", async (req, res) => {
  const lang = (req.query.lang || "en").toLowerCase();
  const textCol = lang === "hi" ? "hindi_text" : "english_text";

  const result = await pool.query(
    `SELECT question_id, q_order, ${textCol} AS text
     FROM questions
     WHERE instrument='PSS-10'
     ORDER BY q_order ASC`
  );

  res.json({ lang, questions: result.rows });
});

module.exports = router;