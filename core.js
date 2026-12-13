// LOOPZY core logic — pure functions, no DOM. Tested by tests/core.test.mjs.
// Architecture note: photo "magic" providers plug in behind createResult() in
// app.js. Phase 1 provider = on-device canvas effects (free, no API key).
// A future AI image model can replace that provider without touching this file.

export const FREE_CREATES_PER_DAY = 3;
export const CREATE_COIN_COST = 20;
export const REFERRAL_BONUS = 30;
export const QUIZ_QUESTIONS_PER_DAY = 5;
export const QUIZ_SECONDS_PER_QUESTION = 15;

export function todayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayDiff(aKey, bKey) {
  const a = Date.parse(aKey + "T00:00:00Z");
  const b = Date.parse(bKey + "T00:00:00Z");
  return Math.round((b - a) / 86400000);
}

export function defaultState() {
  return {
    coins: 50, // welcome coins, in-app credits only — never cash/token
    streak: 0,
    lastGiftDay: null,
    createsDay: null,
    createsUsedToday: 0,
    quizBest: 0,
    quizDay: null,
    quizScoreToday: null,
    totalCreates: 0,
    totalShares: 0,
    referralsJoined: 0,
    referralAppliedFrom: null,
    lang: "hi",
  };
}

export function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  const s = { ...base, ...raw };
  for (const k of ["coins", "streak", "createsUsedToday", "quizBest", "totalCreates", "totalShares", "referralsJoined"]) {
    s[k] = Number.isFinite(s[k]) && s[k] >= 0 ? Math.floor(s[k]) : base[k];
  }
  if (s.lang !== "hi" && s.lang !== "en") s.lang = "hi";
  return s;
}

// Daily gift: once per calendar day. Consecutive day grows the streak.
export function claimGift(state, now = new Date()) {
  const today = todayKey(now);
  if (state.lastGiftDay === today) {
    return { ok: false, reason: "already-claimed", reward: 0, state };
  }
  const gap = state.lastGiftDay ? dayDiff(state.lastGiftDay, today) : null;
  const streak = gap === 1 ? state.streak + 1 : 1;
  const reward = Math.min(50 + (streak - 1) * 10, 150);
  const next = { ...state, streak, lastGiftDay: today, coins: state.coins + reward };
  return { ok: true, reward, streak, state: next };
}

export function freeCreatesLeft(state, now = new Date()) {
  if (state.createsDay !== todayKey(now)) return FREE_CREATES_PER_DAY;
  return Math.max(0, FREE_CREATES_PER_DAY - state.createsUsedToday);
}

// Spend one create: free quota first, then coins. Fails cleanly if neither.
export function spendCreate(state, now = new Date()) {
  const today = todayKey(now);
  const used = state.createsDay === today ? state.createsUsedToday : 0;
  if (used < FREE_CREATES_PER_DAY) {
    return {
      ok: true, paidWith: "free",
      state: { ...state, createsDay: today, createsUsedToday: used + 1, totalCreates: state.totalCreates + 1 },
    };
  }
  if (state.coins >= CREATE_COIN_COST) {
    return {
      ok: true, paidWith: "coins",
      state: { ...state, createsDay: today, createsUsedToday: used + 1, coins: state.coins - CREATE_COIN_COST, totalCreates: state.totalCreates + 1 },
    };
  }
  return { ok: false, reason: "no-credits", state };
}

export function recordShare(state) {
  return { ...state, totalShares: state.totalShares + 1 };
}

// Deterministic daily pick so every user gets the same 5 questions today.
export function dailyQuestions(bank, now = new Date(), count = QUIZ_QUESTIONS_PER_DAY) {
  const seedStr = todayKey(now);
  let seed = 0;
  for (const ch of seedStr) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const idx = bank.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, Math.min(count, bank.length)).map((i) => bank[i]);
}

export function scoreQuiz(questions, answers) {
  let score = 0;
  questions.forEach((q, i) => { if (answers[i] === q.answer) score += 1; });
  return score;
}

// Coins for quiz only on the first finished play of the day (anti-farm).
export function finishQuiz(state, score, now = new Date()) {
  const today = todayKey(now);
  const firstToday = state.quizDay !== today;
  const reward = firstToday ? score * 10 : 0;
  const next = {
    ...state,
    coins: state.coins + reward,
    quizBest: Math.max(state.quizBest, score),
    quizDay: today,
    quizScoreToday: firstToday ? score : Math.max(state.quizScoreToday ?? 0, score),
  };
  return { state: next, reward, firstToday };
}

export function makeRefCode(identity) {
  const clean = String(identity || "guest").replace(/[^a-zA-Z0-9]/g, "").slice(0, 12);
  return ("lz" + (clean || "guest")).toLowerCase();
}

// Accepts ?startapp=ref_<code>_<kind>, ?ref=<code>, or Telegram start_param.
export function parseReferral({ search = "", startParam = "" } = {}) {
  const fromStart = String(startParam || "").match(/^ref_([a-zA-Z0-9]+)(?:_([a-z]+))?$/);
  if (fromStart) return { code: fromStart[1].toLowerCase(), kind: fromStart[2] || "invite" };
  try {
    const params = new URLSearchParams(search);
    const sa = (params.get("startapp") || "").match(/^ref_([a-zA-Z0-9]+)(?:_([a-z]+))?$/);
    if (sa) return { code: sa[1].toLowerCase(), kind: sa[2] || "invite" };
    const ref = params.get("ref");
    if (ref) return { code: ref.toLowerCase(), kind: params.get("kind") || "invite" };
  } catch { /* malformed query — no referral */ }
  return null;
}

// New user arriving via a friend's link gets a one-time welcome bonus.
export function applyReferral(state, referral, ownCode) {
  if (!referral || !referral.code) return { applied: false, state };
  if (referral.code === ownCode) return { applied: false, reason: "self", state };
  if (state.referralAppliedFrom) return { applied: false, reason: "already", state };
  return {
    applied: true, bonus: REFERRAL_BONUS,
    state: { ...state, coins: state.coins + REFERRAL_BONUS, referralAppliedFrom: referral.code },
  };
}

export function inviteLink(baseUrl, ownCode, kind = "invite") {
  const base = String(baseUrl).split(/[?#]/)[0];
  return `${base}?startapp=ref_${ownCode}_${kind}&ref=${ownCode}&kind=${kind}`;
}

// Seeded demo rows are labelled demo:true — UI must show them as demo data,
// never as real users. The real user's own row is merged in by score.
export const DEMO_LEADERBOARD = [
  { name: "Demo · Aarav", score: 5, demo: true },
  { name: "Demo · Meera", score: 4, demo: true },
  { name: "Demo · Kabir", score: 4, demo: true },
  { name: "Demo · Sana", score: 3, demo: true },
  { name: "Demo · Rohan", score: 2, demo: true },
];

export function leaderboard(userName, userScore) {
  const rows = [...DEMO_LEADERBOARD, { name: userName || "You", score: userScore || 0, demo: false, you: true }];
  rows.sort((a, b) => b.score - a.score || (a.you ? -1 : 1));
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}
