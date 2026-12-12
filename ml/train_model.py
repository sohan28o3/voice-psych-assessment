"""Train and export the lightweight transcript classifier.

The live Node.js application does not require Python. This script produces a
JSON model containing a TF-IDF vocabulary and multinomial logistic-regression
weights that the backend evaluates locally.
"""

import csv
import json
import math
import random
import re
import unicodedata
from collections import Counter
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "ml" / "data" / "transcripts.csv"
MODEL_PATH = ROOT / "backend" / "models" / "transcript-intent-model.json"
METRICS_PATH = ROOT / "ml" / "evaluation.json"
CLASSES = ["0", "1", "2", "3", "4", "unclear"]
SEED = 20261026


def normalize(text):
    text = unicodedata.normalize("NFKC", str(text)).lower()
    text = re.sub(r"[.,!?;:।]", " ", text)
    text = re.sub(r"[-–—]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def features(text):
    text = normalize(text)
    padded = f"  {text}  "
    result = []
    words = text.split()
    result.extend(f"w:{word}" for word in words)
    result.extend(f"w2:{words[i]}_{words[i + 1]}" for i in range(len(words) - 1))
    for size in (3, 4, 5):
        result.extend(f"c{size}:{padded[i:i + size]}" for i in range(len(padded) - size + 1))
    return result


def load_rows():
    with DATA_PATH.open("r", encoding="utf-8-sig", newline="") as source:
        base_rows = list(csv.DictReader(source))
    wrappers = {
        "en": ["{}", "I would say {}", "for me {}", "{} during the last month", "my response would be {}"],
        "hi": ["{}", "मेरा जवाब है {}", "मेरे लिए {}", "{} पिछले महीने", "main kahunga {}"],
        "te": ["{}", "నా సమాధానం {}", "నాకు {}", "{} గత నెలలో", "naa samadhanam {}"],
    }
    augmented = []
    for row in base_rows:
        for template in wrappers[row["language"]]:
            augmented.append({**row, "text": template.format(row["text"])})
    return augmented, len(base_rows)


def stratified_split(rows, fraction=0.2):
    rng = random.Random(SEED)
    by_class = {label: [] for label in CLASSES}
    for row in rows:
        by_class[row["label"]].append(row)
    train, test = [], []
    for label in CLASSES:
        group = by_class[label]
        rng.shuffle(group)
        count = max(2, round(len(group) * fraction))
        test.extend(group[:count])
        train.extend(group[count:])
    rng.shuffle(train)
    rng.shuffle(test)
    return train, test


def build_matrix(rows, vocabulary=None, idf=None):
    documents = [Counter(features(row["text"])) for row in rows]
    if vocabulary is None:
        document_frequency = Counter()
        for document in documents:
            document_frequency.update(document.keys())
        selected = sorted(
            document_frequency.items(),
            key=lambda item: (-item[1], item[0]),
        )[:4000]
        vocabulary = {feature: index for index, (feature, _) in enumerate(selected)}
        idf = np.ones(len(vocabulary), dtype=np.float64)
        for feature, index in vocabulary.items():
            df = document_frequency[feature]
            idf[index] = math.log((1 + len(rows)) / (1 + df)) + 1

    matrix = np.zeros((len(rows), len(vocabulary)), dtype=np.float64)
    for row_index, document in enumerate(documents):
        for feature, count in document.items():
            index = vocabulary.get(feature)
            if index is not None:
                matrix[row_index, index] = (1 + math.log(count)) * idf[index]
        norm = np.linalg.norm(matrix[row_index])
        if norm:
            matrix[row_index] /= norm
    return matrix, vocabulary, idf


def softmax(values):
    values = values - values.max(axis=1, keepdims=True)
    exp = np.exp(values)
    return exp / exp.sum(axis=1, keepdims=True)


def train_logistic_regression(x, y, epochs=2200, learning_rate=0.5, regularization=0.0005):
    rng = np.random.default_rng(SEED)
    weights = rng.normal(0, 0.01, (len(CLASSES), x.shape[1]))
    intercept = np.zeros(len(CLASSES), dtype=np.float64)
    targets = np.eye(len(CLASSES))[y]
    for epoch in range(epochs):
        probabilities = softmax(x @ weights.T + intercept)
        error = probabilities - targets
        gradient_w = error.T @ x / len(x) + regularization * weights
        gradient_b = error.mean(axis=0)
        rate = learning_rate / (1 + epoch / 700)
        weights -= rate * gradient_w
        intercept -= rate * gradient_b
    return weights, intercept


def evaluate(rows, probabilities):
    predicted = probabilities.argmax(axis=1)
    expected = np.array([CLASSES.index(row["label"]) for row in rows])
    confusion = np.zeros((len(CLASSES), len(CLASSES)), dtype=int)
    for actual, guess in zip(expected, predicted):
        confusion[actual, guess] += 1
    per_class = {}
    for index, label in enumerate(CLASSES):
        tp = confusion[index, index]
        precision_denominator = confusion[:, index].sum()
        recall_denominator = confusion[index, :].sum()
        per_class[label] = {
            "precision": round(float(tp / precision_denominator), 4) if precision_denominator else 0,
            "recall": round(float(tp / recall_denominator), 4) if recall_denominator else 0,
            "support": int(recall_denominator),
        }
    ranked = np.argsort(probabilities, axis=1)[:, ::-1]
    accepted = []
    final_predictions = []
    for row_index, order in enumerate(ranked):
        first, second = order[0], order[1]
        confidence = probabilities[row_index, first]
        margin = confidence - probabilities[row_index, second]
        is_accepted = CLASSES[first] != "unclear" and confidence >= 0.5 and margin >= 0.1
        accepted.append(is_accepted)
        final_predictions.append(first if is_accepted else CLASSES.index("unclear"))
    accepted_count = sum(accepted)
    accepted_correct = sum(
        1 for index, is_accepted in enumerate(accepted)
        if is_accepted and predicted[index] == expected[index]
    )
    final_predictions = np.array(final_predictions)
    return {
        "accuracy": round(float((predicted == expected).mean()), 4),
        "safePipelineAccuracy": round(float((final_predictions == expected).mean()), 4),
        "acceptedCoverage": round(float(accepted_count / len(rows)), 4),
        "acceptedPrecision": round(float(accepted_correct / accepted_count), 4) if accepted_count else None,
        "testExamples": len(rows),
        "perClass": per_class,
        "confusionMatrix": confusion.tolist(),
    }


def main():
    rows, base_example_count = load_rows()
    train_rows, test_rows = stratified_split(rows)
    x_train, vocabulary, idf = build_matrix(train_rows)
    x_test, _, _ = build_matrix(test_rows, vocabulary, idf)
    y_train = np.array([CLASSES.index(row["label"]) for row in train_rows])
    weights, intercept = train_logistic_regression(x_train, y_train)
    metrics = evaluate(test_rows, softmax(x_test @ weights.T + intercept))
    metrics.update({
        "datasetExamples": len(rows),
        "baseExamples": base_example_count,
        "trainingExamples": len(train_rows),
        "seed": SEED,
        "note": "Evaluation includes deterministic sentence-level augmentation of a bootstrap corpus; representative real-user transcripts are still required.",
    })

    # Evaluation uses a held-out split. The deployable artifact is then fitted
    # on the complete bootstrap corpus so none of the reviewed examples are
    # discarded from the final model.
    x_full, full_vocabulary, full_idf = build_matrix(rows)
    y_full = np.array([CLASSES.index(row["label"]) for row in rows])
    full_weights, full_intercept = train_logistic_regression(x_full, y_full)

    ordered_vocabulary = [None] * len(full_vocabulary)
    for feature, index in full_vocabulary.items():
        ordered_vocabulary[index] = feature
    model = {
        "version": 1,
        "type": "tfidf_multinomial_logistic_regression",
        "classes": CLASSES,
        "vocabulary": ordered_vocabulary,
        "idf": np.round(full_idf, 8).tolist(),
        "weights": np.round(full_weights, 8).tolist(),
        "intercept": np.round(full_intercept, 8).tolist(),
        "acceptance": {"minimumProbability": 0.5, "minimumMargin": 0.1},
        "training": {"examples": len(rows), "seed": SEED},
    }
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    MODEL_PATH.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    METRICS_PATH.write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
