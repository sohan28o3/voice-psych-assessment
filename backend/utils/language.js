const SUPPORTED_LANGUAGES = Object.freeze(["en", "hi", "te"]);

function normalizeLanguage(value) {
  const language = String(value || "").toLowerCase().trim();
  return SUPPORTED_LANGUAGES.find((code) => language.startsWith(code)) || "en";
}

function toSarvamLanguageCode(value) {
  return `${normalizeLanguage(value)}-IN`;
}

function getQuestionTextColumn(value) {
  const language = normalizeLanguage(value);
  if (language === "hi") return "hindi_text";
  if (language === "te") return "telugu_text";
  return "english_text";
}

module.exports = {
  SUPPORTED_LANGUAGES,
  getQuestionTextColumn,
  normalizeLanguage,
  toSarvamLanguageCode
};
