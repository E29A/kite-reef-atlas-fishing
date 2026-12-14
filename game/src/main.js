// Kite Reef Atlas — a bright kite-tow fishing game.
// You fish from a little boat under a rainbow kite. The kite tows your lure
// (steer it with A/D), sonar rings spread from the bobber, and hooking a fish
// the instant a ring crosses it builds a Perfect Ring combo that multiplies
// the catch's value. 90 species, 9 waters, 20 baits, 15 rods, 14 days,
// 15 quests — every count comes from data.js.
import { WATERS, SPECIES, BAITS, RODS, QUESTS, WEATHER, DAYS, RARITY } from "./data.js";

const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
let seed = Number(params.get("seed") || 7) >>> 0;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- state ----------
const S = {
  mode: "cast", day: 1, coins: 120, caught: 0, water: 0, bait: 0, rod: 0,
  baitStock: BAITS.map((_, i) => (i === 0 ? 12 : 0)), rodOwned: RODS.map((_, i) => i === 0),
  log: {}, creel: [], questsDone: QUESTS.map(() => false), bestKg: 0, dayEarned: 0,
  power: 0, charging: false, kiteX: 0, bobX: 900, waitT: 0, ringT: 0, combo: 1,
  fish: null, tension: 0.35, stamina: 1, dist: 1, surge: 0, msg: "", msgT: 0,
  weather: 0, holding: false, t: 0, castAnim: 0, visited: new Set([0]),
};
function save() { try { localStorage.setItem("kite-reef-atlas", JSON.stringify({ ...S, visited: [...S.visited], fish: null })); } catch {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem("kite-reef-atlas"));
    if (d && !SHOT) Object.assign(S, d, { mode: "cast", fish: null, visited: new Set(d.visited || [0]) });
  } catch {}
}
load();

// Staged screenshot state: one shared, believable mid-season moment so all
// four shots agree with each other (day 9, 143 caught, 51 of 90 species).
if (SHOT) {
  Object.assign(S, { day: 9, coins: 1486, caught: 143, water: 4, bait: 9, rod: 5, weather: 2, bestKg: 18.4, combo: 4 });
  S.baitStock = BAITS.map((_, i) => (i <= 9 ? 6 : 0));
  S.rodOwned = RODS.map((_, i) => i <= 5);
  for (let i = 0; i < 51; i++) S.log[i] = 1 + (i % 5);
  S.creel = [44, 23, 8, 71].map((i) => ({ sp: i, kg: SPECIES[i].baseKg * 1.6, coins: Math.round(SPECIES[i].price * 2.2) }));
  S.questsDone = QUESTS.map((_, i) => i < 7);
  S.fish = { sp: 49, kg: 18.4, coins: 1420 }; // Admiral Kitewind, the Kitewind legend
  S.mode = { cast: "cast", fight: "fight", catch: "catch", market: "market" }[SHOT] || "cast";
  S.power = 0.72; S.tension = 0.62; S.stamina = 0.45; S.dist = 0.55; S.t = 2.35;
}

// ---------- audio (tiny WebAudio bleeps, no assets) ----------
let AC = null;
function beep(f, d = 0.09, type = "sine", g = 0.05) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.value = f; gn.gain.setValueAtTime(g, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + d);
    o.connect(gn).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch {}
}

// ---------- drawing helpers ----------
function rr(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(s, x, y, size, color = "#12324a", align = "center", weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function grad(y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
}

// The hero fish: one big, friendly, instantly readable shape used everywhere.
function drawFish(x, y, len, hue, flip = 1, tilt = 0, shiny = false) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(flip, 1);
  const h = len * 0.42;
  // tail
  ctx.fillStyle = `hsl(${hue} 85% 52%)`;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0); ctx.lineTo(-len * 0.58, -h * 0.62); ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.58, h * 0.62);
  ctx.closePath(); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, `hsl(${hue} 90% 62%)`); g.addColorStop(0.55, `hsl(${hue} 85% 52%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360} 85% 45%)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.72, len * 0.34, -h * 0.28);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.34, h * 0.3);
  ctx.quadraticCurveTo(-len * 0.05, h * 0.72, -len * 0.38, 0);
  ctx.fill();
  // belly
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.beginPath(); ctx.ellipse(len * 0.08, h * 0.24, len * 0.3, h * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  // stripes, clipped to the body
  ctx.save(); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,.4)";
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(-len * 0.2 + i * len * 0.16, 0); ctx.rotate(0.35); ctx.fillRect(-len * 0.035, -h, len * 0.07, h * 2); ctx.restore(); }
  ctx.restore();
  // dorsal + side fin
  ctx.fillStyle = `hsl(${(hue + 50) % 360} 90% 58%)`;
  ctx.beginPath(); ctx.moveTo(-len * 0.12, -h * 0.42); ctx.quadraticCurveTo(len * 0.05, -h * 0.8, len * 0.22, -h * 0.4); ctx.quadraticCurveTo(len * 0.02, -h * 0.3, -len * 0.12, -h * 0.42); ctx.fill();
  ctx.beginPath(); ctx.ellipse(len * 0.02, h * 0.18, len * 0.11, h * 0.13, -0.6, 0, Math.PI * 2); ctx.fill();
  // eye + smile
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(len * 0.32, -h * 0.12, len * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#12324a"; ctx.beginPath(); ctx.arc(len * 0.345, -h * 0.12, len * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(len * 0.355, -h * 0.16, len * 0.011, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#12324a"; ctx.lineWidth = Math.max(2, len * 0.012); ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(len * 0.4, h * 0.1, len * 0.07, 0.2, 1.5); ctx.stroke();
  if (shiny) { ctx.fillStyle = "#ffd23f"; for (const [sx, sy] of [[-0.3, -0.5], [0.15, -0.62], [0.45, -0.3], [-0.05, 0.55]]) star(sx * len, sy * h, len * 0.045); }
  ctx.restore();
}
function star(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rad = i % 2 ? r * 0.4 : r; ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}
function cloud(x, y, s) {
  ctx.fillStyle = "rgba(255,255,255,.95)";
  for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill(); }
}
function kite(x, y, s = 1) {
  const cols = ["#ff5d5d", "#ffb03a", "#ffd23f", "#3ecf6e", "#2a9df4"];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.18);
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-44 + i * 22, 0); ctx.lineTo(-33 + i * 22, 0); ctx.closePath(); ctx.fill(); });
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(-44 + i * 22, 0); ctx.lineTo(-33 + i * 22, 0); ctx.closePath(); ctx.fill(); });
  ctx.globalAlpha = 1; ctx.strokeStyle = "rgba(18,50,74,.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(44, 0); ctx.lineTo(0, 64); ctx.lineTo(-44, 0); ctx.closePath(); ctx.stroke();
  ctx.restore();
  // bow tail
  ctx.strokeStyle = "rgba(18,50,74,.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y + 60 * s);
  ctx.quadraticCurveTo(x - 46 * s, y + 105 * s, x - 30 * s, y + 150 * s); ctx.stroke();
  cols.forEach((c, i) => { ctx.fillStyle = c; const bx = x - (22 + i * 3) * s, by = y + (82 + i * 17) * s; ctx.save(); ctx.translate(bx, by); ctx.rotate(0.5); ctx.fillRect(-9 * s, -4 * s, 18 * s, 8 * s); ctx.restore(); });
}
function fisherBoat(x, y, s = 1, rodAngle = -0.7) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // hull
  ctx.fillStyle = "#ff5d5d"; ctx.beginPath(); ctx.moveTo(-118, 0); ctx.lineTo(118, 0); ctx.lineTo(84, 46); ctx.lineTo(-78, 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillRect(-118, -10, 236, 12);
  ctx.fillStyle = "#12324a"; text("ATLAS", 0, 24, 19, "#fff");
  // fisher: round, friendly, big hat — readable at thumbnail size
  ctx.fillStyle = "#147d8a"; rr(-26, -96, 54, 88, 20, "#147d8a");           // jacket
  ctx.fillStyle = "#ffd23f"; ctx.fillRect(-26, -34, 54, 10);                 // belt
  ctx.fillStyle = "#f2b183"; ctx.beginPath(); ctx.arc(2, -122, 27, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = "#12324a"; ctx.beginPath(); ctx.arc(12, -126, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#12324a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(10, -114, 9, 0.15, 1.4); ctx.stroke();
  ctx.fillStyle = "#ffb03a"; ctx.beginPath(); ctx.ellipse(2, -146, 44, 10, 0, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.arc(2, -146, 25, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#ff5d5d"; ctx.fillRect(-23, -152, 50, 8);
  // arm + rod
  ctx.strokeStyle = "#147d8a"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(18, -78); ctx.lineTo(58, -58); ctx.stroke();
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 6;
  const tipX = 58 + Math.cos(rodAngle) * 190, tipY = -58 + Math.sin(rodAngle) * 190;
  ctx.beginPath(); ctx.moveTo(40, -48); ctx.quadraticCurveTo(58 + Math.cos(rodAngle) * 110, -58 + Math.sin(rodAngle) * 110 - 14, tipX, tipY); ctx.stroke();
  ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(52, -52, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return { tipX: x + (58 + Math.cos(rodAngle) * 190) * s, tipY: y + (-58 + Math.sin(rodAngle) * 190) * s };
}

// ---------- shared chrome: one clean top bar + scope pills ----------
function scopePills(y) {
  const items = [`${SPECIES.length} SPECIES`, `${WATERS.length} WATERS`, `${BAITS.length} BAITS`, `${RODS.length} RODS`, `${QUESTS.length} QUESTS`];
  const w = 172, gap = 12, x0 = (W - items.length * w - (items.length - 1) * gap) / 2;
  items.forEach((s, i) => { rr(x0 + i * (w + gap), y, w, 38, 19, "rgba(255,255,255,.94)"); text(s, x0 + i * (w + gap) + w / 2, y + 20, 19, "#0b5e78"); });
}
function topBar(title) {
  rr(18, 14, W - 36, 62, 18, "rgba(255,255,255,.94)");
  text(title, 42, 46, 31, "#0b3d5c", "left", 900);
  const found = Object.keys(S.log).length;
  const chips = [`DAY ${S.day}/${DAYS}`, `${S.coins} coins`, `Caught ${S.caught}`, `Species ${found}/${SPECIES.length}`];
  let x = W - 42;
  for (let i = chips.length - 1; i >= 0; i--) {
    ctx.font = `800 20px "Trebuchet MS", sans-serif`;
    const w = ctx.measureText(chips[i]).width + 34;
    x -= w; rr(x, 26, w, 38, 19, i === 0 ? "#ffd23f" : "#e3f4fb");
    text(chips[i], x + w / 2, 46, 20, "#0b3d5c"); x -= 10;
  }
}
function footer(s) {
  rr(18, H - 56, W - 36, 42, 14, "rgba(11,61,92,.92)");
  text(s, W / 2, H - 34, 21, "#fff");
}
function rings(x, y, t, big = false) {
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.55 + i / 3) % 1), r = 14 + p * (big ? 150 : 92);
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - p)})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
}
function splash(x, y, s = 1) {
  ctx.fillStyle = "rgba(255,255,255,.95)";
  for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI, r = (34 + (i % 4) * 16) * s; ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, (4 + (i % 3) * 2.4) * s, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.ellipse(x, y, 74 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
}

// ---------- scenes ----------
function sceneCast() {
  const wtr = WATERS[S.water];
  ctx.fillStyle = grad(0, 470, [[0, wtr.sky], [0.7, "#eaf9ff"], [1, "#fff3d6"]]); ctx.fillRect(0, 0, W, 470);
  ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(1140, 150, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,210,63,.3)"; ctx.beginPath(); ctx.arc(1140, 150, 82, 0, Math.PI * 2); ctx.fill();
  cloud(210, 150, 1); cloud(1010, 110, 0.8); cloud(640, 96, 0.65);
  // pale island hills
  ctx.fillStyle = "#9fd8c9"; ctx.beginPath(); ctx.moveTo(0, 470); ctx.quadraticCurveTo(240, 372, 520, 470); ctx.quadraticCurveTo(860, 390, 1280, 470); ctx.closePath(); ctx.fill();
  // sea
  ctx.fillStyle = grad(455, H, [[0, wtr.sea], [1, wtr.deep]]); ctx.fillRect(0, 455, W, H - 455);
  ctx.fillStyle = "rgba(255,255,255,.55)";
  for (let i = 0; i < 26; i++) { const x = (i * 173) % W, y = 486 + ((i * 67) % 170); rr(x, y, 42 + (i % 3) * 22, 5, 3, "rgba(255,255,255,.45)"); }
  // kite + its tow string down to the lure: the signature mechanic, on cover
  const kx = 560 + S.kiteX + Math.sin(S.t * 0.9) * 14, ky = 168 + Math.cos(S.t * 1.2) * 8;
  kite(kx, ky, 1.05);
  const bobX = S.mode === "cast" ? 930 : S.bobX, bobY = 512;
  ctx.strokeStyle = "rgba(18,50,74,.45)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(kx, ky + 58); ctx.quadraticCurveTo(760, 330, bobX, bobY - 8); ctx.stroke();
  // boat + fisher
  const tip = fisherBoat(300, 486, 1.12, S.mode === "cast" ? -0.62 - S.power * 0.25 : -0.85);
  // cast arc dots to the bobber
  ctx.fillStyle = "#ff7a1a";
  for (let i = 1; i < 12; i++) { const p = i / 12, x = lerp(tip.tipX, bobX, p), y = lerp(tip.tipY, bobY, p) - Math.sin(p * Math.PI) * 150; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill(); }
  // THE hero: a huge fish leaping at the lure, centre-right, nothing behind it
  const leap = SHOT ? 0 : Math.sin(S.t * 1.6) * 10;
  drawFish(880, 392 + leap, 470, 205, 1, -0.32, true);
  splash(760, 500, 1.15); splash(1010, 508, 0.8);
  rings(bobX, bobY + 6, S.t, true);
  // bobber
  ctx.fillStyle = "#ff5d5d"; ctx.beginPath(); ctx.arc(bobX, bobY - 6, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bobX, bobY - 6, 13, 0, Math.PI); ctx.fill();
  // water selector: nine big numbered dots, current one filled
  WATERS.forEach((w, i) => {
    const x = 70 + i * 52, y = 116;
    ctx.fillStyle = i === S.water ? "#ffd23f" : "rgba(255,255,255,.85)";
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
    text(String(i + 1), x, y + 1, 19, "#0b3d5c");
  });
  text(`${S.water + 1}. ${wtr.name} · ${WEATHER[S.weather]}`, 48, 156, 21, "#0b3d5c", "left");
  topBar("KITE REEF ATLAS");
  // cast power + scope
  rr(390, 548, 500, 44, 22, "rgba(255,255,255,.94)");
  rr(404, 560, 472 * clamp(S.power, 0.04, 1), 20, 10, "#ffb03a");
  text("CAST POWER", 640, 571, 19, "#0b3d5c");
  scopePills(648 - 38);
  footer(S.mode === "cast" ? "Hold SPACE / mouse to charge · release to cast · A/D steers the kite" : "Watch the rings — hook when a ring crosses the fish!");
}

function sceneFight() {
  const sp = SPECIES[S.fish.sp];
  ctx.fillStyle = grad(0, H, [[0, "#7fd8e8"], [0.35, "#1fb6c9"], [1, "#0b7f9e"]]); ctx.fillRect(0, 0, W, H);
  // soft light rays + pale background fish (depth without darkness)
  ctx.fillStyle = "rgba(255,255,255,.13)";
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(180 + i * 240, 0); ctx.rotate(0.28); ctx.fillRect(-34, 0, 68, H); ctx.restore(); }
  drawFish(210, 300, 150, 195, 1, 0.05); drawFish(1120, 470, 180, 175, -1, -0.04); drawFish(1050, 240, 110, 210, -1, 0);
  ctx.globalAlpha = 0.5; drawFish(170, 470, 120, 160, 1, 0); ctx.globalAlpha = 1;
  // surface + boat hull + line
  ctx.fillStyle = "#eaf9ff"; ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = "#ff5d5d"; ctx.beginPath(); ctx.moveTo(56, 92); ctx.lineTo(316, 92); ctx.lineTo(282, 140); ctx.lineTo(92, 140); ctx.closePath(); ctx.fill();
  text("ATLAS", 186, 117, 22, "#fff");
  const fx = 700, fy = 380 + Math.sin(S.t * 2.2) * 12;
  ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, 100); ctx.quadraticCurveTo(560, 220, fx + 215, fy - 26); ctx.stroke();
  rings(310, 142, S.t);
  // hero fish, enormous and central
  drawFish(fx, fy, 580, sp.hue, 1, Math.sin(S.t * 2.2) * 0.05, sp.rarity >= 3);
  // bubbles
  ctx.fillStyle = "rgba(255,255,255,.7)";
  for (let i = 0; i < 22; i++) { const x = (i * 211) % W, y = H - ((i * 97 + S.t * 46) % 560); ctx.beginPath(); ctx.arc(x, y, 3 + (i % 4) * 2, 0, Math.PI * 2); ctx.fill(); }
  // name plate + combo badge
  rr(340, 104, 600, 76, 18, "rgba(255,255,255,.95)");
  text(`${sp.name} · ${RARITY[sp.rarity]} · ${S.fish.kg.toFixed(1)} kg`, 640, 130, 28, "#0b3d5c", "center", 900);
  rr(1010, 104, 232, 76, 18, "#ffd23f");
  text(`PERFECT RING x${S.combo}`, 1126, 143, 24, "#7a4a00", "center", 900);
  text(`${SPECIES.length} species · ${WATERS.length} waters · ${BAITS.length} baits · ${RODS.length} rods · ${QUESTS.length} quests`, 640, 162, 18, "#0b5e78");
  // tension + stamina: two huge readable bars
  rr(190, 566, 900, 40, 20, "rgba(255,255,255,.95)");
  rr(202, 576, 876 * 0.55, 20, 10, "#3ecf6e"); rr(202 + 876 * 0.55, 576, 876 * 0.27, 20, 0, "#ffb03a"); rr(202 + 876 * 0.82, 576, 876 * 0.18, 20, 10, "#ff5d5d");
  const nx = 202 + 876 * clamp(S.tension, 0, 1);
  ctx.fillStyle = "#0b3d5c"; ctx.beginPath(); ctx.moveTo(nx, 562); ctx.lineTo(nx - 11, 542); ctx.lineTo(nx + 11, 542); ctx.closePath(); ctx.fill();
  text("LINE TENSION — release in the red!", 196, 552, 20, "#fff", "left");
  rr(390, 618, 500, 26, 13, "rgba(255,255,255,.9)");
  rr(396, 623, 488 * clamp(S.stamina, 0, 1), 16, 8, "#2a9df4");
  text("FISH STAMINA", 408, 632, 16, "#ffffff", "left");
  topBar("KITE REEF ATLAS");
  footer("Hold SPACE / mouse to reel · release when the fish surges");
}

function sceneCatch() {
  ctx.fillStyle = grad(0, H, [[0, "#fff7e0"], [1, "#ffe9c9"]]); ctx.fillRect(0, 0, W, H);
  const sp = SPECIES[S.fish.sp], found = Object.keys(S.log).length;
  // sunburst behind the hero fish
  ctx.save(); ctx.translate(330, 350);
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? "rgba(255,210,63,.5)" : "rgba(255,176,58,.35)"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 252, i * Math.PI / 8, (i + 1) * Math.PI / 8); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(330, 350, 196, 0, Math.PI * 2); ctx.fill();
  drawFish(330, 350, 430, sp.hue, 1, -0.06, true);
  rr(150, 108, 360, 52, 16, "#ff5d5d"); text("NEW SPECIES!", 330, 135, 30, "#fff", "center", 900);
  text(sp.name, 330, 554, 38, "#0b3d5c", "center", 900);
  text(`${RARITY[sp.rarity]} · ${S.fish.kg.toFixed(1)} kg · ${S.fish.coins} coins · Ring x${S.combo}`, 330, 590, 23, "#0b5e78");
  // logbook: the full 90-cell atlas grid, filled cells in species colours
  rr(640, 104, 600, 492, 20, "#ffffff");
  text(`ATLAS LOGBOOK — ${found}/${SPECIES.length} species`, 940, 140, 26, "#0b3d5c", "center", 900);
  for (let i = 0; i < SPECIES.length; i++) {
    const col = i % 10, row = Math.floor(i / 10), x = 678 + col * 56, y = 176 + row * 44;
    const got = S.log[i] !== undefined;
    rr(x, y, 48, 36, 9, got ? `hsl(${SPECIES[i].hue} 85% 62%)` : "#e8eef2");
    if (got) drawFish(x + 24, y + 18, 34, SPECIES[i].hue, 1, 0);
    else text("?", x + 24, y + 19, 17, "#9db4c2");
  }
  text(`Caught ${S.caught} fish · Creel ${S.creel.length + 1} · Best ${S.bestKg.toFixed(1)} kg`, 940, 578, 22, "#0b5e78");
  topBar("KITE REEF ATLAS");
  scopePills(648 - 38);
  footer("SPACE / click to keep fishing · L logbook · M market");
}

function sceneMarket() {
  ctx.fillStyle = grad(0, H, [[0, "#c9f2ff"], [0.55, "#fff3d6"], [1, "#ffe3a3"]]); ctx.fillRect(0, 0, W, H);
  // striped awning
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#ff5d5d"; ctx.fillRect(i * 80, 84, 80, 54); }
  ctx.fillStyle = "rgba(0,0,0,.06)"; ctx.fillRect(0, 138, W, 10);
  const creelValue = S.creel.reduce((a, c) => a + c.coins, 0);
  // left stall: 20 baits as a clean icon wall
  rr(36, 168, 392, 420, 20, "#ffffff");
  text(`BAITS — ${BAITS.length}`, 232, 202, 27, "#0b3d5c", "center", 900);
  BAITS.forEach((b, i) => {
    const x = 76 + (i % 5) * 74, y = 248 + Math.floor(i / 5) * 76;
    ctx.fillStyle = `hsl(${b.hue} 85% 62%)`; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    drawFish(x, y, 38, b.hue, 1, 0);
    text(`${b.price}c`, x, y + 40, 16, "#0b5e78");
    if (i === S.bait) { ctx.strokeStyle = "#ffb03a"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 31, 0, Math.PI * 2); ctx.stroke(); }
  });
  text(BAITS[S.bait].name + ` x${S.baitStock[S.bait]}`, 232, 562, 21, "#0b3d5c");
  // middle stall: 15 rods on a rack
  rr(452, 168, 330, 420, 20, "#ffffff");
  text(`RODS — ${RODS.length}`, 617, 202, 27, "#0b3d5c", "center", 900);
  RODS.forEach((r, i) => {
    const x = 492 + i * 19;
    ctx.strokeStyle = S.rodOwned[i] ? `hsl(${r.hue} 80% 45%)` : "#c4d3dd"; ctx.lineWidth = i === S.rod ? 7 : 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, 520); ctx.quadraticCurveTo(x + 6, 380, x + 26, 248); ctx.stroke();
    ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(x + 2, 492, 6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = "#d9c8a9"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(478, 528); ctx.lineTo(756, 528); ctx.stroke();
  text(RODS[S.rod].name, 617, 556, 21, "#0b3d5c");
  text(`${S.rodOwned.filter(Boolean).length} owned · next rod ${RODS[S.rodOwned.findIndex((o) => !o)]?.price ?? "—"}c`, 617, 582, 17, "#0b5e78");
  // right stall: what the day was worth, in big numbers
  rr(806, 168, 438, 420, 20, "#0b3d5c");
  text(`DAY ${S.day} CREEL`, 1025, 202, 27, "#ffd23f", "center", 900);
  S.creel.forEach((c, i) => {
    const y = 252 + i * 58;
    drawFish(862, y, 74, SPECIES[c.sp].hue, 1, 0);
    text(SPECIES[c.sp].name, 916, y - 10, 20, "#fff", "left");
    text(`${c.kg.toFixed(1)} kg`, 916, y + 16, 17, "#bfe8ff", "left");
    text(`${c.coins}c`, 1206, y, 22, "#ffd23f", "right");
  });
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(840, 486); ctx.lineTo(1210, 486); ctx.stroke();
  text("Day's worth", 846, 522, 24, "#fff", "left");
  text(`${creelValue} coins`, 1206, 522, 30, "#ffd23f", "right", 900);
  text(`Quests ${S.questsDone.filter(Boolean).length}/${QUESTS.length} · ${QUESTS[S.questsDone.findIndex((q) => !q)] || "All quests done!"}`, 1025, 562, 19, "#bfe8ff");
  topBar("KITE REEF ATLAS — MARKET");
  scopePills(648 - 38);
  footer("B buy bait · R buy rod · S sell creel · N next day · SPACE back to the boat");
}

function sceneLog() {
  ctx.fillStyle = "#fff7e0"; ctx.fillRect(0, 0, W, H);
  const found = Object.keys(S.log).length;
  text(`ATLAS LOGBOOK — ${found}/${SPECIES.length} species`, W / 2, 120, 34, "#0b3d5c", "center", 900);
  SPECIES.forEach((sp, i) => {
    const x = 92 + (i % 10) * 112, y = 176 + Math.floor(i / 10) * 52, got = S.log[i] !== undefined;
    rr(x - 50, y - 22, 100, 44, 10, got ? `hsl(${sp.hue} 85% 80%)` : "#e8eef2");
    if (got) drawFish(x, y, 62, sp.hue, 1, 0); else text("?", x, y, 20, "#9db4c2");
  });
  topBar("KITE REEF ATLAS");
  footer("L / SPACE to return to the boat");
}
function sceneEnd() {
  ctx.fillStyle = grad(0, H, [[0, "#bfe8ff"], [1, "#fff3d6"]]); ctx.fillRect(0, 0, W, H);
  drawFish(640, 330, 560, 42, 1, -0.08, true);
  text("ATLAS WEIGH-IN", 640, 128, 54, "#0b3d5c", "center", 900);
  text(`Best fish ${S.bestKg.toFixed(1)} kg · Caught ${S.caught} · Species ${Object.keys(S.log).length}/${SPECIES.length} · ${S.coins} coins`, 640, 540, 28, "#0b5e78");
  text(S.bestKg >= 14 ? "The kite dips its ribbon to you, Atlas Fisher." : "A fine season. The legends are still out there.", 640, 586, 24, "#0b3d5c");
  topBar("KITE REEF ATLAS");
  footer("SPACE to start a new 14-day season");
}

// ---------- game logic ----------
function pickSpecies() {
  const pool = SPECIES.filter((s) => s.water === S.water);
  const luck = BAITS[S.bait].power * (0.7 + S.power * 0.8) * (S.weather === 2 ? 1.35 : 1);
  let roll = rnd() * 100 / luck;
  const tier = roll < 2.2 ? 4 : roll < 9 ? 3 : roll < 26 ? 2 : roll < 55 ? 1 : 0;
  const cands = pool.filter((s) => s.rarity === tier);
  return cands[Math.floor(rnd() * cands.length)] || pool[0];
}
function cast() {
  if (S.baitStock[S.bait] <= 0) { S.msg = "Out of that bait — press M for the market"; beep(180, 0.15, "square"); return; }
  S.baitStock[S.bait]--; S.mode = "wait"; S.bobX = 620 + S.power * 420 + S.kiteX;
  S.waitT = 1.2 + rnd() * 2.6 / BAITS[S.bait].power; S.ringT = 0; beep(520, 0.12, "sine");
}
function hook() {
  // Perfect Ring: how close the expanding ring is to the fish when you strike.
  const phase = (S.ringT * 0.55) % 1;
  S.combo = phase > 0.78 && phase < 0.97 ? 5 : phase > 0.6 ? 3 : phase > 0.4 ? 2 : 1;
  const sp = pickSpecies();
  const kg = sp.baseKg * (0.7 + rnd() * 0.9);
  S.fish = { sp: SPECIES.indexOf(sp), kg, coins: Math.round(sp.price * (kg / sp.baseKg) * (1 + (S.combo - 1) * 0.35)) };
  S.mode = "fight"; S.tension = 0.35; S.stamina = 1; S.dist = 1; S.surge = 0;
  beep(S.combo >= 3 ? 880 : 440, 0.14, "triangle", 0.07);
}
function landFish() {
  const sp = SPECIES[S.fish.sp];
  S.caught++; S.creel.push({ ...S.fish }); S.bestKg = Math.max(S.bestKg, S.fish.kg);
  S.log[S.fish.sp] = (S.log[S.fish.sp] || 0) + 1;
  checkQuests(); S.mode = "catch"; beep(660, 0.12, "triangle", 0.07); setTimeout(() => beep(990, 0.16, "triangle", 0.07), 110);
  save();
}
function checkQuests() {
  const found = Object.keys(S.log).length, sp = S.fish ? SPECIES[S.fish.sp] : null;
  const done = [S.caught >= 5, sp && sp.rarity >= 2, S.combo >= 3, S.dayEarned >= 200, found >= 10,
    S.bestKg >= 5, S.visited.size >= 3, S.combo >= 5, sp && sp.rarity >= 3, S.dayEarned >= 800,
    found >= 40, S.bestKg >= 12, S.rodOwned.filter(Boolean).length >= 2, sp && sp.rarity >= 4, false];
  done.forEach((d, i) => { if (d && !S.questsDone[i]) { S.questsDone[i] = true; S.coins += 60 + i * 25; S.msg = `Quest done: ${QUESTS[i]}`; } });
}
function nextDay() {
  if (S.day >= DAYS) { S.questsDone[14] = S.bestKg >= 14; S.mode = "end"; save(); return; }
  S.day++; S.dayEarned = 0; S.weather = Math.floor(rnd() * WEATHER.length); S.mode = "cast"; S.power = 0; save();
}
function update(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (keys.has("a") || keys.has("arrowleft")) S.kiteX = clamp(S.kiteX - 260 * dt, -190, 190);
  if (keys.has("d") || keys.has("arrowright")) S.kiteX = clamp(S.kiteX + 260 * dt, -190, 190);
  if (S.mode === "cast" && S.charging) S.power = clamp(S.power + dt * 0.85, 0, 1);
  if (S.mode === "wait") {
    S.ringT += dt; S.waitT -= dt;
    if (S.waitT <= 0) { S.mode = "bite"; S.waitT = 1.15; beep(1180, 0.1, "square", 0.06); }
  } else if (S.mode === "bite") {
    S.ringT += dt; S.waitT -= dt;
    if (S.waitT <= 0) { S.mode = "cast"; S.power = 0; S.msg = "It slipped away…"; }
  } else if (S.mode === "fight" && S.fish) {
    const sp = SPECIES[S.fish.sp];
    S.surge -= dt;
    if (S.surge < -1.6 - rnd() * 1.6) S.surge = 0.75; // fish lunges
    const lunging = S.surge > 0;
    if (S.holding) { S.dist -= dt * 0.16 * RODS[S.rod].power; S.tension += dt * (lunging ? 0.85 : 0.3) * sp.fight; S.stamina -= dt * 0.09; }
    else { S.tension -= dt * 0.55; S.dist += dt * 0.02; }
    S.tension = clamp(S.tension, 0, 1.05);
    if (S.tension >= 1) { S.mode = "cast"; S.power = 0; S.msg = "The line snapped!"; beep(140, 0.25, "sawtooth", 0.06); }
    else if (S.dist <= 0 || S.stamina <= 0) landFish();
  }
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (S.mode === "fight") sceneFight();
  else if (S.mode === "catch") sceneCatch();
  else if (S.mode === "market") sceneMarket();
  else if (S.mode === "log") sceneLog();
  else if (S.mode === "end") sceneEnd();
  else sceneCast();
  if (S.mode === "bite") { rr(500, 210, 280, 64, 18, "#ff5d5d"); text("BITE! HOOK IT!", 640, 243, 34, "#fff", "center", 900); }
  if (S.msg && S.msgT > 0) { rr(340, 88, 600, 44, 14, "rgba(11,61,92,.92)"); text(S.msg, 640, 111, 20, "#fff"); }
  const el = document.getElementById("status");
  if (el) el.textContent = `Day ${S.day}, ${S.mode}, caught ${S.caught}, species ${Object.keys(S.log).length} of ${SPECIES.length}`;
}

// ---------- input: keyboard and mouse both play the whole game ----------
const keys = new Set();
function press() {
  if (S.mode === "cast") { S.charging = true; S.power = 0; }
  else if (S.mode === "bite" || S.mode === "wait") { if (S.mode === "bite") hook(); }
  else if (S.mode === "fight") S.holding = true;
  else if (S.mode === "catch" || S.mode === "log") { S.mode = "cast"; S.power = 0; }
  else if (S.mode === "market") { S.mode = "cast"; S.power = 0; }
  else if (S.mode === "end") { localStorage.removeItem("kite-reef-atlas"); location.reload(); }
}
function release() {
  if (S.mode === "cast" && S.charging) { S.charging = false; cast(); }
  S.holding = false;
}
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase(); keys.add(k);
  if (k === " ") { e.preventDefault(); if (!e.repeat) press(); }
  if (k >= "1" && k <= "9") {
    const i = Number(k) - 1;
    if (S.coins + S.creel.reduce((a, c) => a + c.coins, 0) >= WATERS[i].unlock || S.visited.has(i)) { S.water = i; S.visited.add(i); beep(600, 0.07); }
    else { S.msg = `${WATERS[i].name} opens at ${WATERS[i].unlock} coins of worth`; S.msgT = 2.4; }
  }
  if (k === "q") { do { S.bait = (S.bait + 1) % BAITS.length; } while (S.baitStock[S.bait] <= 0 && S.bait !== 0); S.msg = `Bait: ${BAITS[S.bait].name} x${S.baitStock[S.bait]}`; S.msgT = 1.8; }
  if (k === "e") { do { S.rod = (S.rod + 1) % RODS.length; } while (!S.rodOwned[S.rod]); S.msg = `Rod: ${RODS[S.rod].name}`; S.msgT = 1.8; }
  if (k === "m") S.mode = S.mode === "market" ? "cast" : "market";
  if (k === "l") S.mode = S.mode === "log" ? "cast" : "log";
  if (S.mode === "market") {
    if (k === "b") { const b = BAITS.findIndex((x, i) => S.baitStock[i] < 9 && S.coins >= x.price); if (b >= 0) { S.coins -= BAITS[b].price; S.baitStock[b] += 5; S.bait = b; beep(740, 0.08); } }
    if (k === "r") { const r = RODS.findIndex((x, i) => !S.rodOwned[i] && S.coins >= x.price); if (r >= 0) { S.coins -= RODS[r].price; S.rodOwned[r] = true; S.rod = r; checkQuests(); beep(740, 0.08); } }
    if (k === "s") { const v = S.creel.reduce((a, c) => a + c.coins, 0); S.coins += v; S.dayEarned += v; S.creel = []; checkQuests(); beep(880, 0.1); save(); }
    if (k === "n") nextDay();
  }
});
addEventListener("keyup", (e) => { keys.delete(e.key.toLowerCase()); if (e.key === " ") release(); });
cv.addEventListener("pointerdown", press);
addEventListener("pointerup", release);

// ---------- loop (frozen for staged screenshots) ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
