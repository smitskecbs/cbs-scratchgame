// server.js
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// --- Simple healthcheck ---
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "cbs-p2e-games-backend" });
});

/**
 * CBS Spin Wheel – backend logica (versie 1)
 *
 * - Geen wallet, geen CBS transfer (nog niet)
 * - Alleen: random prijs + daily limit per IP
 * - Max 3 spins per dag per IP
 */

const MAX_SPINS_PER_DAY = 3;

// In-memory state: ip -> { date: "YYYY-MM-DD", spins: number }
const spinState = new Map();

/**
 * Kies een prijs met gewichten:
 * - 0 CBS  (40%)
 * - 1 CBS  (30%)
 * - 3 CBS  (15%)
 * - 5 CBS  (10%)
 * - 10 CBS (5%)
 */
const PRIZES = [
  { amount: 0, label: "No luck this time, but you’re still early 🎄" },
  { amount: 1, label: "Nice! You won 1 CBS ✨" },
  { amount: 3, label: "GG! You won 3 CBS ⭐" },
  { amount: 5, label: "Big win! You won 5 CBS 🚀" },
  { amount: 10, label: "WOOOOW! You hit 10 CBS 🔥" },
];

// Zelfde volgorde als PRIZES
const WEIGHTS = [0.4, 0.3, 0.15, 0.1, 0.05];

function pickPrize() {
  const r = Math.random();
  let acc = 0;
  for (let i = 0; i < PRIZES.length; i++) {
    acc += WEIGHTS[i];
    if (r <= acc) return PRIZES[i];
  }
  // fallback, zou theoretisch nooit moeten gebeuren
  return PRIZES[0];
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function getClientKey(req) {
  // simpele key per IP (voor nu)
  // later vervangen we dit door wallet adres
  return req.ip || "unknown";
}

// --- Echte /spin endpoint (zonder payouts) ---
app.post("/spin", (req, res) => {
  const clientKey = getClientKey(req);
  const today = getTodayKey();

  const state = spinState.get(clientKey) || { date: today, spins: 0 };

  // Nieuwe dag? reset spins
  if (state.date !== today) {
    state.date = today;
    state.spins = 0;
  }

  if (state.spins >= MAX_SPINS_PER_DAY) {
    return res.status(429).json({
      ok: false,
      error: "Daily spin limit reached",
      spinsToday: state.spins,
      maxSpinsPerDay: MAX_SPINS_PER_DAY,
    });
  }

  state.spins += 1;
  spinState.set(clientKey, state);

  const prize = pickPrize();

  res.json({
    ok: true,
    prizeAmount: prize.amount,
    prizeLabel: prize.label,
    spinsToday: state.spins,
    spinsLeft: Math.max(0, MAX_SPINS_PER_DAY - state.spins),
    serverDate: today,
  });
});

// Oude mock-route laten we geldig, maar verwijzen naar echte /spin
app.post("/spin/mock", (req, res) => {
  res.json({
    ok: true,
    info: "Use /spin for the real random result.",
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`[CBS P2E] Backend listening on port ${PORT}`);
});
