const pool = require("../db");

/**
 * States:
 * START
 * LANGUAGE_SELECTION
 * ASK_QUESTION
 * WAITING_FOR_ANSWER
 * CONFIRM_ANSWER
 * COMPLETE
 */

const SESSIONS = {}; // In-memory session storage (SessionID -> State)

const SCALE_EXPLANATION = {
    en: "In this assessment you will answer using numbers from zero to four. Zero means never. One means almost never. Two means sometimes. Three means fairly often. Four means very often.",
    hi: "इस मूल्यांकन में आप शून्य से चार तक के अंकों का उपयोग करके उत्तर देंगे। शून्य का अर्थ है कभी नहीं। एक का अर्थ है लगभग कभी नहीं। दो का अर्थ है कभी-कभी। तीन का अर्थ है काफी बार। चार का अर्थ है बहुत बार।",
    ta: "இந்த மதிப்பீட்டில் நீங்கள் பூஜ்ஜியம் முதல் நான்கு வரையிலான எண்களைப் பயன்படுத்தி பதிலளிப்பீர்கள். பூஜ்ஜியம் என்றால் ஒருபோதும் இல்லை. ஒன்று என்றால் அரிதாக. இரண்டு என்றால் சில நேரங்களில். மூன்று என்றால் அடிக்கடி. நான்கு என்றால் மிக அடிக்கடி."
};

const CONFIRM_PROMPT = {
    en: (num) => `You said ${num}. Is that correct?`,
    hi: (num) => `आपने ${num} कहा। क्या यह सही है?`,
    ta: (num) => `நீங்கள் ${num} என்று சொன்னீர்கள். அது சரியா?`
};

const NEXT_PROMPT = {
    en: "Recorded. Next question.",
    hi: "रिकॉर्ड किया गया। अगला प्रश्न।",
    ta: "பதிவு செய்யப்பட்டது. அடுத்த கேள்வி."
};

const ERROR_UNRECOGNIZED = {
    en: "I didn't understand. Please answer using a number from zero to four.",
    hi: "मुझे समझ नहीं आया। कृपया शून्य से चार तक के किसी अंक का उपयोग करके उत्तर दें।",
    ta: "எனக்கு புரியவில்லை. பூஜ்ஜியம் முதல் நான்கு வரையிலான எண்ணைப் பயன்படுத்தி பதிலளிக்கவும்."
};

const ERROR_SILENCE = {
    en: "I didn't hear a response.",
    hi: "मुझे कोई प्रतिक्रिया नहीं सुनाई दी।",
    ta: "பதில் எதுவும் வரவில்லை."
};

const TRANSLATIONS = {
    welcome: "Welcome to the stress assessment. Please choose your language: English, Hindi, or Tamil.",
    selected: {
        en: "You selected English.",
        hi: "आपने हिंदी चुना है।",
        ta: "நீங்கள் தமிழைத் தேர்ந்தெடுத்துள்ளீர்கள்."
    },
    complete: {
        en: "The assessment is now complete. Thank you for your time.",
        hi: "मूल्यांकन अब पूरा हो गया है। आपके समय के लिए धन्यवाद।",
        ta: "மதிப்பீடு இப்போது முடிந்தது. உங்கள் நேரத்திற்கு நன்றி."
    }
};

async function getQuestion(index, lang) {
    const res = await pool.query("SELECT * FROM questions ORDER BY q_order ASC LIMIT 1 OFFSET $1", [index]);
    if (res.rows.length === 0) return null;
    const q = res.rows[0];
    const text = lang === 'hi' ? q.hindi_text : (lang === 'ta' ? q.tamil_text : q.english_text);
    return { id: q.question_id, text };
}

function parseLanguage(transcript) {
    const t = transcript.toLowerCase();
    if (t.includes("hindi") || t.includes("हिंदी")) return "hi";
    if (t.includes("tamil") || t.includes("தமிழ்")) return "ta";
    if (t.includes("english")) return "en";
    return null;
}

function parseNumber(transcript, lang) {
    const t = transcript.toLowerCase();
    const map = {
        "zero": 0, "0": 0, "शून्य": 0, "பூஜ்ஜியம்": 0,
        "one": 1, "1": 1, "एक": 1, "ஒன்று": 1,
        "two": 2, "2": 2, "दो": 2, "இரண்டு": 2,
        "three": 3, "3": 3, "तीन": 3, "மூன்று": 3,
        "four": 4, "4": 4, "चार": 4, "நான்கு": 4
    };
    for (const key in map) {
        if (t.includes(key)) return map[key];
    }
    return null;
}

function parseConfirmation(transcript, lang) {
    const t = transcript.toLowerCase();
    const yes = ["yes", "correct", "right", "हाँ", "सही", "ஆம்", "சரி"];
    const no = ["no", "wrong", "नहीं", "गलत", "இல்லை", "தவறு"];
    
    if (yes.some(word => t.includes(word))) return true;
    if (no.some(word => t.includes(word))) return false;
    return null;
}

function isRepeatCommand(transcript) {
    const t = transcript.toLowerCase();
    return t.includes("repeat") || t.includes("दोहराएं") || t.includes("மீண்டும்");
}

async function handleConversationState(sessionId, transcript, userId) {
    let session = SESSIONS[sessionId];

    if (!session) {
        session = {
            state: 'START',
            language: 'en',
            currentQuestionIndex: 0,
            pendingAnswer: null,
            userId: userId
        };
        SESSIONS[sessionId] = session;
    }

    // Handle Global Repeat
    if (transcript && isRepeatCommand(transcript)) {
        return await repeatCurrentState(session);
    }

    switch (session.state) {
        case 'START':
            session.state = 'LANGUAGE_SELECTION';
            return { text: TRANSLATIONS.welcome, state: session.state };

        case 'LANGUAGE_SELECTION':
            const lang = parseLanguage(transcript);
            if (lang) {
                session.language = lang;
                session.state = 'ASK_QUESTION';
                const firstQ = await getQuestion(0, lang);
                const responseText = `${TRANSLATIONS.selected[lang]} ${SCALE_EXPLANATION[lang]} Question 1. ${firstQ.text}`;
                return { text: responseText, state: session.state };
            } else {
                return { text: "Please say English, Hindi, or Tamil.", state: session.state };
            }

        case 'ASK_QUESTION':
            // This state is transitional, we usually land in WAITING_FOR_ANSWER
            session.state = 'WAITING_FOR_ANSWER';
            // Fallthrough

        case 'WAITING_FOR_ANSWER':
            const num = parseNumber(transcript, session.language);
            if (num !== null) {
                session.pendingAnswer = num;
                session.state = 'CONFIRM_ANSWER';
                return { text: CONFIRM_PROMPT[session.language](num), state: session.state };
            } else {
                return { text: ERROR_UNRECOGNIZED[session.language], state: session.state };
            }

        case 'CONFIRM_ANSWER':
            const confirmed = parseConfirmation(transcript, session.language);
            if (confirmed === true) {
                // Save answer
                const q = await getQuestion(session.currentQuestionIndex, session.language);
                await pool.query(
                    "INSERT INTO responses (user_id, question_id, answer_int, answer_raw) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id, question_id) DO UPDATE SET answer_int = $3, answer_raw = $4",
                    [session.userId, q.id, session.pendingAnswer, transcript]
                );

                session.currentQuestionIndex++;
                const nextQ = await getQuestion(session.currentQuestionIndex, session.language);
                
                if (nextQ) {
                    session.state = 'WAITING_FOR_ANSWER';
                    return { text: `${NEXT_PROMPT[session.language]} Question ${session.currentQuestionIndex + 1}. ${nextQ.text}`, state: session.state };
                } else {
                    session.state = 'COMPLETE';
                    return { text: TRANSLATIONS.complete[session.language], state: session.state };
                }
            } else if (confirmed === false) {
                session.state = 'WAITING_FOR_ANSWER';
                const currentQ = await getQuestion(session.currentQuestionIndex, session.language);
                return { text: `Okay, let's try again. Question ${session.currentQuestionIndex + 1}. ${currentQ.text}`, state: session.state };
            } else {
                return { text: "Please say yes or no.", state: session.state };
            }

        case 'COMPLETE':
            return { text: TRANSLATIONS.complete[session.language], state: 'COMPLETE' };

        default:
            return { text: "System error.", state: 'START' };
    }
}

async function repeatCurrentState(session) {
    if (session.state === 'LANGUAGE_SELECTION') {
        return { text: TRANSLATIONS.welcome, state: session.state };
    }
    if (session.state === 'WAITING_FOR_ANSWER' || session.state === 'ASK_QUESTION') {
        const q = await getQuestion(session.currentQuestionIndex, session.language);
        return { text: `Question ${session.currentQuestionIndex + 1}. ${q.text}`, state: session.state };
    }
    if (session.state === 'CONFIRM_ANSWER') {
        return { text: CONFIRM_PROMPT[session.language](session.pendingAnswer), state: session.state };
    }
    return { text: "I'm sorry, I cannot repeat that.", state: session.state };
}

module.exports = {
    handleConversationState
};
