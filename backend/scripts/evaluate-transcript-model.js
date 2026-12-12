const fs = require("node:fs");
const path = require("node:path");
const { interpretTranscript } = require("../services/transcriptInterpreter");

const csvPath = path.join(__dirname, "..", "..", "ml", "data", "transcripts.csv");
const lines = fs.readFileSync(csvPath, "utf8").trim().split(/\r?\n/).slice(1);
let correct = 0;
let accepted = 0;
let acceptedCorrect = 0;
const totals = new Map();

for (const line of lines) {
  const firstComma = line.indexOf(",");
  const secondComma = line.indexOf(",", firstComma + 1);
  const language = line.slice(0, firstComma);
  const expected = line.slice(firstComma + 1, secondComma);
  const transcript = line.slice(secondComma + 1).replace(/^"|"$/g, "").replace(/""/g, '"');
  const result = interpretTranscript(transcript, { language });
  const actual = Number.isInteger(result.answer) ? String(result.answer) : "unclear";
  if (actual === expected) correct += 1;
  if (Number.isInteger(result.answer)) {
    accepted += 1;
    if (actual === expected) acceptedCorrect += 1;
  }
  const key = `${expected}->${actual}`;
  totals.set(key, (totals.get(key) || 0) + 1);
}

const examples = lines.length;
console.log(JSON.stringify({
  examples,
  endToEndAccuracy: correct / examples,
  acceptedPredictions: accepted,
  acceptedPrecision: accepted ? acceptedCorrect / accepted : 0,
  abstained: examples - accepted,
  outcomes: Object.fromEntries([...totals].sort())
}, null, 2));
