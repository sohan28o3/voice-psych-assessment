const pool = require("../db");
const {
  SUPPORTED_LANGUAGES,
  getQuestionTextColumn,
  normalizeLanguage
} = require("../utils/language");
const { interpretTranscript } = require("./transcriptInterpreter");
const { isRepeatCommand, parseNumber } = require("./transcriptRules");

const SESSIONS = new Map();
const SESSION_TTL_MS = 30 * 60 * 1000;

const STRINGS = {
  en: {
    confirmPrompt: (number) => `We heard answer ${number}. Please confirm it.`,
    errorUnrecognized:
      "We could not understand the answer. Please answer using a number from zero to four, or say the matching frequency.",
    errorAmbiguous:
      "We heard more than one possible answer. Please say one final number from zero to four.",
    errorSilence:
      "We did not hear an answer. Please answer using a number from zero to four.",
    complete: "The assessment is complete. Thank you.",
    systemError: "A system error occurred."
  },
  hi: {
    confirmPrompt: (number) =>
      `आपका उत्तर ${number} दर्ज हुआ है। कृपया इसकी पुष्टि करें।`,
    errorUnrecognized:
      "हम आपका उत्तर समझ नहीं पाए। कृपया शून्य से चार तक कोई संख्या या संबंधित विकल्प बोलें।",
    errorAmbiguous:
      "हमें एक से अधिक संभावित उत्तर सुनाई दिए। कृपया शून्य से चार तक एक अंतिम संख्या बोलें।",
    errorSilence:
      "हमें आपका उत्तर सुनाई नहीं दिया। कृपया शून्य से चार तक कोई संख्या बोलें।",
    complete: "मूल्यांकन पूरा हो गया है। धन्यवाद।",
    systemError: "सिस्टम में समस्या आई।"
  },
  te: {
    confirmPrompt: (number) =>
      `మీ సమాధానం ${number}గా నమోదైంది. దయచేసి నిర్ధారించండి.`,
    errorUnrecognized:
      "మీ సమాధానం అర్థం కాలేదు. దయచేసి సున్నా నుంచి నాలుగు వరకు ఒక సంఖ్య లేదా సరైన ఎంపిక చెప్పండి.",
    errorAmbiguous:
      "ఒకటి కంటే ఎక్కువ సమాధానాలు వినిపించాయి. దయచేసి సున్నా నుంచి నాలుగు వరకు ఒక తుది సంఖ్య చెప్పండి.",
    errorSilence:
      "మీ సమాధానం వినిపించలేదు. దయచేసి సున్నా నుంచి నాలుగు వరకు ఒక సంఖ్య చెప్పండి.",
    complete: "మూల్యాంకనం పూర్తైంది. ధన్యవాదాలు.",
    systemError: "సిస్టమ్‌లో సమస్య వచ్చింది."
  }
};

function getStrings(language) {
  return STRINGS[normalizeLanguage(language)] || STRINGS.en;
}

function normalizeAction(value) {
  const action = String(value || "answer").toLowerCase().trim();
  return ["start", "answer", "confirm", "retry"].includes(action)
    ? action
    : "answer";
}

async function getQuestion(index, language) {
  const textColumn = getQuestionTextColumn(language);

  const result = await pool.query(
    `SELECT question_id, q_order, ${textColumn} AS text
     FROM questions
     WHERE instrument = 'PSS-10'
     ORDER BY q_order ASC
     LIMIT 1 OFFSET $1`,
    [index]
  );

  if (result.rows.length === 0) return null;

  return {
    id: result.rows[0].question_id,
    order: Number(result.rows[0].q_order),
    text: result.rows[0].text
  };
}

function createSession({ sessionId, userId, language }) {
  const session = {
    sessionId,
    userId: Number(userId),
    language: normalizeLanguage(language),
    state: "WAITING_FOR_ANSWER",
    currentQuestionIndex: 0,
    pendingAnswer: null,
    pendingTranscript: "",
    updatedAt: Date.now()
  };

  SESSIONS.set(sessionId, session);
  return session;
}

function createConversationError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function removeExpiredSessions(now = Date.now()) {
  for (const [id, session] of SESSIONS) {
    if (now - session.updatedAt > SESSION_TTL_MS) SESSIONS.delete(id);
  }
}

async function questionResponse(session, textOverride) {
  const question = await getQuestion(
    session.currentQuestionIndex,
    session.language
  );

  if (!question) {
    session.state = "COMPLETE";
    return {
      text: getStrings(session.language).complete,
      state: "COMPLETE",
      language: session.language,
      questionIndex: 10,
      answerValue: null,
      playQuestionAudio: false
    };
  }

  session.state = "WAITING_FOR_ANSWER";

  return {
    text: textOverride || question.text,
    state: session.state,
    language: session.language,
    questionIndex: question.order,
    answerValue: null,
    playQuestionAudio: true
  };
}

async function confirmPendingAnswer(session) {
  if (!Number.isInteger(session.pendingAnswer)) {
    return questionResponse(session);
  }

  const question = await getQuestion(
    session.currentQuestionIndex,
    session.language
  );

  if (!question) {
    session.state = "COMPLETE";
    return {
      text: getStrings(session.language).complete,
      state: "COMPLETE",
      language: session.language,
      questionIndex: 10,
      answerValue: null,
      playQuestionAudio: false
    };
  }

  await pool.query(
    `INSERT INTO responses (user_id, question_id, answer_int, answer_raw)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, question_id)
     DO UPDATE SET answer_int = EXCLUDED.answer_int,
                   answer_raw = EXCLUDED.answer_raw`,
    [
      session.userId,
      question.id,
      session.pendingAnswer,
      session.pendingTranscript
    ]
  );

  session.currentQuestionIndex += 1;
  session.pendingAnswer = null;
  session.pendingTranscript = "";

  const nextQuestion = await getQuestion(
    session.currentQuestionIndex,
    session.language
  );

  if (!nextQuestion) {
    session.state = "COMPLETE";
    return {
      text: getStrings(session.language).complete,
      state: "COMPLETE",
      language: session.language,
      questionIndex: 10,
      answerValue: null,
      playQuestionAudio: false
    };
  }

  return questionResponse(session);
}

async function handleConversationState({
  sessionId,
  transcript = "",
  userId,
  clientLanguage,
  action = "answer"
}) {
  const safeAction = normalizeAction(action);
  removeExpiredSessions();
  let session = SESSIONS.get(sessionId);

  if (safeAction === "start") {
    const userResult = await pool.query(
      "SELECT language FROM users WHERE user_id = $1",
      [userId]
    );
    if (userResult.rows.length === 0) {
      throw createConversationError("Assessment user was not found", 404);
    }

    session = createSession({
      sessionId,
      userId,
      language: userResult.rows[0].language || clientLanguage
    });

    return questionResponse(session);
  }

  if (!session) {
    throw createConversationError("Assessment session expired or was not found", 409);
  }

  if (session.userId !== Number(userId)) {
    throw createConversationError("Session does not belong to this user", 403);
  }

  session.updatedAt = Date.now();

  if (!SUPPORTED_LANGUAGES.includes(session.language)) {
    session.language = "en";
  }

  if (safeAction === "confirm") {
    const response = await confirmPendingAnswer(session);
    if (response.state === "COMPLETE") SESSIONS.delete(sessionId);
    return response;
  }

  if (safeAction === "retry") {
    session.pendingAnswer = null;
    session.pendingTranscript = "";
    return questionResponse(session);
  }

  if (session.state === "COMPLETE") {
    return {
      text: getStrings(session.language).complete,
      state: "COMPLETE",
      language: session.language,
      questionIndex: 10,
      answerValue: null,
      playQuestionAudio: false
    };
  }

  if (session.state === "CONFIRM_ANSWER") {
    return {
      text: getStrings(session.language).confirmPrompt(session.pendingAnswer),
      state: "CONFIRM_ANSWER",
      language: session.language,
      questionIndex: session.currentQuestionIndex + 1,
      answerValue: session.pendingAnswer,
      playQuestionAudio: false
    };
  }

  if (isRepeatCommand(transcript)) {
    return questionResponse(session);
  }

  const strings = getStrings(session.language);

  if (!transcript.trim()) {
    const question = await getQuestion(
      session.currentQuestionIndex,
      session.language
    );

    return questionResponse(
      session,
      `${strings.errorSilence} ${question?.text || ""}`.trim()
    );
  }

  const interpretation = interpretTranscript(transcript, {
    language: session.language
  });
  const answer = interpretation.answer;

  if (!Number.isInteger(answer)) {
    const question = await getQuestion(
      session.currentQuestionIndex,
      session.language
    );

    return questionResponse(
      session,
      `${interpretation.status === "ambiguous" ? strings.errorAmbiguous : strings.errorUnrecognized} ${question?.text || ""}`.trim()
    );
  }

  session.pendingAnswer = answer;
  session.pendingTranscript = transcript;
  session.state = "CONFIRM_ANSWER";

  return {
    text: strings.confirmPrompt(answer),
    state: session.state,
    language: session.language,
    questionIndex: session.currentQuestionIndex + 1,
    answerValue: answer,
    interpretationSource: interpretation.source,
    interpretationConfidence: interpretation.confidence,
    playQuestionAudio: false
  };
}

module.exports = {
  handleConversationState,
  isRepeatCommand,
  parseNumber,
  removeExpiredSessions
};
