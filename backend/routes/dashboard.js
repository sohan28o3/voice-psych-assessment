const express = require("express");
const { getDashboardData } = require("../services/dashboardData");

const router = express.Router();

function csvCell(value) {
  if (value === null || value === undefined) return "";

  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function dashboardCsv(data) {
  const answerHeaders = Array.from({ length: 10 }, (_, index) => `Q${index + 1}`);
  const transcriptHeaders = Array.from(
    { length: 10 },
    (_, index) => `Q${index + 1} transcript`
  );
  const headers = [
    "Session ID",
    "Language",
    "Started at",
    "Status",
    "Questions answered",
    "PSS-10 score",
    "Category",
    ...answerHeaders,
    ...transcriptHeaders
  ];

  const rows = data.sessions.map((session) => {
    const byQuestion = new Map(
      session.answers.map((answer) => [answer.question, answer])
    );
    const answers = answerHeaders.map((_, index) => byQuestion.get(index + 1)?.answer);
    const transcripts = transcriptHeaders.map(
      (_, index) => byQuestion.get(index + 1)?.transcript
    );

    return [
      session.userId,
      session.languageName,
      session.startedAt,
      session.status,
      session.responseCount,
      session.total,
      session.category,
      ...answers,
      ...transcripts
    ];
  });

  return [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}

router.get("/data", async (req, res) => {
  try {
    res.json(await getDashboardData());
  } catch (error) {
    console.error("Dashboard data failed:", error);
    res.status(500).json({ error: "Failed to load dashboard data" });
  }
});

router.get("/export.csv", async (req, res) => {
  try {
    const data = await getDashboardData();
    const date = new Date().toISOString().slice(0, 10);
    res.set({
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="assessment-sessions-${date}.csv"`,
      "Cache-Control": "no-store"
    });
    res.send(`\uFEFF${dashboardCsv(data)}`);
  } catch (error) {
    console.error("Dashboard export failed:", error);
    res.status(500).json({ error: "Failed to export dashboard data" });
  }
});

module.exports = { dashboardCsv, router };
