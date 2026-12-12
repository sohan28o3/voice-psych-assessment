export const SUPPORTED_LANGUAGES = Object.freeze(["en", "hi", "te"]);

export function normalizeLanguage(value) {
  const language = String(value || "").toLowerCase().trim();
  return SUPPORTED_LANGUAGES.find((code) => language.startsWith(code)) || "en";
}
