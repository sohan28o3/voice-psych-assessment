import React, { useMemo } from "react";

export default function ConfirmationCard({
  transcript,
  answerValue,
  language,
  onConfirm,
  onRetry,
  disabled = false
}) {
  const texts = {
    en: {
      heading: "We heard:",
      answer: "Detected answer",
      confirm: "Confirm",
      retry: "Answer Again",
      hint: "Confirm if this is correct, or record your answer again."
    },
    hi: {
      heading: "हमने सुना:",
      answer: "पहचाना गया उत्तर",
      confirm: "पुष्टि करें",
      retry: "फिर से उत्तर दें",
      hint: "यदि यह सही है तो पुष्टि करें, नहीं तो अपना उत्तर फिर से रिकॉर्ड करें।"
    },
    te: {
      heading: "మేము విన్నది:",
      answer: "గుర్తించిన సమాధానం",
      confirm: "నిర్ధారించండి",
      retry: "మళ్లీ సమాధానం చెప్పండి",
      hint: "సరైందైతే నిర్ధారించండి, లేకపోతే మళ్లీ సమాధానం చెప్పండి."
    }
  };

  const normalizedLanguage = useMemo(() => {
    const lang = String(language || "").toLowerCase().trim();
    if (lang.startsWith("hi")) return "hi";
    if (lang.startsWith("te")) return "te";
    return "en";
  }, [language]);

  const text = texts[normalizedLanguage];

  return (
    <div className="card confirmation-card animate-bounce-in">
      <h3 className="confirm-heading">{text.heading}</h3>

      <div className="transcript-box">
        <span className="transcript-text">"{transcript || ""}"</span>
      </div>

      {Number.isInteger(answerValue) && (
        <p className="hint-text">
          {text.answer}: <strong>{answerValue}</strong>
        </p>
      )}

      <div className="action-btns">
        <button
          type="button"
          className="btn-confirm"
          onClick={onConfirm}
          disabled={disabled}
        >
          <span className="icon">✔</span> {text.confirm}
        </button>

        <button
          type="button"
          className="btn-retry"
          onClick={onRetry}
          disabled={disabled}
        >
          <span className="icon">✖</span> {text.retry}
        </button>
      </div>

      <p className="hint-text">{text.hint}</p>
    </div>
  );
}
