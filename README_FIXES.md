# Voice Psychometric Assessment - Corrected Working Baseline

This cleaned version uses the assets actually present in the uploaded project:

- English (`en`)
- Telugu (`te`)
- 10 prerecorded WAV questions per language
- Sarvam Speech-to-Text for spoken answers
- PSS-10 scoring with reverse scoring for questions 4, 5, 7, and 8

## Major fixes made

1. Fixed Confirm / Retry flow.
   - `api.js` now sends the `action` field to `/conversation/process`.
   - `ConfirmationCard.jsx` now actually calls `onConfirm` and `onRetry`.

2. Fixed language mismatch.
   - The UI previously offered English, Hindi, and Tamil while the backend/audio/database supported English and Telugu.
   - The cleaned build consistently uses English and Telugu.

3. Fixed API failure handling.
   - Non-2xx backend responses now throw meaningful frontend errors instead of being treated as successful JSON.

4. Removed the stale frontend TTS client method.
   - The backend intentionally has no `/voice/tts` route because questions use prerecorded audio.

5. Fixed voice indicator state handling.
   - It no longer depends on matching English status strings, so Telugu states work too.

6. Improved spoken-answer parsing.
   - Supports digits/numeric words and the displayed Likert labels in English and Telugu.

7. Fixed/filled UI styling issues.
   - Added the missing box shadow, language-button behavior, audio/restart buttons, disabled states, and mobile layout.

8. Removed duplicate backend code from the frontend directory.

9. Removed copied `node_modules` directories.
   - Dependencies must be installed on the target machine with `npm install`/`npm ci`.

10. Removed secrets from the cleaned package.
   - Copy `backend/.env.example` to `backend/.env` and fill in your own values.

11. Made the frontend backend URL configurable with `VITE_API_BASE_URL`.

12. Removed the inconsistent old Hindi migration files from this English/Telugu baseline.
   - The uploaded project did not contain Hindi prerecorded question audio.

## Fresh setup

### 1. PostgreSQL

Create the database/user matching `backend/.env`, then run:

```bash
psql -U <db-user> -d <db-name> -f schema.sql
psql -U <db-user> -d <db-name> -f seed.sql
```

If you already have an older version of the database that does not contain `telugu_text`, run `migrate_add_telugu.sql` first and then verify the schema.

### 2. Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and set `SARVAM_API_KEY` plus the PostgreSQL settings.

Then:

```bash
npm start
```

Health check:

```text
http://localhost:4000/health
```

Expected response:

```json
{"ok":true}
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

Vite will print the local URL, normally `http://localhost:5173`.

## If port 4000 is already in use

The uploaded backend log showed `EADDRINUSE` for port 4000. On Windows, find the process with:

```bat
netstat -ano | findstr :4000
```

Then stop the old process (replace `<PID>`):

```bat
taskkill /PID <PID> /F
```

Alternatively set another `PORT` in `backend/.env` and set the same backend URL in `frontend/.env` using `VITE_API_BASE_URL`.

## Expected flow

Start -> Language selection -> prerecorded question -> automatic recording -> STT -> detected 0-4 answer -> Confirm/Retry -> save answer -> next question -> score -> results.

## Known architectural limitation

Conversation state is currently stored in an in-memory `Map` in the Node backend. This is fine for a local single-server demo, but an active assessment will lose its conversation state if the backend process restarts. For deployment, persist session state in PostgreSQL or make the assessment flow stateless.
