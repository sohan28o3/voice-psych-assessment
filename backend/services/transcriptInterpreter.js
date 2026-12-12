const {
  extractExplicitValues,
  normalizeTranscript,
  parseNumber
} = require("./transcriptRules");
const { predictTranscript } = require("./transcriptModel");

const CORRECTION_MARKERS = Object.freeze([
  "final answer is", "my final answer", "actually", "make that", "i choose",
  "i will choose", "i'll choose", "go with", "no sorry", "sorry",
  "अंतिम उत्तर", "असल में", "वास्तव में", "माफ कीजिए", "माफ़ कीजिए",
  "final jawab", "asal mein", "maaf kijiye",
  "చివరి సమాధానం", "నిజానికి", "క్షమించండి", "chivari samadhanam", "nijaaniki"
]);

const UNCERTAINTY_MARKERS = Object.freeze([
  "not sure", "do not know", "don't know", "cannot decide", "can't decide",
  "it depends", "did not understand", "don't understand", "rather not answer",
  "no single answer", "one answer or another", "मुझे पता नहीं", "तय नहीं कर",
  "समझ नहीं आया", "जवाब नहीं देना", "mujhe pata nahi", "tay nahi kar",
  "నాకు తెలియదు", "నిర్ణయించలేను", "అర్థం కాలేదు", "సమాధానం చెప్పలేను",
  "naku teliyadu", "nirnayinchalenu"
]);

function segmentAfterLastCorrection(normalized) {
  let finalIndex = -1;
  let finalLength = 0;
  for (const marker of CORRECTION_MARKERS) {
    const index = normalized.lastIndexOf(marker);
    if (index > finalIndex) {
      finalIndex = index;
      finalLength = marker.length;
    }
  }
  return finalIndex >= 0 ? normalized.slice(finalIndex + finalLength).trim() : null;
}

function interpretTranscript(transcript, { language = "en", predict = predictTranscript } = {}) {
  const normalized = normalizeTranscript(transcript);
  if (!normalized) {
    return { answer: null, status: "unclear", source: "empty", confidence: 0 };
  }

  const correctedSegment = segmentAfterLastCorrection(normalized);
  if (correctedSegment) {
    const correctedValues = extractExplicitValues(correctedSegment);
    if (correctedValues.length === 1) {
      return { answer: correctedValues[0], status: "accepted", source: "correction-rule", confidence: 1 };
    }
    const correctedPhrase = parseNumber(correctedSegment);
    if (Number.isInteger(correctedPhrase)) {
      return { answer: correctedPhrase, status: "accepted", source: "correction-rule", confidence: 1 };
    }
  }

  if (UNCERTAINTY_MARKERS.some((marker) => normalized.includes(marker))) {
    return { answer: null, status: "unclear", source: "uncertainty-rule", confidence: 1 };
  }

  const explicitValues = extractExplicitValues(normalized);
  if (explicitValues.length > 1) {
    return { answer: null, status: "ambiguous", source: "ambiguity-rule", confidence: 1 };
  }

  // Prevent the Hindi transliteration "do" from turning common English
  // uncertainty statements such as "I do not know" into the value 2.
  const englishDoFalsePositive =
    language === "en" &&
    /\b(?:i\s+)?do\s+(?:not|n't)\b/.test(normalized) &&
    !/(?:^|\s)[0-4](?:\s|$)/.test(normalized);

  const ruleAnswer = englishDoFalsePositive ? null : parseNumber(normalized);
  if (Number.isInteger(ruleAnswer)) {
    return { answer: ruleAnswer, status: "accepted", source: "legacy-rule", confidence: 1 };
  }

  const prediction = predict(normalized, language);
  if (prediction.accepted && /^[0-4]$/.test(prediction.label)) {
    return {
      answer: Number(prediction.label),
      status: "accepted",
      source: "ml",
      confidence: prediction.confidence,
      margin: prediction.margin
    };
  }

  return {
    answer: null,
    status: prediction.label === "unclear" ? "unclear" : "low-confidence",
    source: prediction.available ? "ml" : "rules-only-fallback",
    confidence: prediction.confidence || 0,
    margin: prediction.margin || 0
  };
}

module.exports = { interpretTranscript, segmentAfterLastCorrection };
