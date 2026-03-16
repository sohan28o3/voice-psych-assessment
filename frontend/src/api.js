const API_BASE = "http://localhost:4000";

export async function startSession(language) {
  const res = await fetch(`${API_BASE}/responses/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language })
  });
  return res.json();
}

export async function processConversation(audioBlob, sessionId, userId) {
  const fd = new FormData();
  if (audioBlob) {
    fd.append("file", audioBlob, "audio.webm");
  }
  fd.append("sessionId", sessionId);
  fd.append("userId", userId);

  const res = await fetch(`${API_BASE}/conversation/process`, {
    method: "POST",
    body: fd
  });
  return res.json();
}

export async function fetchQuestions(lang) {
  const res = await fetch(`${API_BASE}/questions?lang=${lang}`);
  return res.json();
}

export async function saveResponse(payload) {
  const res = await fetch(`${API_BASE}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

// ✅ Sarvam via backend
export async function sarvamTTS(text, lang) {
  const res = await fetch(`${API_BASE}/voice/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang })
  });
  return res.json();
}

export async function sarvamSTT(audioBlob) {
  const fd = new FormData();
  fd.append("file", audioBlob, "answer.webm");

  const res = await fetch(`${API_BASE}/voice/stt`, {
    method: "POST",
    body: fd
  });
  return res.json();
}

export async function fetchScore(userId) {
  const res = await fetch(`${API_BASE}/responses/score?userId=${encodeURIComponent(userId)}`);
  return res.json();
}
