# Transcript Interpretation Model

The application uses a hybrid transcript interpreter:

1. Explicit corrections such as `two, actually three` are resolved first.
2. Multiple unresolved values such as `two or three` are rejected.
3. The original multilingual numeric and frequency rules are applied.
4. A local TF-IDF multinomial logistic-regression model handles remaining
   free-form responses.
5. Predictions below the configured probability or margin thresholds are
   rejected and the participant is asked to answer again.

The model has six classes: `0`, `1`, `2`, `3`, `4`, and `unclear`. It uses word
unigrams, word bigrams, and character 3-5 grams. Training runs offline; the
Node.js backend performs inference from the exported JSON file without Python
or an additional network service.

## Files

- `data/transcripts.csv`: reviewed bootstrap examples in English, Hindi,
  Telugu, and common Romanized forms.
- `train_model.py`: deterministic training, evaluation, and JSON export.
- `evaluation.json`: held-out bootstrap evaluation results.
- `../backend/models/transcript-intent-model.json`: deployable model artifact.

## Retraining

Use Python 3 with the dependency in `requirements.txt`:

```bash
python -m pip install -r ml/requirements.txt
python ml/train_model.py
```

Then verify the complete Node interpretation pipeline:

```bash
cd backend
npm run ml:evaluate
npm test
```

## Validation limitation

The included corpus is a bootstrap dataset with deterministic sentence-level
augmentation. Its evaluation verifies the implementation and provides an
initial comparison, but it is not evidence of clinical or population-level
validity. Before production use, retrain and evaluate with consented,
anonymized transcripts from representative speakers, accents, devices, noise
conditions, and all supported languages. Split evaluation data by participant
to prevent speaker leakage.
