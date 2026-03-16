import React from 'react';

export default function ConfirmationCard({ transcript, language }) {
  const texts = {
    en: { heading: "You said:", confirm: "Confirm", retry: "Answer Again" },
    hi: { heading: "आपने कहा:", confirm: "पुष्टि करें", retry: "फिर से बोलें" },
    ta: { heading: "நீங்கள் சொன்னீர்கள்:", confirm: "உறுதிப்படுத்து", retry: "மீண்டும் பதில்" }
  };

  const text = texts[language] || texts.en;

  return (
    <div className="card confirmation-card animate-bounce-in">
      <h3 className="confirm-heading">{text.heading}</h3>
      <div className="transcript-box">
        <span className="transcript-text">"{transcript}"</span>
      </div>
      <div className="action-btns">
        <button className="btn-confirm">
          <span className="icon">✔</span> {text.confirm}
        </button>
        <button className="btn-retry">
          <span className="icon">✖</span> {text.retry}
        </button>
      </div>
      <p className="hint-text">You can also say "Yes" or "No"</p>
    </div>
  );
}
