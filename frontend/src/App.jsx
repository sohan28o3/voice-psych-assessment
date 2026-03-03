import React, { useMemo, useRef, useState, useEffect } from "react";
import { fetchQuestions, saveResponse, startSession, sarvamSTT, sarvamTTS, fetchScore } from "./api";

function parseAnswerToInt(spoken, lang) {
  if (!spoken) return null;
  
  // 1. Normalize: lowercase and strip punctuation (helps with "4." or "Two?")
  const s = spoken.toLowerCase().replace(/[?.!,]/g, '').trim();
  
  // 2. Direct Digit Check (0-4)
  const digitMatch = s.match(/\b([0-4])\b/);
  if (digitMatch) return Number(digitMatch[1]);

  // 3. Phonetic/Homophone Mapping (Catching common STT misinterpretations)
  const phoneticMap = {
    0: ["zero", "none", "no", "oh", "null", "शून्य"],
    1: ["one", "won", "on", "when", "एक"],
    2: ["two", "to", "too", "do", "true", "दो"],
    3: ["three", "tree", "free", "तीन"],
    4: ["four", "for", "fore", "full", "floor", "char", "चार"]
  };

  for (const [val, keywords] of Object.entries(phoneticMap)) {
    if (keywords.some(word => new RegExp(`\\b${word}\\b`).test(s))) {
      return Number(val);
    }
  }

  // 4. Descriptive Word Mapping (Existing Logic)
  if (lang === "en") {
    if (s.includes("never")) return 0;
    if (s.includes("rarely") || s.includes("almost never")) return 1;
    if (s.includes("sometimes")) return 2;
    if (s.includes("often")) return 3;
    if (s.includes("always") || s.includes("very often")) return 4;
  }
  if (lang === "hi") {
    if (s.includes("कभी नहीं")) return 0;
    if (s.includes("बहुत कम")) return 1;
    if (s.includes("कभी-कभी")) return 2;
    if (s.includes("अक्सर")) return 3;
    if (s.includes("हमेशा")) return 4;
  }
  
  return null;
}

export default function App() {
  const [lang, setLang] = useState("en");
  const [userId, setUserId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [spokenText, setSpokenText] = useState("");
  const [answerInt, setAnswerInt] = useState(null);
  const [status, setStatus] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [score, setScore] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const silenceTimerRef = useRef(null); // Hands-free silence detection

  const current = questions[idx];

  const labels = useMemo(() => ({
    hi: {
      title: "Voice Psychometric Assessment (PSS-10)",
      start: "प्रारंभ करें (Start)",
      retry: "फिर से बोलें...",
      confirm: (val, isLast) => isLast ? `आपने कहा ${val}।` : `आपने कहा ${val}. अगला सवाल।`,
      error: "समझ नहीं आया। कृपया 0 से 4 के बीच बोलें।",
      complete: "आकलन पूरा हुआ। आपका स्कोर है: "
    },
    en: {
      title: "Voice Psychometric Assessment (PSS-10)",
      start: "Start Assessment",
      retry: "Please repeat...",
      confirm: (val, isLast) => isLast ? `Captured ${val}.` : `Captured ${val}. Next question.`,
      error: "I didn't catch that. Please say a number from 0 to 4.",
      complete: "Assessment complete. Your score is: "
    }
  }[lang]), [lang]);

  // Logic: Auto-play whenever the question index changes OR questions are first loaded
  useEffect(() => {
    if (userId && current && !score) {
      handleSpeakQuestion();
    }
  }, [idx, userId, questions]);

async function handleStart() {
    try {
      setStatus("Step 1: Starting Session...");
      const session = await startSession(lang);
      setUserId(session.userId);

      setStatus("Step 2: Fetching Questions...");
      const q = await fetchQuestions(lang);
      
      if (!q.questions || q.questions.length === 0) {
        throw new Error("No questions found in database. Did you run seed.sql?");
      }

      setQuestions(q.questions);
      setIdx(0);
      setScore(null);
      setStatus("Ready!");
    } catch (e) {
      console.error("Initialization Failed:", e);
      setStatus("Error: " + e.message);
    }
}

  async function speakFeedback(text) {
    const r = await sarvamTTS(text, lang);
    const audio = new Audio(`data:${r.mime};base64,${r.audioBase64}`);
    return new Promise((resolve) => {
      audio.onended = resolve;
      audio.play();
    });
  }

  async function handleSpeakQuestion() {
    if (!current) return;
    try {
      setStatus("Playing Question...");
      const r = await sarvamTTS(current.text, lang);
      const audio = new Audio(`data:${r.mime};base64,${r.audioBase64}`);
      
      // AUTO-TRIGGER: Start listening once the question ends
      audio.onended = () => startRecording();
      audio.play();
    } catch (e) {
      setStatus("TTS Error.");
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Setup Web Audio API for volume detection
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') await audioContext.resume();

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mr.onstop = () => {
        // Clean up audio context and stream
        audioContext.close();
        stream.getTracks().forEach(track => track.stop());
        processRecording();
      };

      mediaRecorderRef.current = mr;
      mr.start(); // Remove 500ms interval to handle chunks manually if needed, or just let it run
      setIsRecording(true);
      setStatus("Listening...");

      // Simple Volume Check Loop
      let lastSoundTime = Date.now();
      const startTime = Date.now();
      const MAX_DURATION = 4000; // 4 seconds safety limit

      const checkVolume = () => {
        if (mr.state === "inactive") return;

        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
        const average = sum / bufferLength;

        // Threshold of 15 is usually enough to distinguish noise from speech
        if (average > 15) {
          lastSoundTime = Date.now();
        }

        const elapsed = Date.now() - startTime;
        const silenceDuration = Date.now() - lastSoundTime;

        // Stop if 2.5s silence OR 4s max duration reached
        if (silenceDuration > 2500 || elapsed > MAX_DURATION) {
          mr.stop();
        } else {
          requestAnimationFrame(checkVolume);
        }
      };

      requestAnimationFrame(checkVolume);
    } catch (e) {
      console.error(e);
      setStatus("Mic error.");
    }
  }

  function handleManualStop() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  function resetSilenceTimer(mr) {
    // This function is now deprecated in favor of the Volume Check Loop
  }

  async function processRecording() {
    setIsRecording(false);
    setStatus("Processing...");
    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    
    try {
      const stt = await sarvamSTT(blob);
      const transcript = stt.transcript || "";
      setSpokenText(transcript);
      
      const parsed = parseAnswerToInt(transcript, lang);
      
      if (parsed !== null) {
        setAnswerInt(parsed);
        setStatus(`Captured: ${parsed}`);
        
        const isLast = idx === questions.length - 1;
        // Verbal Confirmation
        await speakFeedback(labels.confirm(parsed, isLast));
        
        // Auto-Save
        await saveResponse({
          userId,
          questionId: current.question_id,
          answerInt: parsed,
          answerRaw: transcript
        });

        if (idx === questions.length - 1) {
          const res = await fetchScore(userId);
          setScore(res.total);
          setStatus("Complete!");
          await speakFeedback(`${labels.complete} ${res.total}`);
        } else {
          setIdx(prev => prev + 1);
        }
      } else {
        // Error handling: Prompt user to repeat
        setStatus(labels.error);
        await speakFeedback(labels.error);
        startRecording(); // Re-open mic
      }
    } catch (e) {
      setStatus("STT Failed.");
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "50px auto", textAlign: "center", fontFamily: 'system-ui' }}>
      <h1>{labels.title}</h1>
      
      {!userId ? (
        <div>
          <select value={lang} onChange={(e) => setLang(e.target.value)} style={{ padding: '10px', marginRight: '10px' }}>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
          <button onClick={handleStart} style={{ padding: '10px 20px' }}>{labels.start}</button>
        </div>
      ) : score !== null ? (
        <div style={{ padding: '40px', border: '2px solid #4CAF50', borderRadius: '15px', backgroundColor: '#f9fff9' }}>
          <h2>{labels.complete}</h2>
          <div style={{ fontSize: '4rem', fontWeight: 'bold', color: '#4CAF50' }}>{score} / 40</div>
          <button onClick={() => setUserId(null)} style={{ marginTop: '20px', padding: '10px 20px' }}>Take Again</button>
        </div>
      ) : (
        <div style={{ padding: '20px', border: '2px solid #eee', borderRadius: '15px' }}>
          <h3>Question {idx + 1} / {questions.length}</h3>
          <p style={{ fontSize: '1.2rem' }}>{current?.text}</p>
          <div style={{ margin: '20px 0', color: isRecording ? 'red' : 'black', fontWeight: 'bold' }}>
            {status}
          </div>
          {isRecording && (
            <button 
              onClick={handleManualStop} 
              style={{ marginBottom: '10px', padding: '8px 16px', background: '#ff4444', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
            >
              Stop & Process
            </button>
          )}
          <p>Heard: <i>{spokenText || "..."}</i></p>
        </div>
      )}
    </div>
  );
}