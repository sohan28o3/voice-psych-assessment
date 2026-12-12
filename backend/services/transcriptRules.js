const INDIC_DIGIT_MAP = Object.freeze({
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4",
  "౦": "0", "౧": "1", "౨": "2", "౩": "3", "౪": "4"
});

const PHRASE_ANSWERS = Object.freeze([
  { value: 4, terms: ["very often", "बहुत बार", "बहुत अक्सर", "bahut baar", "bahut bar", "bahut aksar", "చాలా తరచుగా", "chaala tarachuga", "chala tarachuga"] },
  { value: 1, terms: ["almost never", "लगभग कभी नहीं", "बहुत कम", "lagbhag kabhi nahi", "bahut kam", "దాదాపు ఎప్పుడూ కాదు", "dadapu eppudu kaadu", "dadapu eppudu kadu"] },
  { value: 3, terms: ["fairly often", "काफी बार", "अक्सर", "kaafi baar", "kafi baar", "kafi bar", "aksar", "తరచుగా", "tarachuga"] },
  { value: 2, terms: ["sometimes", "कभी कभी", "कभी-कभी", "kabhi kabhi", "కొన్నిసార్లు", "konnisarlu"] },
  { value: 0, terms: ["never", "कभी नहीं", "कभी भी नहीं", "एक भी बार नहीं", "kabhi nahi", "kabhi bhi nahi", "ek bhi baar nahi", "ek bhi bar nahi", "ఎప్పుడూ కాదు", "ఒక్కసారి కూడా లేదు", "eppudu kaadu", "eppudu kadu", "okkasari kuda ledu"] }
]);

const TOKEN_ANSWERS = new Map([
  ["zero", 0], ["शून्य", 0], ["जीरो", 0], ["shunya", 0], ["సున్నా", 0], ["sunna", 0], ["sunnā", 0], ["సునా", 0],
  ["one", 1], ["एक", 1], ["ek", 1], ["ఒకటి", 1], ["okati", 1],
  ["two", 2], ["दो", 2], ["do", 2], ["రెండు", 2], ["rendu", 2],
  ["three", 3], ["तीन", 3], ["teen", 3], ["మూడు", 3], ["moodu", 3], ["mudu", 3],
  ["four", 4], ["चार", 4], ["chaar", 4], ["char", 4], ["నాలుగు", 4], ["nalugu", 4], ["naalugu", 4]
]);

function normalizeTranscript(transcript = "") {
  return String(transcript)
    .toLowerCase()
    .replace(/[०१२३४౦౧౨౩౪]/g, (char) => INDIC_DIGIT_MAP[char] || char)
    .replace(/[.,!?;:।]/g, " ")
    .replace(/[-–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseNumber(transcript = "") {
  const normalized = normalizeTranscript(transcript);
  if (!normalized) return null;

  const digitMatch = normalized.match(/(?:^|\s)([0-4])(?:\s|$)/);
  if (digitMatch) return Number(digitMatch[1]);

  for (const entry of PHRASE_ANSWERS) {
    if (entry.terms.some((term) => normalized.includes(term))) return entry.value;
  }

  for (const token of normalized.split(" ")) {
    if (TOKEN_ANSWERS.has(token)) return TOKEN_ANSWERS.get(token);
  }
  return null;
}

function extractExplicitValues(transcript = "") {
  const normalized = normalizeTranscript(transcript);
  const values = [];
  for (const match of normalized.matchAll(/(?:^|\s)([0-4])(?=\s|$)/g)) {
    values.push(Number(match[1]));
  }
  for (const token of normalized.split(" ")) {
    if (TOKEN_ANSWERS.has(token)) values.push(TOKEN_ANSWERS.get(token));
  }
  return [...new Set(values)];
}

function isRepeatCommand(transcript = "") {
  const normalized = normalizeTranscript(transcript);
  return [
    "repeat", "again", "दोबारा", "फिर से", "फिरसे", "पुनः", "dobara",
    "phir se", "fir se", "మళ్లీ", "మరొకసారి", "malli", "marokasari"
  ].some((term) => normalized.includes(term));
}

module.exports = {
  extractExplicitValues,
  isRepeatCommand,
  normalizeTranscript,
  parseNumber
};
