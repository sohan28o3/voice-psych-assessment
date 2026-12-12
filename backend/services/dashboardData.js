const pool = require("../db");
const { scorePss10 } = require("./scoring");

const LANGUAGE_NAMES = Object.freeze({
  en: "English",
  hi: "Hindi",
  te: "Telugu"
});

function scoreCategory(total) {
  if (!Number.isInteger(total)) return null;
  if (total <= 13) return "Low";
  if (total <= 26) return "Moderate";
  return "High";
}

async function getDashboardData() {
  const result = await pool.query(`
    SELECT
      u.user_id,
      u.language,
      u.created_at AS session_started,
      q.q_order,
      r.answer_int,
      r.answer_raw,
      r.created_at AS answered_at
    FROM users u
    LEFT JOIN responses r ON r.user_id = u.user_id
    LEFT JOIN questions q ON q.question_id = r.question_id
    ORDER BY u.user_id DESC, q.q_order ASC
  `);

  const sessionsById = new Map();

  for (const row of result.rows) {
    if (!sessionsById.has(row.user_id)) {
      sessionsById.set(row.user_id, {
        userId: Number(row.user_id),
        language: row.language,
        languageName: LANGUAGE_NAMES[row.language] || row.language,
        startedAt: row.session_started,
        answers: []
      });
    }

    if (row.q_order !== null && row.q_order !== undefined) {
      sessionsById.get(row.user_id).answers.push({
        question: Number(row.q_order),
        answer: Number(row.answer_int),
        transcript: row.answer_raw || "",
        answeredAt: row.answered_at
      });
    }
  }

  const sessions = [...sessionsById.values()].map((session) => {
    let total = null;

    if (session.answers.length === 10) {
      try {
        total = scorePss10(
          session.answers.map((answer) => ({
            q_order: answer.question,
            answer_int: answer.answer
          }))
        ).total;
      } catch {
        total = null;
      }
    }

    return {
      ...session,
      responseCount: session.answers.length,
      status: total === null ? "In progress" : "Complete",
      total,
      category: scoreCategory(total)
    };
  });

  const completed = sessions.filter((session) => session.status === "Complete");
  const averageScore = completed.length
    ? Number(
        (
          completed.reduce((sum, session) => sum + session.total, 0) /
          completed.length
        ).toFixed(1)
      )
    : null;

  const languages = Object.entries(LANGUAGE_NAMES).map(([code, name]) => ({
    code,
    name,
    count: sessions.filter((session) => session.language === code).length
  }));

  const scoreBands = ["Low", "Moderate", "High"].map((category) => ({
    category,
    count: completed.filter((session) => session.category === category).length
  }));

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalSessions: sessions.length,
      completedSessions: completed.length,
      inProgressSessions: sessions.length - completed.length,
      averageScore
    },
    languages,
    scoreBands,
    sessions
  };
}

module.exports = { getDashboardData, scoreCategory };
