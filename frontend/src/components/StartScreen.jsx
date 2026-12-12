import React from 'react';

export default function StartScreen({ onStart }) {
  return (
    <div className="card start-screen animate-fade-in">
      <div className="mic-illustration">
        <svg viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
          <line x1="12" y1="19" x2="12" y2="23"></line>
          <line x1="8" y1="23" x2="16" y2="23"></line>
        </svg>
      </div>
      <h1 className="title">Voice Stress Assessment</h1>
      <p className="subtitle">A voice-based evaluation using the PSS-10 scale.</p>
      <button type="button" className="btn-primary" onClick={onStart}>
        Start Assessment
      </button>
      <p className="hint-text">You will respond using your voice.</p>
      <a className="dashboard-entry-link" href="/dashboard">View assessment dashboard →</a>
    </div>
  );
}
