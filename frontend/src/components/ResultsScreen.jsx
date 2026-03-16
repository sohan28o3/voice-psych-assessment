import React from 'react';

export default function ResultsScreen({ score }) {
  const getStressInfo = (s) => {
    if (s <= 13) return { label: 'Low Stress', color: '#22C55E', msg: 'You seem to be managing your stress well.' };
    if (s <= 26) return { label: 'Moderate Stress', color: '#F59E0B', msg: 'You are experiencing some stress. Consider mindfulness practices.' };
    return { label: 'High Stress', color: '#EF4444', msg: 'Your stress levels are high. It might be helpful to talk to a professional.' };
  };

  const info = getStressInfo(score);

  return (
    <div className="card results-screen animate-fade-in">
      <div className="celebration-icon">🎉</div>
      <h2 className="title">Assessment Complete</h2>
      
      <div className="score-display">
        <span className="score-label">Score:</span>
        <span className="score-value">{score} <small>/ 40</small></span>
      </div>

      <div className="category-badge" style={{ backgroundColor: `${info.color}20`, color: info.color }}>
        {info.label}
      </div>

      <p className="subtitle">{info.msg}</p>

      <button className="btn-secondary" onClick={() => window.location.reload()}>
        Take Again
      </button>
    </div>
  );
}
