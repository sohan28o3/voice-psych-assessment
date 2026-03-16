# Voice-Psych Assessment Platform 🎙️

A modern, IVR-style conversational psychometric evaluation tool designed to conduct the **PSS-10 (Perceived Stress Scale)** assessment entirely through voice.

---

## 🌟 Key Features

- **IVR-Style Conversational Flow:** Operates like a voice assistant, guiding the user from language selection to final results without requiring manual form input.
- **Multilingual Support:** Full assessment capability in **English**, **Hindi**, and **Tamil**.
- **Voice-First UI:**
  - **Animated Voice Indicator:** Visual feedback for listening (waveform), processing (rotating), and speaking (pulsing).
  - **Progress Tracking:** Real-time progress bar and question numbering.
  - **Dynamic Question Cards:** Displays questions and the 0-4 Likert scale in the selected language.
- **Smart NLP Parsing:**
  - Recognizes spoken numbers (0-4) and language names across multiple dialects.
  - Confirmation step: "You said 2. Is that correct?" to ensure data accuracy.
  - Supports the "Repeat" command at any time.
- **Automated Scoring:** Calculates the PSS-10 score (handling reverse-coded items) and categorizes stress levels (Low, Moderate, High).

---

## 🛠️ Tech Stack

### Frontend
- **React 19 (Vite)**
- **MediaRecorder API:** For high-quality microphone capture.
- **Vanilla CSS:** Modern, minimalist design with custom keyframe animations.

### Backend
- **Node.js & Express**
- **PostgreSQL:** Relational storage for users, multilingual questions, and responses.
- **Sarvam AI Integration:**
  - `bulbul:v3` for high-quality Text-to-Speech (TTS).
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
│   ├── db.js                # Database connection pool
│   ├── schema.sql           # Database table definitions
│   └── seed.sql             # PSS-10 Questions (EN, HI, TA)
├── frontend/
│   ├── src/
│   │   ├── components/      # Modular UI (Start, Question, Results, etc.)
│   │   ├── api.js           # API Communication services
│   │   ├── App.jsx          # Main Voice Loop controller
│   │   └── style.css        # AI-assistant styling & animations
└── docker-compose.yml       # Multi-container setup
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL
- Sarvam AI API Key

### Backend Setup
1. Navigate to the `backend` folder:
   ```bash
   cd backend
   npm install
   ```
2. Create a `.env` file in the `backend` directory:
   ```env
   SARVAM_API_KEY=your_sarvam_key_here
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_NAME=psydb
   DB_HOST=localhost
   DB_PORT=5432
   ```
3. Initialize the database:
   ```bash
   psql -U your_user -d psydb -f schema.sql
   psql -U your_user -d psydb -f seed.sql
   ```
4. Start the server:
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
2. **Language Selection:** Say "English", "Hindi", or "Tamil" when prompted.
3. **Answering:** Listen to the question and respond with a number from **0 to 4** (e.g., "Two" or "शून्य").
4. **Confirmation:** Say **"Yes"** to confirm your answer or **"No"** to try that question again.
5. **Repeat:** Say **"Repeat"** at any time to hear the current prompt again.
6. **Results:** View your total stress score and category at the end.

---

## ⚖️ License
This project is licensed under the MIT License.
