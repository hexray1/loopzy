import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaultState, normalizeState, claimGift, freeCreatesLeft, spendCreate,
  dailyQuestions, scoreQuiz, finishQuiz, makeRefCode, parseReferral,
  applyReferral, inviteLink, leaderboard, FREE_CREATES_PER_DAY,
} from "../core.js";
import { QUIZ_BANK } from "../quiz-data.js";

const day = (s) => new Date(s + "T10:00:00");

test("gift: first claim gives coins and streak 1", () => {
  const r = claimGift(defaultState(), day("2026-12-14"));
  assert.equal(r.ok, true);
  assert.equal(r.streak, 1);
  assert.equal(r.state.coins, 50 + r.reward);
});

test("gift: same day second claim blocked", () => {
  const first = claimGift(defaultState(), day("2026-12-14"));
  const second = claimGift(first.state, day("2026-12-14"));
  assert.equal(second.ok, false);
  assert.equal(second.state.coins, first.state.coins);
});

test("gift: consecutive day grows streak, gap resets it", () => {
  let s = claimGift(defaultState(), day("2026-12-14")).state;
  s = claimGift(s, day("2026-12-15")).state;
  assert.equal(s.streak, 2);
  s = claimGift(s, day("2026-12-20")).state;
  assert.equal(s.streak, 1);
});

test("create: free quota then coins then blocked", () => {
  let s = { ...defaultState(), coins: 20 };
  for (let i = 0; i < FREE_CREATES_PER_DAY; i++) {
    const r = spendCreate(s, day("2026-12-14"));
    assert.equal(r.ok, true); assert.equal(r.paidWith, "free"); s = r.state;
  }
  assert.equal(freeCreatesLeft(s, day("2026-12-14")), 0);
  const paid = spendCreate(s, day("2026-12-14"));
  assert.equal(paid.paidWith, "coins");
  assert.equal(paid.state.coins, 0);
  const blocked = spendCreate(paid.state, day("2026-12-14"));
  assert.equal(blocked.ok, false);
});

test("create: free quota resets next day", () => {
  let s = defaultState();
  for (let i = 0; i < FREE_CREATES_PER_DAY; i++) s = spendCreate(s, day("2026-12-14")).state;
  assert.equal(freeCreatesLeft(s, day("2026-12-15")), FREE_CREATES_PER_DAY);
});

test("quiz: daily pick is 5, deterministic, valid answers", () => {
  const a = dailyQuestions(QUIZ_BANK, day("2026-12-14"));
  const b = dailyQuestions(QUIZ_BANK, day("2026-12-14"));
  assert.equal(a.length, 5);
  assert.deepEqual(a.map((q) => q.en), b.map((q) => q.en));
  for (const q of QUIZ_BANK) {
    assert.equal(q.options.length, 4);
    assert.ok(q.answer >= 0 && q.answer < 4);
    assert.ok(q.hi && q.en);
  }
});

test("quiz: scoring and first-play-only coin reward", () => {
  const qs = dailyQuestions(QUIZ_BANK, day("2026-12-14"));
  const allRight = qs.map((q) => q.answer);
  assert.equal(scoreQuiz(qs, allRight), 5);
  assert.equal(scoreQuiz(qs, qs.map(() => -1)), 0);
  const first = finishQuiz(defaultState(), 4, day("2026-12-14"));
  assert.equal(first.reward, 40);
  const again = finishQuiz(first.state, 5, day("2026-12-14"));
  assert.equal(again.reward, 0);
  assert.equal(again.state.quizBest, 5);
});

test("referral: parse startapp, ref param and Telegram start_param", () => {
  assert.deepEqual(parseReferral({ search: "?startapp=ref_lzabc_create" }), { code: "lzabc", kind: "create" });
  assert.deepEqual(parseReferral({ search: "?ref=lzxyz&kind=challenge" }), { code: "lzxyz", kind: "challenge" });
  assert.deepEqual(parseReferral({ startParam: "ref_lz99_invite" }), { code: "lz99", kind: "invite" });
  assert.equal(parseReferral({ search: "?foo=bar" }), null);
});

test("referral: bonus once, never for self", () => {
  const own = makeRefCode("12345");
  const self = applyReferral(defaultState(), { code: own }, own);
  assert.equal(self.applied, false);
  const joined = applyReferral(defaultState(), { code: "lzfriend" }, own);
  assert.equal(joined.applied, true);
  assert.equal(joined.state.coins, 80);
  const twice = applyReferral(joined.state, { code: "lzother" }, own);
  assert.equal(twice.applied, false);
});

test("invite link carries startapp referral", () => {
  const link = inviteLink("https://loopzy.example/?old=1", "lzabc", "create");
  assert.equal(link, "https://loopzy.example/?startapp=ref_lzabc_create&ref=lzabc&kind=create");
  assert.deepEqual(parseReferral({ search: new URL(link).search }), { code: "lzabc", kind: "create" });
});

test("leaderboard: demo rows labelled, user merged and ranked", () => {
  const rows = leaderboard("Sir", 5);
  assert.equal(rows[0].you, true);
  assert.ok(rows.filter((r) => r.demo).every((r) => r.name.startsWith("Demo")));
  assert.equal(rows.length, 6);
});

test("normalizeState survives corrupt storage", () => {
  assert.equal(normalizeState(null).coins, 50);
  assert.equal(normalizeState({ coins: -5, lang: "xx" }).coins, 50);
  assert.equal(normalizeState({ coins: 123, lang: "en" }).lang, "en");
});
