import React, { useEffect, useRef, useState } from "react";
import { fetchScore, processConversation, startSession } from "./api";

import ConfirmationCard from "./components/ConfirmationCard";
import LanguageSelection from "./components/LanguageSelection";
import ProgressBar from "./components/ProgressBar";
import QuestionCard from "./components/QuestionCard";
import ResultsScreen from "./components/ResultsScreen";
import StartScreen from "./components/StartScreen";
import VoiceIndicator from "./components/VoiceIndicator";

import "./style.css";

const STATUS_TEXTS = {
  en: {
    ready: "Ready",
    starting: "Starting...",
    processing: "Processing...",
    speaking: "Playing question...",
    listening: "Listening...",
    calculating: "Calculating...",
    complete: "Complete",
    flowError: "Something went wrong.",
    micError: "Microphone error.",
    audioBlocked: "Audio was blocked. Press Play Question.",
    scoreError: "Failed to fetch score.",
    loading: "Loading..."
  },
  hi: {
    ready: "तैयार",
    starting: "शुरू हो रहा है...",
    processing: "प्रोसेस हो रहा है...",
    speaking: "प्रश्न चल रहा है...",
    listening: "सुन रहा है...",
    calculating: "स्कोर की गणना हो रही है...",
    complete: "पूरा हुआ",
    flowError: "कुछ गलत हो गया।",
    micError: "माइक्रोफ़ोन में समस्या आई।",
    audioBlocked: "ऑडियो नहीं चला। Play Question दबाएँ।",
    scoreError: "स्कोर प्राप्त नहीं हो सका।",
    loading: "लोड हो रहा है..."
  },
  te: {
    ready: "సిద్ధంగా ఉంది",
    starting: "ప్రారంభిస్తోంది...",
    processing: "ప్రాసెస్ చేస్తోంది...",
    speaking: "ప్రశ్నను ప్లే చేస్తోంది...",
    listening: "వింటోంది...",
    calculating: "లెక్కిస్తోంది...",
    complete: "పూర్తైంది",
    flowError: "ఏదో సమస్య వచ్చింది.",
    micError: "మైక్రోఫోన్‌లో సమస్య వచ్చింది.",
    audioBlocked: "ఆడియో ఆగిపోయింది. ప్రశ్నను ప్లే చేయండి.",
    scoreError: "స్కోర్‌ను పొందలేకపోయాము.",
    loading: "లోడ్ అవుతోంది..."
  }
};

const RECORDING_DURATION_MS = 7000;

function normalizeLanguage(value) {
  const lang = String(value || "").toLowerCase().trim();
  if (lang.startsWith("hi")) return "hi";
  if (lang.startsWith("te")) return "te";
  return "en";
}

function questionAudioPath(language, questionIndex) {
  const lang = normalizeLanguage(language);
  const number = String(questionIndex).padStart(2, "0");
  return `/audio/questions/${lang}/q${number}.wav`;
}

export default function App() {
  const [userId, setUserId] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [statusKey, setStatusKey] = useState("ready");
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [nextText, setNextText] = useState("");
  const [answerValue, setAnswerValue] = useState(null);
  const [score, setScore] = useState(null);
  const [state, setState] = useState("START");
  const [language, setLanguage] = useState("en");
  const [questionIndex, setQuestionIndex] = useState(0);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const audioRef = useRef(null);
  const userIdRef = useRef(null);
  const sessionIdRef = useRef(null);
  const languageRef = useRef("en");

  const activeLanguage = normalizeLanguage(languageRef.current || language);
  const activeTexts = STATUS_TEXTS[activeLanguage] || STATUS_TEXTS.en;

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
      }

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }

      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function stopCurrentAudio() {
    if (!audioRef.current) return;

    audioRef.current.onended = null;
    audioRef.current.onerror = null;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    audioRef.current = null;
    setIsPlaying(false);
  }

  function stopRecording() {
    if (recordingTimerRef.current) {
      clearTimeout(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  }

  async function handleStart() {
    setStatusKey("ready");
    setState("LANGUAGE_SELECTION");
  }

  async function handleLanguageSelect(selectedLanguage) {
    const lang = normalizeLanguage(selectedLanguage);

    try {
      setIsBusy(true);
      setLanguage(lang);
      languageRef.current = lang;
      setStatusKey("starting");
      setTranscript("");
      setAnswerValue(null);
      setQuestionIndex(0);

      const session = await startSession(lang);
      const sid = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : Math.random().toString(36).slice(2);

      setUserId(session.userId);
      setSessionId(sid);
      userIdRef.current = session.userId;
      sessionIdRef.current = sid;

      await nextTurn(null, {
        action: "start",
        sessionId: sid,
        userId: session.userId,
        language: lang
      });
    } catch (error) {
      console.error("Failed to start assessment:", error);
      setStatusKey("flowError");
      setState("LANGUAGE_SELECTION");
    } finally {
      setIsBusy(false);
    }
  }

  async function applyConversationResult(result, fallbackUserId) {
    const resultLanguage = normalizeLanguage(result?.language || languageRef.current);
    languageRef.current = resultLanguage;
    setLanguage(resultLanguage);

    setTranscript(result?.transcript || "");
    setNextText(result?.nextText || "");
    setAnswerValue(
      Number.isInteger(result?.answerValue) ? result.answerValue : null
    );
    setState(result?.state || "START");

    const nextQuestionIndex = Number(result?.questionIndex) || 0;
    setQuestionIndex(nextQuestionIndex);

    if (result?.state === "COMPLETE") {
      await handleComplete(fallbackUserId || userIdRef.current);
      return;
    }

    if (result?.playQuestionAudio && nextQuestionIndex > 0) {
      await playQuestionAudio(resultLanguage, nextQuestionIndex);
      return;
    }

    setStatusKey("ready");
  }

  async function nextTurn(audioBlob, options = {}) {
    const activeSessionId = options.sessionId || sessionIdRef.current;
    const activeUserId = options.userId || userIdRef.current;
    const lang = normalizeLanguage(options.language || languageRef.current);
    const action = options.action || "answer";

    if (!activeSessionId || !activeUserId) {
      setStatusKey("flowError");
      return;
    }

    try {
      setIsBusy(true);
      setStatusKey("processing");

      const result = await processConversation(
        audioBlob,
        activeSessionId,
        activeUserId,
        lang,
        action
      );

      await applyConversationResult(result, activeUserId);
    } catch (error) {
      console.error("Conversation flow error:", error);
      setStatusKey("flowError");
    } finally {
      setIsBusy(false);
    }
  }

  async function playQuestionAudio(lang = languageRef.current, index = questionIndex) {
    if (!index || index < 1 || index > 10) return;

    stopCurrentAudio();
    stopRecording();

    const audio = new Audio(questionAudioPath(lang, index));
    audio.preload = "auto";
    audioRef.current = audio;

    audio.onended = () => {
      audioRef.current = null;
      setIsPlaying(false);
      startRecording();
    };

    audio.onerror = (event) => {
      console.error("Question audio could not be loaded:", event);
      audioRef.current = null;
      setIsPlaying(false);
      setStatusKey("audioBlocked");
    };

    try {
      setIsPlaying(true);
      setStatusKey("speaking");
      await audio.play();
    } catch (error) {
      console.error("Question audio playback was blocked:", error);
      setIsPlaying(false);
      setStatusKey("audioBlocked");
    }
  }

  async function startRecording() {
    if (isRecording || mediaRecorderRef.current?.state === "recording") return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMimeType = "audio/webm;codecs=opus";
      const recorderOptions = MediaRecorder.isTypeSupported(preferredMimeType)
        ? { mimeType: preferredMimeType }
        : undefined;

      const recorder = recorderOptions
        ? new MediaRecorder(stream, recorderOptions)
        : new MediaRecorder(stream);

      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data?.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = (event) => {
        console.error("MediaRecorder error:", event.error || event);
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setIsRecording(false);
        setStatusKey("micError");
      };

      recorder.onstop = () => {
        if (recordingTimerRef.current) {
          clearTimeout(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }

        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);

        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });

        if (blob.size === 0) {
          setStatusKey("micError");
          return;
        }

        nextTurn(blob, { action: "answer" });
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setStatusKey("listening");

      recordingTimerRef.current = setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, RECORDING_DURATION_MS);
    } catch (error) {
      console.error("Microphone access failed:", error);
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setIsRecording(false);
      setStatusKey("micError");
    }
  }

  async function handleConfirmAnswer() {
    if (isBusy) return;
    await nextTurn(null, { action: "confirm" });
  }

  async function handleRetryAnswer() {
    if (isBusy) return;
    setTranscript("");
    setAnswerValue(null);
    await nextTurn(null, { action: "retry" });
  }

  async function handleComplete(uid) {
    if (!uid) {
      setStatusKey("scoreError");
      return;
    }

    setStatusKey("calculating");

    try {
      const result = await fetchScore(uid);
      setScore(result?.total ?? null);
      setState("COMPLETE");
      setStatusKey("complete");
    } catch (error) {
      console.error("Failed to fetch score:", error);
      setStatusKey("scoreError");
    }
  }

  const renderContent = () => {
    switch (state) {
      case "START":
        return <StartScreen onStart={handleStart} />;

      case "LANGUAGE_SELECTION":
        return (
          <LanguageSelection
            selectedLanguage={language}
            onSelectLanguage={handleLanguageSelect}
            disabled={isBusy}
          />
        );

      case "WAITING_FOR_ANSWER":
      case "ASK_QUESTION":
        return (
          <>
            <ProgressBar
              current={questionIndex || 1}
              total={10}
              language={activeLanguage}
            />
            <QuestionCard
              questionText={nextText}
              language={activeLanguage}
              onPlayQuestion={() => playQuestionAudio(activeLanguage, questionIndex)}
              isPlaying={isPlaying}
              disabled={isBusy || isRecording}
            />
          </>
        );

      case "CONFIRM_ANSWER":
        return (
          <>
            <ProgressBar
              current={questionIndex || 1}
              total={10}
              language={activeLanguage}
            />
            <ConfirmationCard
              transcript={transcript}
              answerValue={answerValue}
              language={activeLanguage}
              onConfirm={handleConfirmAnswer}
              onRetry={handleRetryAnswer}
              disabled={isBusy}
            />
          </>
        );

      case "COMPLETE":
        return <ResultsScreen score={score} language={activeLanguage} />;

      default:
        return <div className="card">{activeTexts.loading}</div>;
    }
  };

  return (
    <div className="app-container">
      {renderContent()}

      {state !== "START" && state !== "LANGUAGE_SELECTION" && state !== "COMPLETE" && (
        <VoiceIndicator
          status={activeTexts[statusKey] || activeTexts.ready}
          mode={statusKey}
          isRecording={isRecording}
          isPlaying={isPlaying}
        />
      )}
    </div>
  );
}