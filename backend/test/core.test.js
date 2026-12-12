const test = require("node:test");
const assert = require("node:assert/strict");

process.env.SQLITE_DB_PATH = ":memory:";

const db = require("../db");
const {
  handleConversationState,
  isRepeatCommand,
  parseNumber
} = require("../services/conversationManager");
const { scorePss10 } = require("../services/scoring");
const { transcribeAudio } = require("../services/sarvam");
const { createRateLimiter } = require("../middleware/rateLimit");
const { interpretTranscript } = require("../services/transcriptInterpreter");
const { normalizeLanguage, toSarvamLanguageCode } = require("../utils/language");

test("normalizes supported languages", () => {
  assert.equal(normalizeLanguage("hi-IN"), "hi");
  assert.equal(normalizeLanguage("te-IN"), "te");
  assert.equal(normalizeLanguage("unknown"), "en");
  assert.equal(toSarvamLanguageCode("en"), "en-IN");
});

test("parses numeric and frequency answers in each language", () => {
  const cases = [
    ["zero", 0],
    ["very often", 4],
    ["लगभग कभी नहीं", 1],
    ["एक भी बार नहीं हुआ", 0],
    ["तीन", 3],
    ["కొన్నిసార్లు", 2],
    ["౪", 4],
    ["not an answer", null]
  ];

  for (const [input, expected] of cases) {
    assert.equal(parseNumber(input), expected, input);
  }
});

test("recognizes repeat commands", () => {
  assert.equal(isRepeatCommand("please repeat"), true);
  assert.equal(isRepeatCommand("फिर से"), true);
  assert.equal(isRepeatCommand("మళ్లీ"), true);
  assert.equal(isRepeatCommand("two"), false);
});

test("resolves explicit self-corrections to the final answer", () => {
  const cases = [
    ["between 2 and 3, actually 3", 3],
    ["two, no sorry, four", 4],
    ["my final answer is one", 1],
    ["दो, असल में तीन", 3],
    ["రెండు, నిజానికి నాలుగు", 4]
  ];

  for (const [transcript, expected] of cases) {
    const result = interpretTranscript(transcript);
    assert.equal(result.answer, expected, transcript);
    assert.equal(result.source, "correction-rule", transcript);
  }
});

test("rejects unresolved multiple answers instead of choosing the first", () => {
  for (const transcript of ["two or three", "between 1 and 2", "రెండు లేదా మూడు"]) {
    const result = interpretTranscript(transcript);
    assert.equal(result.answer, null, transcript);
    assert.equal(result.status, "ambiguous", transcript);
  }
});

test("uses the ML model for variable responses and abstains safely", () => {
  const frequent = interpretTranscript("it happened constantly", { language: "en" });
  assert.equal(frequent.answer, 4);
  assert.equal(frequent.source, "ml");

  const rareTelugu = interpretTranscript("చాలా అరుదుగా జరిగింది", { language: "te" });
  assert.equal(rareTelugu.answer, 1);
  assert.equal(rareTelugu.source, "ml");

  const unclear = interpretTranscript("I do not know", { language: "en" });
  assert.equal(unclear.answer, null);
  assert.equal(unclear.status, "unclear");

  const misleadingNumber = interpretTranscript("maybe one answer or another", { language: "en" });
  assert.equal(misleadingNumber.answer, null);
  assert.equal(misleadingNumber.source, "uncertainty-rule");
});

test("falls back safely when the ML model is unavailable", () => {
  const result = interpretTranscript("an unsupported free form response", {
    language: "en",
    predict: () => ({ available: false, accepted: false, label: "unclear", confidence: 0, margin: 0 })
  });
  assert.equal(result.answer, null);
  assert.equal(result.source, "rules-only-fallback");
});

test("scores PSS-10 and reverse-codes questions 4, 5, 7, and 8", () => {
  const rows = Array.from({ length: 10 }, (_, index) => ({
    q_order: index + 1,
    answer_int: 1
  }));
  const result = scorePss10(rows);

  assert.equal(result.total, 18);
  assert.deepEqual(
    result.breakdown.filter((item) => item.reversed).map((item) => item.q_order),
    [4, 5, 7, 8]
  );
});

test("rejects incomplete PSS-10 answer sets", () => {
  assert.throws(
    () => scorePss10([{ q_order: 1, answer_int: 2 }]),
    (error) => error.code === "INCOMPLETE_PSS_10" && error.missing.includes(10)
  );
});

test("rejects non-audio uploads before contacting the STT provider", async () => {
  const originalKey = process.env.SARVAM_API_KEY;
  process.env.SARVAM_API_KEY = "test-key";

  await assert.rejects(
    transcribeAudio({ buffer: Buffer.from("not audio"), mimetype: "text/plain" }, "en"),
    (error) => error.status === 415 && error.message === "Uploaded file must be audio"
  );

  if (originalKey === undefined) delete process.env.SARVAM_API_KEY;
  else process.env.SARVAM_API_KEY = originalKey;
});

test("rate limiter rejects requests above the configured limit", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
  const request = { ip: "127.0.0.1", socket: {} };
  let nextCalls = 0;
  let statusCode = null;
  let payload = null;
  const response = {
    set() {},
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      payload = body;
      return this;
    }
  };

  limiter(request, response, () => { nextCalls += 1; });
  limiter(request, response, () => { nextCalls += 1; });
  limiter(request, response, () => { nextCalls += 1; });

  assert.equal(nextCalls, 2);
  assert.equal(statusCode, 429);
  assert.match(payload.error, /Too many voice requests/);
});

test("initializes SQLite and persists an assessment response", async () => {
  const questions = await db.query(
    "SELECT question_id, q_order FROM questions ORDER BY q_order"
  );
  assert.equal(questions.rows.length, 10);

  const user = await db.query(
    "INSERT INTO users(language) VALUES($1) RETURNING user_id",
    ["te"]
  );
  assert.equal(user.rows.length, 1);

  await db.query(
    `INSERT INTO responses(user_id, question_id, answer_int, answer_raw)
     VALUES($1,$2,$3,$4)
     ON CONFLICT (user_id, question_id)
     DO UPDATE SET answer_int = EXCLUDED.answer_int,
                   answer_raw = EXCLUDED.answer_raw`,
    [user.rows[0].user_id, questions.rows[0].question_id, 3, "మూడు"]
  );

  const saved = await db.query(
    "SELECT answer_int, answer_raw FROM responses WHERE user_id = $1",
    [user.rows[0].user_id]
  );
  assert.deepEqual(saved.rows, [{ answer_int: 3, answer_raw: "మూడు" }]);
});

test("conversation flow rejects ambiguity and accepts a corrected final answer", async () => {
  const created = await db.query(
    "INSERT INTO users(language) VALUES($1) RETURNING user_id",
    ["en"]
  );
  const userId = created.rows[0].user_id;
  const sessionId = "hybrid-interpreter-flow";

  await handleConversationState({
    sessionId,
    userId,
    clientLanguage: "en",
    action: "start"
  });

  const ambiguous = await handleConversationState({
    sessionId,
    userId,
    clientLanguage: "en",
    transcript: "two or three",
    action: "answer"
  });
  assert.equal(ambiguous.state, "WAITING_FOR_ANSWER");
  assert.equal(ambiguous.answerValue, null);
  assert.match(ambiguous.text, /more than one possible answer/);

  const corrected = await handleConversationState({
    sessionId,
    userId,
    clientLanguage: "en",
    transcript: "between two and three, actually three",
    action: "answer"
  });
  assert.equal(corrected.state, "CONFIRM_ANSWER");
  assert.equal(corrected.answerValue, 3);
  assert.equal(corrected.interpretationSource, "correction-rule");
});

test("completes and scores the full conversation flow with SQLite", async () => {
  const created = await db.query(
    "INSERT INTO users(language) VALUES($1) RETURNING user_id",
    ["en"]
  );
  const userId = created.rows[0].user_id;
  const sessionId = "sqlite-integration-flow";

  let state = await handleConversationState({
    sessionId,
    userId,
    clientLanguage: "en",
    action: "start"
  });
  assert.equal(state.questionIndex, 1);

  for (let question = 1; question <= 10; question += 1) {
    state = await handleConversationState({
      sessionId,
      userId,
      clientLanguage: "en",
      transcript: "two",
      action: "answer"
    });
    assert.equal(state.state, "CONFIRM_ANSWER");

    state = await handleConversationState({
      sessionId,
      userId,
      clientLanguage: "en",
      action: "confirm"
    });
  }

  assert.equal(state.state, "COMPLETE");
  const answers = await db.query(
    `SELECT q.q_order, r.answer_int
     FROM responses r
     JOIN questions q ON q.question_id = r.question_id
     WHERE r.user_id = $1
     ORDER BY q.q_order`,
    [userId]
  );
  assert.equal(answers.rows.length, 10);
  assert.equal(scorePss10(answers.rows).total, 20);
});
