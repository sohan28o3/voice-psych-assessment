import React from "react";

export default function LanguageSelection({
  selectedLanguage,
  onSelectLanguage,
  disabled = false
}) {
  const languages = [
    { code: "en", name: "English", native: "English" },
    { code: "hi", name: "Hindi", native: "हिंदी" },
    { code: "te", name: "Telugu", native: "తెలుగు" }
  ];

  const ui = {
    en: {
      title: "Choose your language",
      subtitle: "Select English, Hindi, or Telugu."
    },
    hi: {
      title: "अपनी भाषा चुनें",
      subtitle: "English, हिंदी या తెలుగు चुनें।"
    },
    te: {
      title: "మీ భాషను ఎంచుకోండి",
      subtitle: "English, हिंदी లేదా తెలుగు ఎంచుకోండి."
    }
  };

  const text = ui[selectedLanguage] || ui.en;

  return (
    <div className="card language-selection animate-fade-in">
      <h2 className="section-title">{text.title}</h2>
      <p className="subtitle">{text.subtitle}</p>

      <div className="language-grid">
        {languages.map((lang) => (
          <button
            type="button"
            key={lang.code}
            className={`lang-card ${selectedLanguage === lang.code ? "active" : ""}`}
            onClick={() => onSelectLanguage(lang.code)}
            disabled={disabled}
          >
            <span className="lang-native">{lang.native}</span>
            <span className="lang-name">{lang.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
