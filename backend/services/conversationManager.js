const pool = require("../db");

const SESSIONS = new Map();
const SUPPORTED_LANGUAGES = new Set(["en", "hi", "te"]);

const STRINGS = {
  en: {
    confirmPrompt: (number) => `We heard answer ${number}. Please confirm it.`,
    errorUnrecognized:
      "We could not understand the answer. Please answer using a number from zero to four, or say the matching frequency.",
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
    errorSilence:
      "మీ సమాధానం వినిపించలేదు. దయచేసి సున్నా నుంచి నాలుగు వరకు ఒక సంఖ్య చెప్పండి.",
    complete: "మూల్యాంకనం పూర్తైంది. ధన్యవాదాలు.",
    systemError: "సిస్టమ్‌లో సమస్య వచ్చింది."
  }
};

function normalizeLanguage(value) {
  const language = String(value || "").toLowerCase().trim();

  if (language.startsWith("hi")) return "hi";
  if (language.startsWith("te")) return "te";
  if (language.startsWith("en")) return "en";

  return "en";
}

function getStrings(language) {
  return STRINGS[normalizeLanguage(language)] || STRINGS.en;
}

function normalizeAction(value) {
  const action = String(value || "answer").toLowerCase().trim();
  return ["start", "answer", "confirm", "retry"].includes(action)
    ? action
    : "answer";
}

function getTextColumn(language) {
  const safeLanguage = normalizeLanguage(language);
  if (safeLanguage === "hi") return "hindi_text";
  if (safeLanguage === "te") return "telugu_text";
  return "english_text";
}

async function getQuestion(index, language) {
  const textColumn = getTextColumn(language);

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

function normalizeTranscript(transcript = "") {
  const indicDigitMap = {
    "०": "0",
    "१": "1",
    "२": "2",
    "३": "3",
    "४": "4",
    "౦": "0",
    "౧": "1",
    "౨": "2",
    "౩": "3",
    "౪": "4"
  };

  return String(transcript)
    .toLowerCase()
    .replace(/[०१२३४౦౧౨౩౪]/g, (char) => indicDigitMap[char] || char)
    .replace(/[.,!?;:।]/g, " ")
    .replace(/[-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumber(transcript = "") {
  const normalized = normalizeTranscript(transcript);

  if (!normalized) return null;

  const digitMatch = normalized.match(/(?:^|\s)([0-4])(?:\s|$)/);
  if (digitMatch) return Number(digitMatch[1]);

  // Longer phrases come before shorter phrases to avoid substring conflicts.
  const phraseAnswers = [
    {
      value: 4,
      terms: [
        "very often",
        "बहुत बार",
        "बहुत अक्सर",
        "bahut baar",
        "bahut bar",
        "bahut aksar",
        "చాలా తరచుగా",
        "chaala tarachuga",
        "chala tarachuga"
      ]
    },
    {
      value: 1,
      terms: [
        "almost never",
        "लगभग कभी नहीं",
        "बहुत कम",
        "lagbhag kabhi nahi",
        "bahut kam",
        "దాదాపు ఎప్పుడూ కాదు",
        "dadapu eppudu kaadu",
        "dadapu eppudu kadu"
      ]
    },
    {
      value: 3,
      terms: [
        "fairly often",
        "काफी बार",
        "अक्सर",
        "kaafi baar",
        "kafi baar",
        "kafi bar",
        "aksar",
        "తరచుగా",
        "tarachuga"
      ]
    },
    {
      value: 2,
      terms: [
        "sometimes",
        "कभी कभी",
        "कभी-कभी",
        "kabhi kabhi",
        "కొన్నిసార్లు",
        "konnisarlu"
      ]
    },
    {
      value: 0,
      terms: [
        "never",
        "कभी नहीं",
        "कभी भी नहीं",
        "kabhi nahi",
        "kabhi bhi nahi",
        "ఎప్పుడూ కాదు",
        "eppudu kaadu",
        "eppudu kadu"
      ]
    }
  ];

  for (const entry of phraseAnswers) {
    if (entry.terms.some((term) => normalized.includes(term))) {
      return entry.value;
    }
  }

  const tokenAnswers = new Map([
    ["zero", 0],
    ["शून्य", 0],
    ["जीरो", 0],
    ["zero", 0],
    ["shunya", 0],
    ["సున్నా", 0],
    ["sunna", 0],
    ["sunnā", 0],
    ["సునా", 0],

    ["one", 1],
    ["एक", 1],
    ["ek", 1],
    ["ఒకటి", 1],
    ["okati", 1],

    ["two", 2],
    ["दो", 2],
    ["do", 2],
    ["రెండు", 2],
    ["rendu", 2],

    ["three", 3],
    ["तीन", 3],
    ["teen", 3],
    ["మూడు", 3],
    ["moodu", 3],
    ["mudu", 3],

    ["four", 4],
    ["चार", 4],
    ["chaar", 4],
    ["char", 4],
    ["నాలుగు", 4],
    ["nalugu", 4],
    ["naalugu", 4]
  ]);

  for (const token of normalized.split(" ")) {
    if (tokenAnswers.has(token)) return tokenAnswers.get(token);
  }

  return null;
}

function isRepeatCommand(transcript = "") {
  const normalized = normalizeTranscript(transcript);

  return [
    "repeat",
    "again",
    "दोबारा",
    "फिर से",
    "फिरसे",
    "पुनः",
    "dobara",
    "phir se",
    "fir se",
    "మళ్లీ",
    "మరొకసారి",
    "malli",
    "marokasari"
  ].some((term) => normalized.includes(term));
}

function createSession({ sessionId, userId, language }) {
  const session = {
    sessionId,
    userId: Number(userId),
    language: normalizeLanguage(language),
    state: "WAITING_FOR_ANSWER",
    currentQuestionIndex: 0,
    pendingAnswer: null,
    pendingTranscript: ""
  };

  SESSIONS.set(sessionId, session);
  return session;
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
  let session = SESSIONS.get(sessionId);

  if (!session || safeAction === "start") {
    session = createSession({
      sessionId,
      userId,
      language: clientLanguage
    });

    return questionResponse(session);
  }

  if (!SUPPORTED_LANGUAGES.has(session.language)) {
    session.language = "en";
  }

  if (safeAction === "confirm") {
    return confirmPendingAnswer(session);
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

  const answer = parseNumber(transcript);

  if (!Number.isInteger(answer)) {
    const question = await getQuestion(
      session.currentQuestionIndex,
      session.language
    );

    return questionResponse(
      session,
      `${strings.errorUnrecognized} ${question?.text || ""}`.trim()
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
    playQuestionAudio: false
  };
}

module.exports = {
  handleConversationState,
  normalizeLanguage,
  parseNumber
};
