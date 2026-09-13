import React from "react";

function normalizeLanguage(value) {
  const lang = String(value || "").toLowerCase().trim();
  if (lang.startsWith("hi")) return "hi";
  if (lang.startsWith("te")) return "te";
  return "en";
}

export default function ProgressBar({ current, total, language = "en" }) {
  const safeCurrent = Math.min(Math.max(Number(current) || 1, 1), total);
  const percentage = (safeCurrent / total) * 100;
  const lang = normalizeLanguage(language);

  const labels = {
    en: `Question ${safeCurrent} of ${total}`,
    hi: `प्रश्न ${safeCurrent} / ${total}`,
    te: `ప్రశ్న ${safeCurrent} / ${total}`
  };

  return (
    <div className="progress-container">
      <div className="progress-text">
        <span>{labels[lang]}</span>
        <span>{Math.round(percentage)}%</span>
      </div>
      <div className="progress-bar-bg">
        <div className="progress-bar-fill" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
