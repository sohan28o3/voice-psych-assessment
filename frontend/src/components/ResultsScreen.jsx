import React from "react";
import { normalizeLanguage } from "../i18n";

export default function ResultsScreen({ score, language }) {
  const normalizedLanguage = normalizeLanguage(language);

  const ui = {
    en: {
      title: "Assessment Complete",
      scoreLabel: "Score:",
      takeAgain: "Take Again",
      note: "This score is a screening result, not a medical diagnosis.",
      unavailable: "The score is unavailable. Please try the assessment again.",
      levels: {
        low: {
          label: "Low Perceived Stress",
          msg: "Your responses fall in the lower range of the PSS-10 score."
        },
        moderate: {
          label: "Moderate Perceived Stress",
          msg: "Your responses fall in the moderate range of the PSS-10 score."
        },
        high: {
          label: "High Perceived Stress",
          msg: "Your responses fall in the higher range of the PSS-10 score."
        }
      }
    },
    hi: {
      title: "मूल्यांकन पूरा हुआ",
      scoreLabel: "स्कोर:",
      takeAgain: "फिर से शुरू करें",
      note: "यह स्कोर केवल एक स्क्रीनिंग परिणाम है; यह चिकित्सीय निदान नहीं है।",
      unavailable: "स्कोर उपलब्ध नहीं है। कृपया मूल्यांकन फिर से करें।",
      levels: {
        low: {
          label: "कम महसूस किया गया तनाव",
          msg: "आपके उत्तर PSS-10 स्कोर की निचली सीमा में हैं।"
        },
        moderate: {
          label: "मध्यम महसूस किया गया तनाव",
          msg: "आपके उत्तर PSS-10 स्कोर की मध्यम सीमा में हैं।"
        },
        high: {
          label: "अधिक महसूस किया गया तनाव",
          msg: "आपके उत्तर PSS-10 स्कोर की ऊँची सीमा में हैं।"
        }
      }
    },
    te: {
      title: "మూల్యాంకనం పూర్తైంది",
      scoreLabel: "స్కోర్:",
      takeAgain: "మళ్లీ ప్రారంభించండి",
      note: "ఈ స్కోర్ ఒక స్క్రీనింగ్ ఫలితం మాత్రమే; ఇది వైద్య నిర్ధారణ కాదు.",
      unavailable: "స్కోర్ అందుబాటులో లేదు. దయచేసి మూల్యాంకనాన్ని మళ్లీ ప్రయత్నించండి.",
      levels: {
        low: {
          label: "తక్కువగా అనిపించిన ఒత్తిడి",
          msg: "మీ సమాధానాలు PSS-10 స్కోర్‌లో తక్కువ పరిధిలో ఉన్నాయి."
        },
        moderate: {
          label: "మధ్యస్థంగా అనిపించిన ఒత్తిడి",
          msg: "మీ సమాధానాలు PSS-10 స్కోర్‌లో మధ్యస్థ పరిధిలో ఉన్నాయి."
        },
        high: {
          label: "ఎక్కువగా అనిపించిన ఒత్తిడి",
          msg: "మీ సమాధానాలు PSS-10 స్కోర్‌లో ఎక్కువ పరిధిలో ఉన్నాయి."
        }
      }
    }
  };

  const text = ui[normalizedLanguage];
  const numericScore = Number(score);

  const getStressInfo = (value) => {
    if (value <= 13) return { ...text.levels.low, tone: "low" };
    if (value <= 26) return { ...text.levels.moderate, tone: "moderate" };
    return { ...text.levels.high, tone: "high" };
  };

  const hasScore =
    score !== null &&
    score !== "" &&
    Number.isFinite(numericScore) &&
    numericScore >= 0 &&
    numericScore <= 40;
  const info = hasScore ? getStressInfo(numericScore) : null;

  return (
    <div className="card results-screen animate-fade-in">
      <div className="celebration-icon">✓</div>
      <h2 className="title">{text.title}</h2>

      <div className="score-display">
        <span className="score-label">{text.scoreLabel}</span>
        <span className="score-value">
          {hasScore ? numericScore : "—"} <small>/ 40</small>
        </span>
      </div>

      {info ? (
        <>
          <div className={`category-badge category-${info.tone}`}>{info.label}</div>
          <p className="subtitle results-message">{info.msg}</p>
        </>
      ) : (
        <p className="subtitle results-message">{text.unavailable}</p>
      )}
      <p className="hint-text">{text.note}</p>

      <button
        type="button"
        className="btn-secondary"
        onClick={() => window.location.reload()}
      >
        {text.takeAgain}
      </button>
    </div>
  );
}
