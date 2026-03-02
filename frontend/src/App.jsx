import React, { useMemo, useRef, useState } from "react";
import { fetchQuestions, saveResponse, startSession, sarvamSTT, sarvamTTS } from "./api";
import { fetchScore } from "./api"; // add at top

function parseAnswerToInt(spoken, lang) {
  if (!spoken) return null;
  const s = spoken.toLowerCase().trim();

  // 1) Digit 0-4 anywhere (highest priority)
  const m = s.match(/\b([0-4])\b/);
  if (m) return Number(m[1]);

  // 2) English number words
  const enNums = [
    ["zero", 0],
    ["one", 1],
    ["two", 2],
    ["three", 3],
    ["four", 4],
  ];
  for (const [w, v] of enNums) if (s.includes(w)) return v;

  // Common mis-hear: "for" -> 4
  if (s === "for") return 4;

  // 3) Hindi number words
  const hiNums = [
    ["शून्य", 0],
    ["एक", 1],
    ["दो", 2],
    ["तीन", 3],
    ["चार", 4],
  ];
  for (const [w, v] of hiNums) if (s.includes(w)) return v;

  // 4) Frequency keywords (English)
  if (lang === "en") {
    if (s.includes("never")) return 0;
    if (s.includes("almost never") || s.includes("rarely")) return 1;
    if (s.includes("sometimes") || s.includes("occasionally")) return 2;
    if (s.includes("often") || s.includes("fairly often")) return 3;
    if (s.includes("very often") || s.includes("always")) return 4;
  }

  // 5) Frequency keywords (Hindi)
  if (lang === "hi") {
    if (s.includes("कभी नहीं")) return 0;
    if (s.includes("बहुत कम") || s.includes("कम")) return 1;
    if (s.includes("कभी-कभी") || s.includes("कभी कभी")) return 2;
    if (s.includes("अक्सर") || s.includes("काफी बार")) return 3;
    if (s.includes("हमेशा") || s.includes("बहुत बार")) return 4;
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
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const current = questions[idx];

  const labels = useMemo(() => {
    return lang === "hi"
      ? {
          title: "Voice Psychometric Assessment (PSS-10) — Sarvam AI",
          chooseLang: "Language चुनें",
          start: "Start",
          speakQ: "Play Question (Sarvam)",
          recA: "Record Answer (Sarvam)",
          stop: "Stop Recording",
          saveNext: "Save & Next",
          done: "Complete",
          hint: "0-4 बोलें (zero/one/two/three/four) या सीधे 0,1,2,3,4"
        }
      : {
          title: "Voice Psychometric Assessment (PSS-10) — Sarvam AI",
          chooseLang: "Choose Language",
          start: "Start",
          speakQ: "Play Question (Sarvam)",
          recA: "Record Answer (Sarvam)",
          stop: "Stop Recording",
          saveNext: "Save & Next",
          done: "Complete",
          hint: "Say 0-4 clearly (zero/one/two/three/four) or just 0,1,2,3,4"
        };
  }, [lang]);

  async function handleStart() {
    try {
      setStatus("Loading questions...");
      const session = await startSession(lang);
      setUserId(session.userId);

      const q = await fetchQuestions(lang);
      setQuestions(q.questions);
      setIdx(0);

      setSpokenText("");
      setAnswerInt(null);
      setStatus("Ready ✅");
    } catch (e) {
      setStatus("Start failed. Check backend.");
      console.error(e);
    }
  }

  async function handleSpeakQuestion() {
    console.log("Sending TTS:", { text: current?.text, lang });
    if (!current) return;
    try {
      setStatus("Generating voice (Sarvam)...");
      const r = await sarvamTTS(current.text, lang);

      if (r.error) {
        setStatus("TTS failed");
        console.error(r);
        return;
      }

      const audio = new Audio(`data:${r.mime};base64,${r.audioBase64}`);
      setStatus("Playing...");
      audio.onended = () => setStatus("Ready ✅");
      audio.play();
    } catch (e) {
      setStatus("TTS failed. Check backend / Sarvam key.");
      console.error(e);
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });

      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());

        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setStatus("Transcribing (Sarvam)...");
        try {
          const stt = await sarvamSTT(blob);

          if (stt.error) {
            setStatus("STT failed");
            console.error(stt);
            return;
          }

          const transcript = stt.transcript || "";
          setSpokenText(transcript);

          const parsed = parseAnswerToInt(transcript, lang);
          setAnswerInt(parsed);
          setStatus(parsed === null ? "Could not parse. Say 0-4 only." : "Captured ✅");
        } catch (e) {
          setStatus("STT failed. Check backend.");
          console.error(e);
        }
      };

      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
      setStatus("Recording... speak now");
    } catch (e) {
      setStatus("Mic permission denied / not available.");
      console.error(e);
    }
  }

  function stopRecording() {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") {
      mr.stop();
    }
    setIsRecording(false);
  }

  async function handleSaveNext() {
    if (!userId || !current) return;

    if (answerInt === null) {
      setStatus("Please record a valid answer (0..4).");
      return;
    }

    setStatus("Saving...");
    await saveResponse({
      userId,
      questionId: current.question_id,
      answerInt,
      answerRaw: spokenText
    });

    if (idx === questions.length - 1) {
      setStatus("Calculating score...");
      const score = await fetchScore(userId);
      console.log("PSS Score:", score);
      setStatus(`Completed ✅  PSS-10 Score: ${score.total} / 40`);
      return;
    }

    setIdx((p) => p + 1);
    setSpokenText("");
    setAnswerInt(null);
    setStatus("Next question ready ✅");
  }

  return (
    <div style={{ maxWidth: 820, margin: "40px auto", fontFamily: "Arial" }}>
      <h2>{labels.title}</h2>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <span>{labels.chooseLang}:</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)}>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </select>
        <button onClick={handleStart}>{labels.start}</button>
      </div>

      <hr />

      {!userId ? (
        <p>Click Start to begin.</p>
      ) : (
        <>
          <p><b>User Session:</b> {userId}</p>
          <p><b>Question {idx + 1} / {questions.length}:</b></p>

          <div style={{ padding: 12, border: "1px solid #ddd", borderRadius: 8 }}>
            {current?.text || "Loading..."}
          </div>

          <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button onClick={handleSpeakQuestion}>{labels.speakQ}</button>

            <button onClick={isRecording ? stopRecording : startRecording}>
              {isRecording ? labels.stop : labels.recA}
            </button>

            <button onClick={handleSaveNext}>
              {idx === questions.length - 1 ? labels.done : labels.saveNext}
            </button>
          </div>

          <p style={{ marginTop: 12 }}>{labels.hint}</p>

          <div style={{ marginTop: 12 }}>
            <p><b>Heard:</b> {spokenText || "-"}</p>
            <p><b>Parsed Answer (0-4):</b> {answerInt ?? "-"}</p>
            <p><b>Status:</b> {status}</p>
          </div>
        </>
      )}
    </div>
  );
}