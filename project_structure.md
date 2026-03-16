# Voice-Psych Assessment Platform: Project Analysis

## Project Overview
The **Voice-Psych Assessment Platform** is a specialized psychometric evaluation tool designed to conduct the **PSS-10 (Perceived Stress Scale)** assessment. It leverages AI-driven voice interactions (TTS and STT) to make assessments more accessible and interactive, specifically targeting users in **English** and **Hindi**.

---

## Tech Stack

### Frontend
- **Framework:** React 19 (Vite-based)
- **Styling:** Vanilla CSS
- **Voice Interaction:** Web `MediaRecorder` API for audio capture
- **API Communication:** Axios

### Backend
- **Runtime:** Node.js with Express
- **Database:** PostgreSQL
- **Audio Processing:** 
    - **Multer:** Handles multipart/form-data (audio uploads).
    - **Sarvam AI API:** 
        - `bulbul:v3` for Text-to-Speech (TTS) in English/Hindi.
        - `saaras:v3` for Speech-to-Text (STT) transcription.

### Infrastructure
- **Containerization:** Docker & Docker Compose
- **Environment Management:** `dotenv` for securing API keys and DB credentials.

---

## Directory Structure
```text
.
├── backend/                # Express Server Logic
│   ├── routes/             # API Endpoints
│   │   ├── questions.js    # Fetches assessment items
│   │   ├── responses.js    # Saves user answers
│   │   └── voice.js        # Sarvam AI TTS/STT integration
│   ├── server.js           # Main entry point
│   ├── schema.sql          # Database table definitions
│   └── seed.sql            # Initial PSS-10 data (English & Hindi)
├── frontend/               # React Application
│   ├── src/
│   │   ├── App.jsx         # Main UI/UX & Assessment Flow
│   │   ├── api.js          # Centralized Axios services
│   │   └── data/           # Local static data (PSS-10 constants)
└── docker-compose.yml      # Multi-container orchestration
```

---

## Key Features & Data Flow
1. **Multi-lingual Assessment:** Users select English or Hindi. The backend serves the corresponding PSS-10 questions from the PostgreSQL `questions` table.
2. **Voice-First Interaction:** 
    - The platform "speaks" questions using **TTS**.
    - Users can respond via voice; the audio is sent to the backend, transcribed via **STT**, and then mapped to psychometric scores (0-4).
3. **Data Persistence:** 
    - **Users:** Tracks session language and creation time.
    - **Responses:** Stores unique user-question pairs with both the numeric psychometric score and the raw transcript for qualitative analysis.

---

## Database Schema Highlights
- **`users`**: `user_id`, `language`, `created_at`.
- **`questions`**: `question_id`, `instrument` (PSS-10), `q_order`, `english_text`, `hindi_text`.
- **`responses`**: `user_id`, `question_id`, `answer_int` (0-4), `answer_raw` (transcription).
