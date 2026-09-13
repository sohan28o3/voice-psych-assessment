const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:4000").replace(/\/$/, "");

async function parseResponse(res) {
  let data = null;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.details || data?.error || `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data;
}

export async function startSession(language) {
  const res = await fetch(`${API_BASE}/responses/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ language })
  });

  return parseResponse(res);
}

export async function processConversation(
  audioBlob,
  sessionId,
  userId,
  language,
  action = "answer"
) {
  const fd = new FormData();

  if (audioBlob) {
    const extension = audioBlob.type?.includes("ogg") ? "ogg" : "webm";
    fd.append("file", audioBlob, `answer.${extension}`);
  }

  fd.append("sessionId", String(sessionId));
  fd.append("userId", String(userId));
  fd.append("language", language);
  fd.append("action", action);

  const res = await fetch(`${API_BASE}/conversation/process`, {
    method: "POST",
    body: fd
  });

  return parseResponse(res);
}

export async function fetchQuestions(lang) {
  const res = await fetch(`${API_BASE}/questions?lang=${encodeURIComponent(lang)}`);
  return parseResponse(res);
}

export async function saveResponse(payload) {
  const res = await fetch(`${API_BASE}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  return parseResponse(res);
}

export async function sarvamSTT(audioBlob, language = "en") {
  const fd = new FormData();
  fd.append("file", audioBlob, "answer.webm");
  fd.append("language", language);

  const res = await fetch(`${API_BASE}/voice/stt`, {
    method: "POST",
    body: fd
  });

  return parseResponse(res);
}

export async function fetchScore(userId) {
  const res = await fetch(
    `${API_BASE}/responses/score?userId=${encodeURIComponent(userId)}`
  );

  return parseResponse(res);
}
