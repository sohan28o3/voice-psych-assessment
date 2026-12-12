const fs = require("node:fs");
const path = require("node:path");
const { normalizeTranscript } = require("./transcriptRules");

const DEFAULT_MODEL_PATH = path.join(__dirname, "..", "models", "transcript-intent-model.json");

function loadModel(modelPath = DEFAULT_MODEL_PATH) {
  try {
    const model = JSON.parse(fs.readFileSync(modelPath, "utf8"));
    if (!Array.isArray(model.classes) || !Array.isArray(model.vocabulary)) return null;
    model.featureIndex = new Map(model.vocabulary.map((feature, index) => [feature, index]));
    return model;
  } catch {
    return null;
  }
}

const defaultModel = loadModel();

function extractFeatures(transcript) {
  const normalized = normalizeTranscript(transcript);
  const words = normalized.split(" ").filter(Boolean);
  const features = [];
  for (const word of words) features.push(`w:${word}`);
  for (let index = 0; index < words.length - 1; index += 1) {
    features.push(`w2:${words[index]}_${words[index + 1]}`);
  }
  const characters = Array.from(`  ${normalized}  `);
  for (const size of [3, 4, 5]) {
    for (let index = 0; index <= characters.length - size; index += 1) {
      features.push(`c${size}:${characters.slice(index, index + size).join("")}`);
    }
  }
  return features;
}

function predictTranscript(transcript, language = "en", model = defaultModel) {
  if (!model) return { available: false, accepted: false, label: "unclear", confidence: 0, margin: 0 };

  const counts = new Map();
  for (const feature of extractFeatures(transcript)) {
    const index = model.featureIndex.get(feature);
    if (index !== undefined) counts.set(index, (counts.get(index) || 0) + 1);
  }
  if (counts.size === 0) {
    return { available: true, accepted: false, label: "unclear", confidence: 0, margin: 0 };
  }

  const vector = new Map();
  let squaredNorm = 0;
  for (const [index, count] of counts) {
    const value = (1 + Math.log(count)) * model.idf[index];
    vector.set(index, value);
    squaredNorm += value * value;
  }
  const norm = Math.sqrt(squaredNorm) || 1;
  const scores = model.classes.map((_, classIndex) => {
    let score = model.intercept[classIndex];
    for (const [index, value] of vector) {
      score += model.weights[classIndex][index] * (value / norm);
    }
    return score;
  });
  const maximum = Math.max(...scores);
  const exponentials = scores.map((score) => Math.exp(score - maximum));
  const total = exponentials.reduce((sum, value) => sum + value, 0);
  const probabilities = exponentials.map((value) => value / total);
  const ranked = probabilities
    .map((probability, index) => ({ label: model.classes[index], probability }))
    .sort((left, right) => right.probability - left.probability);
  const confidence = ranked[0].probability;
  const margin = confidence - ranked[1].probability;
  const limits = model.acceptance || {};
  const accepted =
    ranked[0].label !== "unclear" &&
    confidence >= (limits.minimumProbability ?? 0.5) &&
    margin >= (limits.minimumMargin ?? 0.1);

  return {
    available: true,
    accepted,
    label: ranked[0].label,
    confidence,
    margin,
    probabilities: Object.fromEntries(ranked.map((item) => [item.label, item.probability]))
  };
}

module.exports = { extractFeatures, loadModel, predictTranscript };
