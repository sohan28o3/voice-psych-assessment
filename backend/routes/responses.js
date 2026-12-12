const express = require("express");
const router = express.Router();
const pool = require("../db");
const { normalizeLanguage } = require("../utils/language");
const { isLikertAnswer, scorePss10 } = require("../services/scoring");

/**
 * Helpers
 */
function toInt(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * POST /responses/start
 * body: { language: "en" | "hi" | "te" }
 * returns: { userId }
 */
router.post("/start", async (req, res) => {
  try {
    const language = normalizeLanguage(req.body?.language);

    const result = await pool.query(
      "INSERT INTO users(language) VALUES($1) RETURNING user_id",
      [language]
    );

    res.json({ userId: result.rows[0].user_id, language });
  } catch (e) {
    console.error("Start session failed:", e);
    res.status(500).json({ error: "Failed to start session" });
  }
});

/**
 * POST /responses
 * body: { userId, questionId, answerInt, answerRaw }
 * returns: { ok: true }
 */
router.post("/", async (req, res) => {
  try {
    const userId = toInt(req.body?.userId);
    const questionId = toInt(req.body?.questionId);
    const answerInt = toInt(req.body?.answerInt);
    const answerRaw = (req.body?.answerRaw ?? "").toString();

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "userId must be a positive integer" });
    }
    if (!Number.isInteger(questionId) || questionId <= 0) {
      return res.status(400).json({ error: "questionId must be a positive integer" });
    }
    if (!isLikertAnswer(answerInt)) {
      return res.status(400).json({
        error: "answerInt must be an integer between 0 and 4",
        received: req.body?.answerInt
      });
    }

    await pool.query(
      `
      INSERT INTO responses(user_id, question_id, answer_int, answer_raw)
      VALUES($1,$2,$3,$4)
      ON CONFLICT (user_id, question_id)
      DO UPDATE SET answer_int = EXCLUDED.answer_int,
                    answer_raw = EXCLUDED.answer_raw
      `,
      [userId, questionId, answerInt, answerRaw]
    );

    res.json({ ok: true });
  } catch (e) {
    console.error("Save response failed:", e);
    res.status(500).json({ error: "Failed to save response" });
  }
});

/**
 * GET /responses/score?userId=...
 * returns: { instrument: "PSS-10", total, breakdown }
 *
 * PSS-10 scoring:
 * - Reverse scored items: Q4, Q5, Q7, Q8  (based on q_order)
 * - reverse: 4 - answer
 * - total range: 0..40
 */
router.get("/score", async (req, res) => {
  try {
    const userId = toInt(req.query?.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "userId is required and must be a positive integer" });
    }

    const r = await pool.query(
      `
      SELECT q.q_order, r.answer_int
      FROM responses r
      JOIN questions q ON q.question_id = r.question_id
      WHERE r.user_id = $1 AND q.instrument = 'PSS-10'
      ORDER BY q.q_order ASC
      `,
      [userId]
    );

    let score;
    try {
      score = scorePss10(r.rows);
    } catch (error) {
      if (error.code === "INCOMPLETE_PSS_10") {
        return res.status(400).json({
          error: "Not enough valid answers to score PSS-10",
          answered: r.rows.length,
          missing: error.missing
        });
      }
      throw error;
    }

    res.json({ instrument: "PSS-10", ...score });
  } catch (e) {
    console.error("Score calculation failed:", e);
    res.status(500).json({ error: "Score calculation failed" });
  }
});

/**
 * GET /responses/:userId
 * returns all saved responses for that user
 */
router.get("/:userId", async (req, res) => {
  try {
    const userId = toInt(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: "userId must be a positive integer" });
    }

    const result = await pool.query(
      `
      SELECT r.question_id, q.q_order, r.answer_int, r.answer_raw, r.created_at
      FROM responses r
      JOIN questions q ON q.question_id = r.question_id
      WHERE r.user_id = $1
      ORDER BY q.q_order
      `,
      [userId]
    );

    res.json({ userId, responses: result.rows });
  } catch (e) {
    console.error("Fetch responses failed:", e);
    res.status(500).json({ error: "Failed to fetch responses" });
  }
});

module.exports = router;
