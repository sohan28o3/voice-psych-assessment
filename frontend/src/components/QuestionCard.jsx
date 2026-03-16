import React from 'react';

export default function QuestionCard({ questionText, language }) {
  const scales = {
    en: [
      { val: 0, label: 'Never' },
      { val: 1, label: 'Almost Never' },
      { val: 2, label: 'Sometimes' },
      { val: 3, label: 'Fairly Often' },
      { val: 4, label: 'Very Often' }
    ],
    hi: [
      { val: 0, label: 'कभी नहीं' },
      { val: 1, label: 'लगभग कभी नहीं' },
      { val: 2, label: 'कभी-कभी' },
      { val: 3, label: 'काफी बार' },
      { val: 4, label: 'बहुत बार' }
    ],
    ta: [
      { val: 0, label: 'ஒருபோதும் இல்லை' },
      { val: 1, label: 'அரிதாக' },
      { val: 2, label: 'சில நேரங்களில்' },
      { val: 3, label: 'அடிக்கடி' },
      { val: 4, label: 'மிக அடிக்கடி' }
    ]
  };

  const scale = scales[language] || scales.en;

  return (
    <div className="card question-card animate-slide-up">
      <p className="question-text">{questionText}</p>
      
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
