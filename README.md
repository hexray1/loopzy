# LOOPZY ✨⚔️🎁

**Photo Magic + Dost Challenge + Daily Gift** — ek bilkul naya Telegram Mini App (Phase 1).

Sirf 3 engine, koi clutter nahi:

1. **CREATE** — photo upload karo, ek tap me Christmas / New Year / Stylish DP / Sticker / Neon / Vintage magic banao, download ya share karo. Har result ke saath “Mera Wala Banao” invite link (referral `startapp` param ke saath).
2. **CHALLENGE** — roz ka 5-sawal quiz (15 sec/sawal, sabke liye same sawal), score share karke dost ko challenge, leaderboard (demo rows clearly “Demo” labelled).
3. **GIFT** — daily gift claim, streak, coins balance, referral link.

Coins sirf app ke andar credits ke liye hain — paisa, token, airdrop ya earning ka koi vaada nahi. Koi betting nahi, koi downloader nahi.

## Tech

- Vanilla HTML/CSS/JS, mobile-first, Hindi/English toggle
- Telegram WebApp JS (`ready`/`expand`, theme, `initData` user naam, `start_param` referral); browser me graceful fallback
- Photo magic Phase 1 me on-device **canvas effects** se real result deta hai (zero API cost). AI image model baad me `renderMagic()` provider ki jagah plug ho sakta hai — architecture ready hai
- State (coins, streak, credits, score) `localStorage` me persist
- Roz 3 free photo, uske baad 20 coins/photo

## Chalao / Test

```bash
npm start   # http://localhost:4173
npm test    # node:test — core logic ke 12 tests
```

## Abhi pending (agle phase)

- BotFather par bot creation + Mini App link (owner ki approval ke baad)
- AI photo generation API (cost/key decision pending)
- Telegram Stars payment extra credits ke liye
- Server-side referral/leaderboard (abhi local + demo data)
