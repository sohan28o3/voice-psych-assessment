import React, { useRef, useState, useEffect } from "react";
import { startSession, processConversation, fetchScore } from "./api";

// Components
import StartScreen from "./components/StartScreen";
import LanguageSelection from "./components/LanguageSelection";
import QuestionCard from "./components/QuestionCard";
import ConfirmationCard from "./components/ConfirmationCard";
import ResultsScreen from "./components/ResultsScreen";
import ProgressBar from "./components/ProgressBar";
import VoiceIndicator from "./components/VoiceIndicator";

import "./style.css";

export default function App() {
  const [userId, setUserId] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [status, setStatus] = useState("Ready");
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [nextText, setNextText] = useState("");
  const [score, setScore] = useState(null);
  const [state, setState] = useState("START"); // START, LANGUAGE_SELECTION, WAITING_FOR_ANSWER, CONFIRM_ANSWER, COMPLETE
  const [language, setLanguage] = useState("en");
  const [questionIndex, setQuestionIndex] = useState(0);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const userIdRef = useRef(null);
  const sessionIdRef = useRef(null);

  async function handleStart() {
    try {
      setStatus("Starting...");
      const session = await startSession("en");
      const sid = Math.random().toString(36).substring(7);
      
      setUserId(session.userId);
      setSessionId(sid);
      userIdRef.current = session.userId;
      sessionIdRef.current = sid;
      
      await nextTurn(null, sid, session.userId);
    } catch (e) {
      setStatus("Error: " + e.message);
    }
  }

  async function nextTurn(blob, sid, uid) {
    const activeSid = sid || sessionIdRef.current;
    const activeUid = uid || userIdRef.current;

    try {
      setStatus("Processing...");
      const result = await processConversation(blob, activeSid, activeUid);
      
      setTranscript(result.transcript || "");
      setNextText(result.nextText || "");
      setState(result.state);
      if (result.language) setLanguage(result.language);
      
      // Update question index from backend text if possible
      const qMatch = result.nextText.match(/Question (\d+)/i);
      if (qMatch) setQuestionIndex(parseInt(qMatch[1]));

      if (result.audioBase64) {
        setStatus("Speaking...");
        const audio = new Audio(`data:audio/wav;base64,${result.audioBase64}`);
        audio.onended = () => {
          if (result.state !== "COMPLETE") {
            startRecording();
          } else {
            handleComplete(activeUid);
          }
        };
        audio.play().catch(err => {
            console.error("Audio play failed:", err);
            setStatus("Audio blocked. Click to resume.");
        });
      }
    } catch (e) {
      console.error("nextTurn Error:", e);
      setStatus("Flow error.");
    }
  }

  async function handleComplete(uid) {
    setStatus("Calculating...");
    try {
        const res = await fetchScore(uid);
        setScore(res.total);
        setState("COMPLETE");
        setStatus("Complete");
    } catch(e) {
        setStatus("Failed to fetch score.");
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        nextTurn(blob);
      };

      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
      setStatus("Listening...");

      setTimeout(() => {
        if (mr.state === "recording") {
          mr.stop();
          setIsRecording(false);
        }
      }, 5000); 
      
    } catch (e) {
      setStatus("Mic error.");
    }
  }

  const renderContent = () => {
    switch (state) {
      case "START":
        return <StartScreen onStart={handleStart} />;
      
      case "LANGUAGE_SELECTION":
        return <LanguageSelection selectedLanguage={language} />;
      
      case "WAITING_FOR_ANSWER":
      case "ASK_QUESTION":
        return (
          <>
            <ProgressBar current={questionIndex || 1} total={10} />
            <QuestionCard questionText={nextText} language={language} />
          </>
        );
      
      case "CONFIRM_ANSWER":
        return (
          <>
            <ProgressBar current={questionIndex || 1} total={10} />
            <ConfirmationCard transcript={transcript} language={language} />
          </>
        );
      
      case "COMPLETE":
        return <ResultsScreen score={score} />;
      
      default:
        return <div className="card">Loading...</div>;
    }
  };

  return (
    <div className="app-container">
      {renderContent()}
      
      {state !== "START" && state !== "COMPLETE" && (
        <VoiceIndicator status={status} isRecording={isRecording} />
      )}
    </div>
  );
}
