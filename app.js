import {
  normalizeState, claimGift, freeCreatesLeft, spendCreate, recordShare,
  dailyQuestions, scoreQuiz, finishQuiz, makeRefCode, parseReferral,
  applyReferral, inviteLink, leaderboard, todayKey,
  FREE_CREATES_PER_DAY, CREATE_COIN_COST, QUIZ_SECONDS_PER_QUESTION,
} from "./core.js";
import { QUIZ_BANK } from "./quiz-data.js";

const tg = window.Telegram?.WebApp;
const tgUser = tg?.initDataUnsafe?.user || null;
const userName = tgUser?.first_name || "Dost";
const ownCode = makeRefCode(tgUser?.id || tgUser?.username || localStorage.getItem("loopzy-guest-id") || (() => {
  const id = "g" + Math.random().toString(36).slice(2, 9);
  localStorage.setItem("loopzy-guest-id", id);
  return id;
})());

let state = normalizeState(JSON.parse(localStorage.getItem("loopzy-state") || "null"));
function save() { localStorage.setItem("loopzy-state", JSON.stringify(state)); }

// Referral arriving via Telegram start_param or ?startapp= / ?ref=
const referral = parseReferral({ search: location.search, startParam: tg?.initDataUnsafe?.start_param || "" });
const refResult = applyReferral(state, referral, ownCode);
if (refResult.applied) { state = refResult.state; save(); }

const STR = {
  hi: {
    heroTitle: "Photo Magic.<br>Dost Challenge.<br>Daily Gift.",
    heroSub: "Ek tap me photo ko kamaal banao, dost ko harao, roz gift lo.",
    createName: "CREATE", createDesc: "Photo magic banao aur share karo",
    challengeName: "CHALLENGE", challengeDesc: "Aaj ka quiz — dost ko harao",
    giftName: "GIFT", giftDesc: "Roz ka gift aur streak",
    fineprint: "Coins sirf LOOPZY ke andar credits ke liye hain — paisa, token ya earning ka koi vaada nahi.",
    createTitle: "✨ Photo Magic", uploadHint: "Apni photo chuno, magic hum karenge",
    choosePhoto: "📸 Photo Chuno", download: "⬇ Download", share: "Share Karo",
    meraWala: "🔗 “Mera Wala Banao” invite link copy karo",
    challengeTitle: "⚔️ Aaj Ka Challenge",
    quizIntro: "5 sawal. Har sawal 15 second. Score share karo, dost ko harao.",
    startQuiz: "Quiz Shuru Karo", shareScore: "Score Share Karo — Dost Ko Challenge",
    playAgain: "Phir Se Khelo (practice)", leaderboard: "🏅 Leaderboard",
    demoNote: "“Demo” naam wale score sirf demo data hain, asli user nahi.",
    giftTitle: "🎁 Daily Gift", streak: "Streak", claimGift: "Aaj Ka Gift Lo",
    inviteTitle: "👥 Dost Ko Bulao, Dono Ko Coins",
    inviteDesc: "Tumhara link kholne wale dost ko welcome coins milenge.",
    copy: "Copy", shareInvite: "Telegram Par Share Karo",
    statCreates: "Photo banayi", statShares: "Baar share kiya", statBest: "Best quiz score",
    navHome: "Home", navCreate: "Create", navChallenge: "Challenge", navGift: "Gift",
    greeting: (n) => `Namaste, ${n}! 👋 Aaj kya kamaal karna hai?`,
    freeLeft: (n) => `Aaj ${n}/${FREE_CREATES_PER_DAY} free photo bachi`,
    quizDoneMeta: (s) => `Aaj ka score: ${s}/5 🏆`,
    quizTodoMeta: "Aaj ka quiz baki hai ⚔️",
    giftReadyMeta: "Gift ready hai 🎁", giftDoneMeta: (s) => `Streak ${s} din 🔥`,
    refBanner: (b) => `🎉 Dost ke link se aaye ho — ${b} welcome coins mile!`,
    needPhoto: "Pehle photo chuno 📸",
    noCredits: `Credits khatam! Daily gift lo ya dost ko bulao. (Ek photo = ${CREATE_COIN_COST} coins)`,
    createdFree: "Magic ready! Share karo, dost bhi banayega ✨",
    createdCoins: `Magic ready! ${CREATE_COIN_COST} coins lage. Share karo ✨`,
    linkCopied: "Invite link copy ho gaya 🔗",
    giftClaimed: (r, s) => `🎉 +${r} coins mile! Streak ${s} din 🔥 Kal phir aana.`,
    giftAlready: "Aaj ka gift mil chuka hai. Kal phir aana 🎁",
    quizScore: (s) => `Tumhara score: ${s}/5`,
    quizReward: (r) => r > 0 ? `+${r} coins mile 🪙` : "Practice round — coins sirf din ke pehle quiz par milte hain.",
    questionOf: (i, n) => `Sawal ${i}/${n}`,
    sharePhotoText: "Maine LOOPZY par apni photo magic banayi ✨ Tum bhi apna wala banao:",
    shareScoreText: (s) => `⚔️ LOOPZY Challenge me mera score ${s}/5 hai. Kya tum mujhe hara sakte ho?`,
    shareInviteText: "🎁 LOOPZY par roz gift, photo magic aur dost challenge — mere link se aao, welcome coins milenge:",
  },
  en: {
    heroTitle: "Photo Magic.<br>Friend Challenge.<br>Daily Gift.",
    heroSub: "Turn a photo into magic in one tap, beat your friend, claim a daily gift.",
    createName: "CREATE", createDesc: "Make photo magic and share it",
    challengeName: "CHALLENGE", challengeDesc: "Today's quiz — beat your friend",
    giftName: "GIFT", giftDesc: "Daily gift and streak",
    fineprint: "Coins are in-app credits only — no promise of money, tokens or earnings.",
    createTitle: "✨ Photo Magic", uploadHint: "Pick your photo, we do the magic",
    choosePhoto: "📸 Choose Photo", download: "⬇ Download", share: "Share",
    meraWala: "🔗 Copy “Make Mine Too” invite link",
    challengeTitle: "⚔️ Today's Challenge",
    quizIntro: "5 questions. 15 seconds each. Share your score, challenge a friend.",
    startQuiz: "Start Quiz", shareScore: "Share Score — Challenge a Friend",
    playAgain: "Play Again (practice)", leaderboard: "🏅 Leaderboard",
    demoNote: "Rows named “Demo” are demo data, not real users.",
    giftTitle: "🎁 Daily Gift", streak: "Streak", claimGift: "Claim Today's Gift",
    inviteTitle: "👥 Invite Friends, Both Get Coins",
    inviteDesc: "Friends who open your link get welcome coins.",
    copy: "Copy", shareInvite: "Share on Telegram",
    statCreates: "Photos made", statShares: "Times shared", statBest: "Best quiz score",
    navHome: "Home", navCreate: "Create", navChallenge: "Challenge", navGift: "Gift",
    greeting: (n) => `Hi, ${n}! 👋 What magic today?`,
    freeLeft: (n) => `${n}/${FREE_CREATES_PER_DAY} free photos left today`,
    quizDoneMeta: (s) => `Today's score: ${s}/5 🏆`,
    quizTodoMeta: "Today's quiz is waiting ⚔️",
    giftReadyMeta: "Gift is ready 🎁", giftDoneMeta: (s) => `${s}-day streak 🔥`,
    refBanner: (b) => `🎉 You came via a friend's link — ${b} welcome coins added!`,
    needPhoto: "Choose a photo first 📸",
    noCredits: `Out of credits! Claim the daily gift or invite a friend. (1 photo = ${CREATE_COIN_COST} coins)`,
    createdFree: "Magic ready! Share it and your friend will make theirs ✨",
    createdCoins: `Magic ready! Used ${CREATE_COIN_COST} coins. Share it ✨`,
    linkCopied: "Invite link copied 🔗",
    giftClaimed: (r, s) => `🎉 +${r} coins! ${s}-day streak 🔥 Come back tomorrow.`,
    giftAlready: "Today's gift already claimed. Come back tomorrow 🎁",
    quizScore: (s) => `Your score: ${s}/5`,
    quizReward: (r) => r > 0 ? `+${r} coins earned 🪙` : "Practice round — coins only on the first quiz of the day.",
    questionOf: (i, n) => `Question ${i}/${n}`,
    sharePhotoText: "I made my photo magic on LOOPZY ✨ Make yours too:",
    shareScoreText: (s) => `⚔️ My LOOPZY Challenge score is ${s}/5. Can you beat me?`,
    shareInviteText: "🎁 LOOPZY: daily gift, photo magic and friend challenges — join with my link for welcome coins:",
  },
};
const t = () => STR[state.lang];
const $ = (id) => document.getElementById(id);

let toastTimer;
function toast(msg) {
  const el = $("toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
  tg?.HapticFeedback?.notificationOccurred?.("success");
}

// ---------- Navigation ----------
function go(view) {
  for (const v of ["home", "create", "challenge", "gift"]) {
    $("view-" + v).hidden = v !== view;
  }
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));

// ---------- Render ----------
function render() {
  const s = t();
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const v = s[el.dataset.i18n];
    if (typeof v === "string") el.innerHTML = v;
  });
  $("langToggle").textContent = state.lang === "hi" ? "EN" : "हिंदी";
  $("coinBalance").textContent = state.coins;
  $("greeting").textContent = s.greeting(userName);
  $("freeLeftMeta").textContent = s.freeLeft(freeCreatesLeft(state));
  $("quizMeta").textContent = state.quizDay === todayKey() ? s.quizDoneMeta(state.quizScoreToday ?? 0) : s.quizTodoMeta;
  $("giftMeta").textContent = state.lastGiftDay === todayKey() ? s.giftDoneMeta(state.streak) : s.giftReadyMeta;
  $("createMeta").textContent = s.freeLeft(freeCreatesLeft(state)) + ` · 🪙 ${state.coins}`;
  $("streakDays").textContent = state.streak;
  $("claimGiftBtn").disabled = state.lastGiftDay === todayKey();
  $("giftStatus").textContent = state.lastGiftDay === todayKey() ? s.giftAlready : "";
  $("inviteLinkInput").value = inviteLink(location.href, ownCode, "invite");
  $("statCreates").textContent = state.totalCreates;
  $("statShares").textContent = state.totalShares;
  $("statBest").textContent = state.quizBest + "/5";
  renderLeaderboard();
  renderTemplates();
}
function renderLeaderboard() {
  const rows = leaderboard(userName, state.quizBest);
  $("leaderboardList").innerHTML = rows.map((r) =>
    `<li class="${r.you ? "you" : ""}"><span>#${r.rank} ${r.name}${r.you ? " (You)" : ""}</span><b>${r.score}/5</b></li>`).join("");
}
$("langToggle").addEventListener("click", () => {
  state = { ...state, lang: state.lang === "hi" ? "en" : "hi" };
  save(); render();
});

// ---------- CREATE: canvas photo magic ----------
// Phase 1 provider = on-device canvas effects (real result, zero API cost).
// To plug an AI image model later, replace renderMagic() with an API call
// that returns an image and draws it on the same canvas.
const TEMPLATES = [
  { id: "christmas", emoji: "🎄", hi: "Christmas", en: "Christmas" },
  { id: "newyear", emoji: "🎆", hi: "New Year", en: "New Year" },
  { id: "dp", emoji: "😎", hi: "Stylish DP", en: "Stylish DP" },
  { id: "sticker", emoji: "🌟", hi: "Sticker", en: "Sticker" },
  { id: "neon", emoji: "💜", hi: "Neon Glow", en: "Neon Glow" },
  { id: "vintage", emoji: "📷", hi: "Vintage", en: "Vintage" },
];
let selectedTemplate = "christmas";
let sourceImage = null;
let resultReady = false;

function renderTemplates() {
  $("templateRow").innerHTML = TEMPLATES.map((tpl) =>
    `<button type="button" class="template-chip ${tpl.id === selectedTemplate ? "selected" : ""}" data-tpl="${tpl.id}">
       <span class="t-emoji">${tpl.emoji}</span>${tpl[state.lang]}
     </button>`).join("");
  document.querySelectorAll("[data-tpl]").forEach((b) =>
    b.addEventListener("click", () => { selectedTemplate = b.dataset.tpl; renderTemplates(); if (sourceImage) renderMagic(false); }));
}

function drawCover(ctx, img, size) {
  const scale = Math.max(size / img.width, size / img.height);
  const w = img.width * scale, h = img.height * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
}
function gradientOverlay(ctx, size, stops) {
  const g = ctx.createLinearGradient(0, 0, size, size);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
}
function frame(ctx, size, color, width = 26) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.strokeRect(width / 2, width / 2, size - width, size - width);
}
function banner(ctx, size, text, bg) {
  ctx.fillStyle = bg; ctx.fillRect(0, size - 150, size, 150);
  ctx.fillStyle = "#fff"; ctx.font = "900 64px system-ui, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, size / 2, size - 78);
}
function sparkles(ctx, size, glyphs, count = 26) {
  ctx.textAlign = "center";
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    ctx.font = `${34 + rand() * 44}px serif`;
    ctx.globalAlpha = 0.55 + rand() * 0.45;
    ctx.fillText(glyphs[i % glyphs.length], rand() * size, rand() * size);
  }
  ctx.globalAlpha = 1;
}
function watermark(ctx, size) {
  ctx.font = "700 34px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 8;
  ctx.fillText("LOOPZY ✨", size - 36, 54);
  ctx.shadowBlur = 0;
}

function renderMagic(chargeCredit) {
  if (!sourceImage) return;
  if (chargeCredit) {
    const spent = spendCreate(state);
    if (!spent.ok) { toast(t().noCredits); return; }
    state = spent.state; save();
    toast(spent.paidWith === "free" ? t().createdFree : t().createdCoins);
  }
  const canvas = $("photoCanvas");
  const ctx = canvas.getContext("2d");
  const size = canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  if (selectedTemplate === "sticker") {
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 30, 0, Math.PI * 2); ctx.clip();
  }
  const filters = {
    christmas: "saturate(1.25) contrast(1.05)",
    newyear: "saturate(1.3) brightness(1.06)",
    dp: "saturate(1.35) contrast(1.12)",
    sticker: "saturate(1.3)",
    neon: "saturate(1.7) contrast(1.2) hue-rotate(-12deg)",
    vintage: "sepia(.55) contrast(1.05) brightness(1.02)",
  };
  ctx.filter = filters[selectedTemplate] || "none";
  drawCover(ctx, sourceImage, size);
  ctx.filter = "none";
  ctx.restore();

  if (selectedTemplate === "christmas") {
    gradientOverlay(ctx, size, [[0, "rgba(20,90,40,.18)"], [1, "rgba(180,20,40,.22)"]]);
    sparkles(ctx, size, ["❄️", "⭐", "🎄"]);
    frame(ctx, size, "#16a34a"); banner(ctx, size, "🎄 Merry Christmas 🎄", "rgba(153,27,27,.92)");
  } else if (selectedTemplate === "newyear") {
    gradientOverlay(ctx, size, [[0, "rgba(10,10,60,.22)"], [1, "rgba(124,77,255,.25)"]]);
    sparkles(ctx, size, ["🎆", "✨", "🎉"], 32);
    frame(ctx, size, "#fbbf24"); banner(ctx, size, "🎆 Happy New Year 2027 🎆", "rgba(30,27,90,.92)");
  } else if (selectedTemplate === "dp") {
    const ring = ctx.createLinearGradient(0, 0, size, size);
    ring.addColorStop(0, "#ff4ecd"); ring.addColorStop(.5, "#7c4dff"); ring.addColorStop(1, "#22d3ee");
    frame(ctx, size, ring, 44);
    sparkles(ctx, size, ["✨"], 14);
  } else if (selectedTemplate === "sticker") {
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 30, 0, Math.PI * 2);
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 34; ctx.stroke();
    ctx.font = "90px serif"; ctx.textAlign = "center";
    ctx.fillText("🌟", size - 130, 150); ctx.fillText("💖", 130, size - 90);
  } else if (selectedTemplate === "neon") {
    gradientOverlay(ctx, size, [[0, "rgba(255,78,205,.20)"], [1, "rgba(34,211,238,.20)"]]);
    frame(ctx, size, "#ff4ecd", 18); frame(ctx, size - 70, "#22d3ee", 8);
    sparkles(ctx, size, ["💜", "✨"], 18);
  } else if (selectedTemplate === "vintage") {
    gradientOverlay(ctx, size, [[0, "rgba(120,72,20,.16)"], [1, "rgba(60,35,10,.24)"]]);
    frame(ctx, size, "#fef3c7", 54);
  }
  watermark(ctx, size);
  resultReady = true;
  $("canvasEmpty").hidden = true;
  $("downloadBtn").disabled = false;
  $("shareResultBtn").disabled = false;
  render();
}

$("photoInput").addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => { sourceImage = img; renderMagic(true); URL.revokeObjectURL(img.src); };
  img.src = URL.createObjectURL(file);
  e.target.value = "";
});

$("downloadBtn").addEventListener("click", () => {
  if (!resultReady) return toast(t().needPhoto);
  const a = document.createElement("a");
  a.download = `loopzy-${selectedTemplate}.png`;
  a.href = $("photoCanvas").toDataURL("image/png");
  a.click();
});

// ---------- Sharing ----------
// Inside Telegram: t.me/share/url opens Telegram's own share picker.
// (WebApp.shareMessage needs a bot-prepared message id — that arrives with
// the BotFather bot in the next phase.)
async function shareText(text, url) {
  state = recordShare(state); save(); render();
  if (tg?.openTelegramLink) {
    tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    return;
  }
  if (navigator.share) {
    try { await navigator.share({ text, url }); return; } catch { /* user cancelled */ }
  }
  await navigator.clipboard.writeText(`${text} ${url}`);
  toast(t().linkCopied);
}

$("shareResultBtn").addEventListener("click", async () => {
  if (!resultReady) return toast(t().needPhoto);
  const url = inviteLink(location.href, ownCode, "create");
  // Try sharing the actual image file where the platform supports it.
  if (!tg && navigator.canShare) {
    const blob = await new Promise((r) => $("photoCanvas").toBlob(r, "image/png"));
    const file = new File([blob], "loopzy.png", { type: "image/png" });
    if (navigator.canShare({ files: [file] })) {
      state = recordShare(state); save(); render();
      try { await navigator.share({ files: [file], text: `${t().sharePhotoText} ${url}` }); return; } catch { /* fall through */ }
    }
  }
  shareText(t().sharePhotoText, url);
});

$("meraWalaBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(inviteLink(location.href, ownCode, "create"));
  toast(t().linkCopied);
});

// ---------- CHALLENGE: daily quiz ----------
let quiz = null;
$("startQuizBtn").addEventListener("click", startQuiz);
$("playAgainBtn").addEventListener("click", startQuiz);

function startQuiz() {
  quiz = { questions: dailyQuestions(QUIZ_BANK), index: 0, answers: [], timer: null, left: 0 };
  $("quizIntro").hidden = true;
  $("quizResult").hidden = true;
  $("quizPlay").hidden = false;
  showQuestion();
}
function showQuestion() {
  const q = quiz.questions[quiz.index];
  $("quizProgress").textContent = t().questionOf(quiz.index + 1, quiz.questions.length);
  $("quizQuestion").textContent = q[state.lang];
  $("quizOptions").innerHTML = q.options.map((o, i) =>
    `<button type="button" class="quiz-option" data-opt="${i}">${o}</button>`).join("");
  document.querySelectorAll("[data-opt]").forEach((b) =>
    b.addEventListener("click", () => answer(Number(b.dataset.opt))));
  quiz.left = QUIZ_SECONDS_PER_QUESTION;
  updateTimer();
  clearInterval(quiz.timer);
  quiz.timer = setInterval(() => {
    quiz.left -= 0.2;
    if (quiz.left <= 0) { answer(-1); return; }
    updateTimer();
  }, 200);
}
function updateTimer() {
  $("quizTimer").textContent = `⏱ ${Math.ceil(quiz.left)}s`;
  $("timerFill").style.width = `${(quiz.left / QUIZ_SECONDS_PER_QUESTION) * 100}%`;
}
function answer(choice) {
  clearInterval(quiz.timer);
  const q = quiz.questions[quiz.index];
  quiz.answers[quiz.index] = choice;
  document.querySelectorAll("[data-opt]").forEach((b) => {
    const i = Number(b.dataset.opt);
    if (i === q.answer) b.classList.add("correct");
    else if (i === choice) b.classList.add("wrong");
    b.disabled = true;
  });
  tg?.HapticFeedback?.impactOccurred?.("light");
  setTimeout(() => {
    quiz.index += 1;
    if (quiz.index < quiz.questions.length) showQuestion();
    else finishCurrentQuiz();
  }, 850);
}
function finishCurrentQuiz() {
  const score = scoreQuiz(quiz.questions, quiz.answers);
  const done = finishQuiz(state, score);
  state = done.state; save();
  $("quizPlay").hidden = true;
  $("quizResult").hidden = false;
  $("quizScoreLine").textContent = t().quizScore(score);
  $("quizRewardLine").textContent = t().quizReward(done.reward);
  $("shareScoreBtn").onclick = () =>
    shareText(t().shareScoreText(score), inviteLink(location.href, ownCode, "challenge"));
  render();
}

// ---------- GIFT ----------
$("claimGiftBtn").addEventListener("click", () => {
  const res = claimGift(state);
  if (!res.ok) return toast(t().giftAlready);
  state = res.state; save();
  $("giftEmoji").textContent = "🎉";
  toast(t().giftClaimed(res.reward, res.streak));
  render();
});
$("copyInviteBtn").addEventListener("click", async () => {
  await navigator.clipboard.writeText(inviteLink(location.href, ownCode, "invite"));
  toast(t().linkCopied);
});
$("shareInviteBtn").addEventListener("click", () =>
  shareText(t().shareInviteText, inviteLink(location.href, ownCode, "invite")));

// ---------- Init ----------
if (tg) {
  tg.ready();
  tg.expand();
  if (tg.themeParams?.bg_color) document.documentElement.style.setProperty("--bg", tg.themeParams.bg_color);
}
if (refResult.applied) {
  const banner = $("refBanner");
  banner.textContent = t().refBanner(refResult.bonus);
  banner.hidden = false;
}
render();
