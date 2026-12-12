CREATE TABLE IF NOT EXISTS users (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  language VARCHAR(10) NOT NULL CHECK (language IN ('en', 'hi', 'te')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  question_id INTEGER PRIMARY KEY AUTOINCREMENT,
  instrument VARCHAR(50) NOT NULL DEFAULT 'PSS-10',
  q_order INT NOT NULL,
  english_text TEXT NOT NULL,
  hindi_text TEXT NOT NULL,
  telugu_text TEXT NOT NULL,
  UNIQUE (instrument, q_order)
);

CREATE TABLE IF NOT EXISTS responses (
  response_id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  question_id INT NOT NULL REFERENCES questions(question_id) ON DELETE CASCADE,
  answer_int INT NOT NULL CHECK (answer_int BETWEEN 0 AND 4),
  answer_raw TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, question_id)
);
