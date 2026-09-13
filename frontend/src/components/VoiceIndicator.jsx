import React from "react";

export default function VoiceIndicator({
  status,
  mode,
  isRecording = false,
  isPlaying = false
}) {
  const isProcessing = mode === "processing" || mode === "calculating";
  const isSpeaking = isPlaying || mode === "speaking";
  const isListening = isRecording || mode === "listening";

  return (
    <div className="voice-indicator-container">
      <div
        className={`mic-ring ${isListening ? "pulsing" : ""} ${
          isProcessing ? "rotating" : ""
        }`}
      >
        <div
          className={`mic-circle ${isListening ? "active" : ""} ${
            isSpeaking ? "speaking" : ""
          }`}
        >
          {isListening ? (
            <div className="waveform">
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
              <span className="bar" />
            </div>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mic-icon"
            >
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="23" />
              <line x1="8" y1="23" x2="16" y2="23" />
            </svg>
          )}
        </div>
      </div>
      <p className="voice-status-text">{status}</p>
    </div>
  );
}
