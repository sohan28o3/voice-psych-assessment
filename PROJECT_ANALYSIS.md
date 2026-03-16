# Voice-Psych Assessment Platform: Project Analysis

## Project Overview
The **Voice-Psych Assessment Platform** is an IVR-style conversational psychometric evaluation tool. It conducts the **PSS-10 (Perceived Stress Scale)** assessment using a voice-first interface. The system manages a full conversation flow—from language selection to final scoring—using AI-driven Text-to-Speech (TTS) and Speech-to-Text (STT).

---

## Tech Stack

### Frontend
- **Framework:** React 19 (Vite)
- **State Management:** Functional components with Hooks (`useRef`, `useState`) and a backend-driven state machine.
- **UI/UX:** Modern minimalist Design with Vanilla CSS animations (pulsing rings, waveforms).
- **Voice Interaction:** Web `MediaRecorder` API for hands-free audio capture.
- **API Communication:** Fetch API.

### Backend
- **Runtime:** Node.js with Express.
- **Session Management:** In-memory state machine tracking `START`, `LANGUAGE_SELECTION`, `ASK_QUESTION`, `WAITING_FOR_ANSWER`, `CONFIRM_ANSWER`, and `COMPLETE` states.
- **Database:** PostgreSQL (Stores users, multilingual questions, and confirmed responses).
- **Audio Processing:** 
    - **Multer:** Handles audio uploads.
    - **Sarvam AI API:** 
        - `bulbul:v3` for TTS in English, Hindi, and Tamil.
        - `saaras:v3` for STT transcription.

---

## Directory Structure
```text
.
├── backend/                # Express Server Logic
│   ├── routes/
│   │   ├── conversation.js # Unified IVR entry point (STT -> State -> TTS)
│   │   ├── questions.js    # Question retrieval
│   │   ├── responses.js    # Scoring and user management
│   │   └── voice.js        # Legacy standalone voice routes
│   ├── services/
│   │   └── conversationManager.js # Core State Machine & NLP Logic
│   ├── server.js           # Server entry point
│   ├── db.js               # Postgres connection pool
│   ├── schema.sql          # DB Schema (Includes Tamil support)
│   └── seed.sql            # PSS-10 data (EN, HI, TA)
├── frontend/               # React Application
│   ├── src/
│   │   ├── components/     # Reusable UI Components
│   │   │   ├── StartScreen.jsx
│   │   │   ├── LanguageSelection.jsx
│   │   │   ├── QuestionCard.jsx
│   │   │   ├── ConfirmationCard.jsx
│   │   │   ├── VoiceIndicator.jsx
│   │   │   ├── ProgressBar.jsx
│   │   │   └── ResultsScreen.jsx
│   │   ├── App.jsx         # Main Voice Loop & State Mapping
│   │   ├── api.js          # Centralized API services
│   │   └── style.css       # Modern AI-assistant styling & animations
└── PROJECT_ANALYSIS.md      # This file
```

---

## Key Features & Conversation Flow
1. **IVR-Style Onboarding:** Greets user and detects language (English, Hindi, Tamil) via voice.
2. **Dynamic Scale Explanation:** Explains the 0-4 Likert scale in the chosen language.
3. **Voice-First Assessment:** 
    - System speaks the question (TTS).
    - User speaks an answer (0-4 or "Zero"-"Four").
    - System confirms: "You said 2. Is that correct?".
4. **Natural Commands:** Supports "Repeat" to hear a question again and "Yes/No" for confirmations.
5. **Visual Feedback:** A pulsing "Voice Indicator" shows when the system is listening, processing, or speaking.
6. **Automatic Progress:** UI updates a progress bar and question cards as the user moves through the 10 questions.

---

## Database Schema Highlights
- **`users`**: `user_id`, `language`, `created_at`.
- **`questions`**: `english_text`, `hindi_text`, `tamil_text`.
- **`responses`**: `user_id`, `question_id`, `answer_int` (0-4 score), `answer_raw` (transcript).
