Voice-Enabled Psychometric Assessment Platform (PSS-10)

This project implements a voice-based psychometric assessment system using the Perceived Stress Scale (PSS-10) questionnaire.

Users interact with the system through speech. Questions are converted to audio using Sarvam AI Text-to-Speech, and responses are captured using Speech-to-Text. The spoken answers are parsed into the Likert scale (0–4) and the final PSS-10 stress score is calculated automatically.

The platform supports both English and Hindi.

------------------------------------------------------------

FEATURES

- Voice-based questionnaire interface
- Speech-to-Text using Sarvam AI
- Text-to-Speech for question playback
- Hindi and English language support
- Automatic parsing of spoken responses
- Likert scale response mapping (0–4)
- Automatic PSS-10 score calculation
- PostgreSQL database storage
- Docker-based database setup
- REST API backend
- React frontend

------------------------------------------------------------

PROJECT STRUCTURE

voice-psych-assessment
|
|-- frontend
|   |-- React + Vite application
|   |-- Handles UI and speech capture
|
|-- backend
|   |-- Express API
|   |-- Sarvam AI integration
|   |-- PostgreSQL connection
|   |-- PSS-10 scoring logic
|
|-- docker-compose.yml
|
|-- SQL files
|   |-- schema.sql
|   |-- seed.sql
|   |-- update_hi.sql

------------------------------------------------------------

TECHNOLOGY STACK

Frontend
- React
- Vite
- Web Audio API

Backend
- Node.js
- Express.js
- PostgreSQL
- Axios
- Multer

AI / Speech
- Sarvam AI
  - Text-to-Speech
  - Speech-to-Text

Infrastructure
- Docker
- Docker Compose

------------------------------------------------------------

PREREQUISITES (Ubuntu)

sudo apt update
sudo apt install docker docker-compose nodejs npm

Verify installation

docker --version
docker compose version
node -v
npm -v

------------------------------------------------------------

CLONE THE REPOSITORY

git clone https://github.com/yourusername/voice-psych-assessment.git
cd voice-psych-assessment

------------------------------------------------------------

CREATE ENV FILE

Create a .env file inside the backend folder.

backend/.env

Add:

SARVAM_API_KEY=your_sarvam_api_key

------------------------------------------------------------

START DATABASE WITH DOCKER

docker compose up -d

Check container:

docker ps

You should see container named:

voice_psy_db

------------------------------------------------------------

INITIALIZE DATABASE

Run schema:

docker exec -i voice_psy_db psql -U psyuser -d psydb < backend/schema.sql

Seed questions:

docker exec -i voice_psy_db psql -U psyuser -d psydb < backend/seed.sql

Insert Hindi translations:

docker exec -i voice_psy_db psql -U psyuser -d psydb < backend/update_hi.sql

------------------------------------------------------------

VERIFY DATABASE

docker exec -it voice_psy_db psql -U psyuser -d psydb -c "SELECT COUNT(*) FROM questions;"

Expected result:

10

------------------------------------------------------------

RUN BACKEND

cd backend
npm install
npm run dev

Backend runs at:

http://localhost:4000

------------------------------------------------------------

RUN FRONTEND

Open another terminal:

cd frontend
npm install
npm run dev

Frontend runs at:

http://localhost:5173

------------------------------------------------------------

USING THE APPLICATION

1. Open browser

http://localhost:5173

2. Select language (English or Hindi)

3. Click Start

4. For each question
   - Click Play Question
   - Click Record Answer
   - Speak your response

Example responses

three
option 2
four
sometimes
often

5. After the last question click Complete

The system will display:

PSS-10 Score: X / 40

------------------------------------------------------------

API ENDPOINTS

Start session

POST /responses/start

Response:
{ "userId": 1 }

------------------------------------------------------------

Save response

POST /responses

Example body

{
"userId": 1,
"questionId": 2,
"answerInt": 3,
"answerRaw": "three"
}

------------------------------------------------------------

Get responses

GET /responses/:userId

------------------------------------------------------------

Calculate score

GET /responses/score?userId=1

Example response

{
"instrument": "PSS-10",
"total": 18
}

------------------------------------------------------------

RESET DATABASE

docker compose down -v
docker compose up -d

Then rerun schema and seed scripts.

------------------------------------------------------------

TROUBLESHOOTING

Backend crashes with NaN error
Ensure answerInt is between 0 and 4.

Sarvam AI errors
Check API key in backend/.env.

Database connection error
Run:

docker ps

------------------------------------------------------------

Author
Voice-Enabled Psychometric Assessment System
Academic Project