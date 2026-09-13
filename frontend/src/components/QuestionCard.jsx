import React from "react";

function normalizeLanguage(value) {
  const lang = String(value || "").toLowerCase().trim();
  if (lang.startsWith("hi")) return "hi";
  if (lang.startsWith("te")) return "te";
  return "en";
}

export default function QuestionCard({
  questionText,
  language,
  onPlayQuestion,
  isPlaying = false,
  disabled = false
}) {
  const scales = {
    en: [
      { val: 0, label: "Never" },
      { val: 1, label: "Almost Never" },
      { val: 2, label: "Sometimes" },
      { val: 3, label: "Fairly Often" },
      { val: 4, label: "Very Often" }
    ],
    hi: [
      { val: 0, label: "कभी नहीं" },
      { val: 1, label: "लगभग कभी नहीं" },
      { val: 2, label: "कभी-कभी" },
      { val: 3, label: "काफी बार" },
      { val: 4, label: "बहुत बार" }
    ],
    te: [
      { val: 0, label: "ఎప్పుడూ కాదు" },
      { val: 1, label: "దాదాపు ఎప్పుడూ కాదు" },
      { val: 2, label: "కొన్నిసార్లు" },
      { val: 3, label: "తరచుగా" },
      { val: 4, label: "చాలా తరచుగా" }
    ]
  };

  const labels = {
    en: {
      playing: "Playing question...",
      replay: "Play Question Again"
    },
    hi: {
      playing: "प्रश्न चल रहा है...",
      replay: "प्रश्न फिर से चलाएँ"
    },
    te: {
      playing: "ప్రశ్న ప్లే అవుతోంది...",
      replay: "ప్రశ్నను మళ్లీ ప్లే చేయండి"
    }
  };

  const normalizedLanguage = normalizeLanguage(language);
  const scale = scales[normalizedLanguage];
  const playLabel = isPlaying
    ? labels[normalizedLanguage].playing
    : labels[normalizedLanguage].replay;

  return (
    <div className="card question-card animate-slide-up">
      <p className="question-text">{questionText}</p>

      <button
        type="button"
        className="btn-audio"
        onClick={onPlayQuestion}
        disabled={disabled || isPlaying}
      >
        <span aria-hidden="true">▶</span> {playLabel}
      </button>

      <div className="scale-container">
        {scale.map((item) => (
          <div key={item.val} className="scale-pill">
            <span className="scale-num">{item.val}</span>
            <span className="scale-label">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
