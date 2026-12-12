# Voice-Psych Assessment Platform 🎙️

A modern, IVR-style conversational psychometric evaluation tool designed to conduct the **PSS-10 (Perceived Stress Scale)** assessment entirely through voice.

---

## 🌟 Key Features

- **IVR-Style Conversational Flow:** Operates like a voice assistant, guiding the user from language selection to final results without requiring manual form input.
- **Multilingual Support:** Full assessment capability in **English**, **Hindi**, and **Telugu**.
- **Voice-First UI:**
  - **Animated Voice Indicator:** Visual feedback for listening (waveform), processing (rotating), and speaking (pulsing).
  - **Progress Tracking:** Real-time progress bar and question numbering.
  - **Dynamic Question Cards:** Displays questions and the 0-4 Likert scale in the selected language.
- **Smart NLP Parsing:**
  - Recognizes spoken numbers (0-4) and language names across multiple dialects.
  - Resolves explicit self-corrections and rejects unresolved multiple answers.
  - Uses a confidence-gated multilingual TF-IDF logistic-regression fallback for variable responses.
  - Confirmation step: "You said 2. Is that correct?" to ensure data accuracy.
  - Supports the "Repeat" command at any time.
- **Automated Scoring:** Calculates the PSS-10 score (handling reverse-coded items) and categorizes stress levels (Low, Moderate, High).

---

## 🛠️ Tech Stack

### Frontend
- **React 18 (Vite)**
- **MediaRecorder API:** For high-quality microphone capture.
- **Vanilla CSS:** Modern, minimalist design with custom keyframe animations.

### Backend
- **Node.js & Express**
- **SQLite:** Zero-configuration local storage for users, multilingual questions, and responses.
- **Sarvam AI Integration:**
  - `saaras:v3` for robust Speech-to-Text (STT).

---

## 📂 Project Structure

```text
.
├── backend/
│   ├── routes/
│   │   ├── conversation.js  # Unified IVR logic (STT -> State -> TTS)
│   │   └── responses.js     # Scoring & User management
│   ├── services/
│   │   └── conversationManager.js # State Machine & Parsing Logic
│   ├── db.js                # SQLite initialization and query adapter
│   ├── data/                # Local database (created automatically, ignored by Git)
│   ├── schema.sql           # Database table definitions
│   └── seed.sql             # PSS-10 Questions (EN, HI, TE)
├── frontend/
│   ├── src/
│   │   ├── components/      # Modular UI (Start, Question, Results, etc.)
│   │   ├── api.js           # API Communication services
│   │   ├── App.jsx          # Main Voice Loop controller
│   │   └── style.css        # AI-assistant styling & animations
└── frontend/                # React/Vite client
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 22.5 or newer (for the built-in SQLite driver)
- Sarvam AI API Key

### Backend Setup
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   npm install
   ```
2. Copy `backend/.env.example` to `backend/.env`, then configure it:
   ```env
   SARVAM_API_KEY=your_sarvam_key_here
   SQLITE_DB_PATH=data/assessment.db
   CORS_ORIGINS=http://localhost:5173
   ```
   If the frontend is hosted somewhere other than Vite's default URL, set
   `CORS_ORIGINS` to a comma-separated list of allowed origins.
3. Start the server. SQLite creates and seeds the database automatically:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```

---

## 📝 Usage

1. Click **"Start Assessment"**.
2. **Language Selection:** Choose English, Hindi, or Telugu.
3. **Answering:** Listen to the question and respond with a number from **0 to 4** (e.g., "Two" or "शून्य").
4. **Confirmation:** Select **Confirm** to save the detected answer, or **Answer Again** to retry.
5. **Repeat:** Select **Play Question** to hear the current prompt again.
6. **Results:** View your total stress score and category at the end.

---

## ⚖️ License
This project is licensed under the MIT License.

## Development checks

Run backend unit tests with `npm test` from `backend`, and build the frontend
with `npm run build` from `frontend`.

The transcript interpreter is hybrid: deterministic rules handle explicit
answers and corrections first, while a local ML model handles selected
free-form responses. Low-confidence or ambiguous responses are never forced
onto the 0-4 scale; the application asks the participant to answer again.
Run `npm run ml:evaluate` from `backend` to evaluate the packaged model.
See `ml/README.md` for training and validation details.

The default database file is `backend/data/assessment.db`. Stop the backend and
copy that file to make a backup. Set `SQLITE_DB_PATH` to use a different path.
