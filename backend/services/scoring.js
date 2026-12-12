const PSS_10_ORDERS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
const REVERSE_ORDERS = new Set([4, 5, 7, 8]);

function isLikertAnswer(value) {
  return Number.isInteger(value) && value >= 0 && value <= 4;
}

function scorePss10(rows) {
  const answers = new Map();

  for (const row of rows) {
    const order = Number(row.q_order);
    const raw = Number(row.answer_int);
    if (PSS_10_ORDERS.includes(order) && isLikertAnswer(raw)) {
      answers.set(order, raw);
    }
  }

  const missing = PSS_10_ORDERS.filter((order) => !answers.has(order));
  if (missing.length > 0) {
    const error = new Error(`Missing valid PSS-10 answers for questions: ${missing.join(", ")}`);
    error.code = "INCOMPLETE_PSS_10";
    error.missing = missing;
    throw error;
  }

  let total = 0;
  const breakdown = PSS_10_ORDERS.map((order) => {
    const raw = answers.get(order);
    const reversed = REVERSE_ORDERS.has(order);
    const scored = reversed ? 4 - raw : raw;
    total += scored;
    return { q_order: order, raw, scored, reversed };
  });

  return { total, breakdown };
}

module.exports = { isLikertAnswer, scorePss10 };
