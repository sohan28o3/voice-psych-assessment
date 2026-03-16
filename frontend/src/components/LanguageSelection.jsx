import React from 'react';

export default function LanguageSelection({ selectedLanguage }) {
  const languages = [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'hi', name: 'Hindi', native: 'हिंदी' },
    { code: 'ta', name: 'Tamil', native: 'தமிழ்' }
  ];

  return (
    <div className="card language-selection animate-fade-in">
      <h2 className="section-title">Choose your language</h2>
      <p className="subtitle">You can say English, Hindi, or Tamil.</p>
      <div className="language-grid">
        {languages.map((lang) => (
          <div 
            key={lang.code} 
            className={`lang-card ${selectedLanguage === lang.code ? 'active' : ''}`}
          >
            <span className="lang-native">{lang.native}</span>
            <span className="lang-name">{lang.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
