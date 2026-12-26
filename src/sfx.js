// ซาวด์เอฟเฟกต์สังเคราะห์ด้วย Web Audio (ไม่ใช้ไฟล์เสียง โหลดเร็ว ไม่ติดลิขสิทธิ์)
import { plan, playParts, preload } from './samples.js';
let ctx = null;
// AudioContext เดียวใช้ร่วมกันทั้งเอฟเฟกต์และเพลงประกอบ (music.js)
export function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume(); // iPhone: 'interrupted' หลังสลับแอป/มีสายเข้า
    return ctx;
  } catch { return null; }
}
// เอฟเฟกต์ทุกเสียงผ่าน bus นี้ → ปรับความดังได้จากหลอดเสียง
let theme = 'hub';
let sfxBus = null, sfxVol = 0.8;
// bus → compressor → ลำโพง และแยกไปห้องก้อง (convolver) ตามสถานที่ของแต่ละเกม เสียงจึงไม่แห้ง
let wetIn = null, room = null, roomKey = '';
function out(c) {
  if (!sfxBus) {
    sfxBus = c.createGain(); sfxBus.gain.value = sfxVol * sfxVol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    wetIn = c.createGain(); sfxBus.connect(comp); sfxBus.connect(wetIn); room = c.createConvolver(); wetIn.connect(room); room.connect(comp);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; comp.connect(lim); lim.connect(c.destination); // กันเสียงแตกตอนหลายเสียงซ้อน
  }
  const key = ROOMS[theme] ? theme : 'hub';
  if (roomKey !== key) { roomKey = key; const [sec, wet, damp] = ROOMS[key]; room.buffer = impulse(c, sec, damp); wetIn.gain.value = wet; }
  return sfxBus;
}
// [ความยาวก้อง (วิ), ความดังก้อง, ความทึบ 0-1]
const ROOMS = { hub: [0.7, 0.16, 0.5], spyfall: [1.6, 0.26, 0.45], spy: [1.1, 0.24, 0.6], insider: [1.1, 0.24, 0.6], niti: [1.5, 0.26, 0.5], explore: [1.8, 0.26, 0.55], werewolf: [2.4, 0.34, 0.6], snake: [2.0, 0.32, 0.6], cake: [0.8, 0.2, 0.5], dig: [2.4, 0.36, 0.7], checkpoint: [1.2, 0.2, 0.4], yadong: [0.9, 0.22, 0.65], pokdeng: [0.8, 0.16, 0.6], poker: [0.9, 0.18, 0.65], quiz: [1.4, 0.24, 0.35], clue: [1.3, 0.22, 0.4], headword: [0.9, 0.18, 0.4], taak: [1.0, 0.12, 0.3], sirai: [0.9, 0.16, 0.4] };
function impulse(c, sec, damp) {
  const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; const a = 1 - damp * (0.4 + 0.55 * k); y += a * ((Math.random() * 2 - 1) - y); d[i] = y * Math.pow(1 - k, 2.8); } }
  return b;
}
let NB = null; // เสียงซ่ายาว 2 วิ ใช้ซ้ำ ไม่ต้องสร้างใหม่ทุกครั้ง
const nbuf = c => { if (!NB) { NB = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return NB; };
let pit = 1;   // ระดับเสียงเพี้ยนนิดหน่อยต่อครั้ง เสียงซ้ำ ๆ จะไม่เหมือนเครื่องจักร
export const sfxOut = c => out(c);   // ให้โมดูลอื่น ส่งเสียงผ่าน bus เดียวกัน ปรับดังเบาตามหลอดเสียง
export const setSfxVolume = v => { sfxVol = v; if (sfxBus && ctx) sfxBus.gain.setTargetAtTime(v * v, ctx.currentTime, 0.03); };
// เบราว์เซอร์ยอมให้เล่นเสียงหลังผู้ใช้แตะจอครั้งแรก — ปลดล็อกไว้ก่อน เสียงจากเหตุการณ์ของคนอื่นจะได้ดังด้วย
if (typeof window !== 'undefined') {
  // iPhone/Safari นับว่า "ผู้ใช้อนุญาตเสียง" เฉพาะตอนยกนิ้ว (touchend) หรือ click ไม่ใช่ตอนแตะลง → ฟังทุกแบบไว้
  // ไม่ถอดตัวฟังออก: ถ้าเสียงโดนพักอีก (สลับแอป/ล็อกจอ) แตะครั้งถัดไปจะปลุกกลับมาเอง
  const unlock = () => { ac(); warm(); };
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(e => window.addEventListener(e, unlock, { passive: true }));
}

function tone(f, dur, { type = 'sine', gain = 0.08, at = 0, to = null, vib = 0, vibRate = 6, attack = 0.01, lp = 0 } = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  f *= pit; if (to) to *= pit;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibRate; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(g); } else o.connect(g);
  g.connect(out(c)); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { gain = 0.15, at = 0, freq = 1200, to = null, type = 'lowpass', q = 0.8 } = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  freq *= pit; const s = c.createBufferSource(); s.buffer = nbuf(c); s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(freq, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(out(c)); s.start(t, Math.random() * 1.9); s.stop(t + dur);
}
const thump = (at = 0, gain = 0.35) => tone(150, 0.35, { at, gain, to: 40, attack: 0.005 });
const arp = (notes, step, opts) => notes.forEach((f, i) => tone(f, opts?.dur || step * 2.2, { ...opts, at: (opts?.at || 0) + i * step }));

export const SFX = {
  // ทั่วไป
  click: () => tone(1200, 0.05, { type: 'square', gain: 0.025 }),
  // แมวโมโหร้องเหมียวดัง ๆ (ตุ้งแช่) + เสียงขู่ฟ่อ
  meow: () => { noise(0.25, { gain: 0.35, freq: 5000, type: 'highpass' }); tone(520, 0.16, { type: 'sawtooth', gain: 0.16, to: 980, lp: 2600 }); tone(980, 0.55, { type: 'sawtooth', gain: 0.16, at: 0.16, to: 430, vib: 9, vibRate: 11, lp: 2400 }); tone(1460, 0.5, { type: 'triangle', gain: 0.06, at: 0.16, to: 700, vib: 9, vibRate: 11 }); noise(0.5, { gain: 0.12, at: 0.72, freq: 4000, type: 'highpass' }); },
  count: () => tone(880, 0.12, { type: 'triangle', gain: 0.07 }),   // นับถอยหลังทีละวิ
  yourTurn: () => { tone(880, 0.25, { gain: 0.07 }); tone(1320, 0.35, { gain: 0.06, at: 0.12 }); },
  win: () => { arp([523, 659, 784, 1047], 0.12, { type: 'triangle', gain: 0.09 }); tone(1047, 0.9, { type: 'triangle', gain: 0.08, at: 0.5, vib: 6 }); },
  lose: () => { arp([392, 349, 311, 262], 0.22, { type: 'triangle', gain: 0.08, dur: 0.5 }); tone(196, 1.1, { type: 'sawtooth', gain: 0.03, at: 0.9 }); },
  // ออกสำรวจ
  propose: () => { tone(330, 0.3, { type: 'triangle', gain: 0.06 }); tone(494, 0.4, { type: 'triangle', gain: 0.06, at: 0.15 }); },
  approved: () => { arp([392, 523, 659], 0.09, { type: 'triangle', gain: 0.07 }); noise(0.5, { gain: 0.04, freq: 3000, type: 'highpass', at: 0.2 }); },
  rejected: () => { tone(140, 0.18, { type: 'square', gain: 0.05 }); tone(110, 0.3, { type: 'square', gain: 0.05, at: 0.22 }); },
  march: () => [0, 0.28, 0.56].forEach(at => { thump(at, 0.25); noise(0.08, { gain: 0.08, freq: 600, at }); }),
  stageOk: () => { arp([784, 988, 1175, 1568], 0.07, { gain: 0.06 }); arp([1568, 2093], 0.12, { gain: 0.04, at: 0.35 }); },
  sabotage: () => { noise(1.1, { gain: 0.35, freq: 2500, to: 80 }); thump(0, 0.45); thump(0.12, 0.3); },
  tension: () => [0, 0.32, 1.0, 1.32].forEach((at, i) => thump(at, i % 2 ? 0.2 : 0.32)),
  // แวร์วูฟ
  howl: () => { tone(340, 2.2, { type: 'triangle', gain: 0.09, to: 620, vib: 9, vibRate: 5, attack: 0.4 }); tone(345, 2.0, { type: 'sine', gain: 0.05, to: 610, vib: 7, vibRate: 5.5, attack: 0.5, at: 0.05 }); noise(2.2, { gain: 0.03, freq: 400, type: 'lowpass' }); },
  night: () => arp([392, 311, 262, 196], 0.28, { type: 'sine', gain: 0.06, dur: 0.9 }),
  morning: () => { arp([523, 659, 784, 1047, 1319], 0.08, { type: 'triangle', gain: 0.06 }); tone(1568, 0.6, { gain: 0.04, at: 0.45, vib: 10, vibRate: 8 }); },
  death: () => { tone(220, 1.2, { type: 'sawtooth', gain: 0.05, to: 70 }); thump(0, 0.4); noise(0.6, { gain: 0.06, freq: 300 }); },
  safe: () => arp([659, 784, 988], 0.12, { gain: 0.06, dur: 0.6 }),
  vote: () => tone(700, 0.08, { type: 'triangle', gain: 0.05 }),
  execute: () => { [0, 0.12, 0.24, 0.36, 0.48].forEach(at => noise(0.07, { gain: 0.1, freq: 900, at })); thump(0.7, 0.55); noise(0.5, { gain: 0.12, freq: 500, at: 0.7 }); },
  shot: () => { noise(0.25, { gain: 0.45, freq: 4000, to: 300, type: 'lowpass', q: 0.3 }); thump(0, 0.4); noise(1.0, { gain: 0.04, freq: 800, at: 0.2 }); },
  reveal: () => { tone(523, 0.4, { gain: 0.05 }); tone(784, 0.6, { gain: 0.05, at: 0.1, vib: 5 }); },
};
// ---------- เครื่องดนตรีเล็ก ๆ สำหรับธีม ----------
const bell = (f, dur = 1.2, { at = 0, gain = 0.06 } = {}) => { tone(f, dur, { at, gain, attack: 0.004 }); tone(f * 2.76, dur * 0.45, { at, gain: gain * 0.35, attack: 0.004 }); tone(f * 5.4, dur * 0.2, { at, gain: gain * 0.12, attack: 0.004 }); };
const ranat = (f, at = 0, gain = 0.09) => { tone(f, 0.32, { type: 'triangle', at, gain, attack: 0.003 }); tone(f * 4, 0.08, { at, gain: gain * 0.25, attack: 0.002 }); };
const ching = (at = 0, gain = 0.05) => { tone(2350, 0.9, { at, gain, attack: 0.002 }); tone(3480, 0.6, { at, gain: gain * 0.7, attack: 0.002 }); noise(0.12, { at, gain: gain * 1.4, freq: 6000, type: 'highpass' }); };
const gong = (at = 0, gain = 0.12) => { tone(98, 2.8, { at, gain, attack: 0.01, vib: 1.5, vibRate: 3 }); tone(98 * 2.02, 2.0, { at, gain: gain * 0.5 }); tone(98 * 2.76, 1.4, { at, gain: gain * 0.3 }); noise(0.25, { at, gain: gain * 0.6, freq: 300 }); };
const pluck = (f, at = 0, gain = 0.13) => tone(f, 0.2, { type: 'triangle', at, gain, attack: 0.003, lp: 900 });
const hat = (at = 0, gain = 0.05) => noise(0.035, { at, gain, freq: 7000, type: 'highpass' });
const key = (at = 0) => { noise(0.03, { at, gain: 0.12, freq: 3200, type: 'highpass' }); tone(1800, 0.015, { type: 'square', at, gain: 0.02 }); };
const stamp = (at = 0) => { thump(at, 0.5); noise(0.14, { at, gain: 0.22, freq: 700 }); };
const chirp = (at = 0) => { tone(1200, 0.07, { at, gain: 0.05, to: 1900 }); tone(1900, 0.07, { at: at + 0.08, gain: 0.05, to: 1300 }); noise(0.05, { at, gain: 0.03, freq: 2500, type: 'bandpass' }); };
const brass = (f, dur, at = 0, gain = 0.07) => tone(f, dur, { type: 'sawtooth', at, gain, attack: 0.06, lp: 1300, vib: 3, vibRate: 5 });
const pop = (at = 0, g = 0.12) => tone(900, 0.07, { at, gain: g, to: 260, attack: 0.002 });
const boing = (at = 0) => tone(180, 0.45, { at, gain: 0.09, to: 620, vib: 30, vibRate: 14 });
const knock = (at = 0) => { thump(at, 0.35); noise(0.06, { at, gain: 0.12, freq: 500 }); };
const hoot = (at = 0) => { tone(430, 0.32, { at, gain: 0.07, to: 390, attack: 0.05 }); tone(410, 0.5, { at: at + 0.42, gain: 0.07, to: 360, attack: 0.05 }); };
const box = (f, at = 0, gain = 0.06) => { tone(f, 0.9, { at, gain, attack: 0.003 }); tone(f * 3, 0.25, { at, gain: gain * 0.25, attack: 0.002 }); };
const bird = (at = 0) => { tone(2600, 0.06, { at, gain: 0.04, to: 3600 }); tone(3000, 0.08, { at: at + 0.09, gain: 0.035, to: 2400 }); };
const munch = (at = 0) => [0, 0.16, 0.32].forEach(d => { noise(0.09, { at: at + d, gain: 0.2, freq: 900, type: 'bandpass', q: 1.5 }); thump(at + d, 0.12); });
const roll = (at = 0, dur = 0.9) => { for (let t = 0; t < dur; t += 0.045) noise(0.04, { at: at + t, gain: 0.05 + t * 0.06, freq: 1400, type: 'bandpass' }); };
// นกหวีดจ่า (เสียงรัวมีลูกกลิ้ง) • ไซเรน วี้-หว่อ
const pea = (at = 0, dur = 0.3) => { tone(2900, dur, { at, gain: 0.045, vib: 160, vibRate: 32, attack: 0.008 }); noise(dur, { at, gain: 0.025, freq: 3000, type: 'bandpass', q: 2 }); };
const siren = (at = 0, n = 2) => { for (let i = 0; i < n; i++) { tone(720, 0.36, { type: 'triangle', at: at + i * 0.7, gain: 0.06, to: 1150, lp: 2600 }); tone(1150, 0.36, { type: 'triangle', at: at + i * 0.7 + 0.35, gain: 0.06, to: 720, lp: 2600 }); } };
const PENTA = [523, 587, 659, 784, 880, 1047, 1175];
const LULLABY = [1047, 784, 880, 659, 784, 523];

// ---------- เสียงตามธีมของแต่ละเกม (ชื่อไหนธีมไม่มี ใช้เสียงกลางใน SFX) ----------
export const THEMES = {
  // 🏯 ระนาด ฉิ่ง ฆ้อง
  spyfall: {
    start: () => { PENTA.forEach((f, i) => ranat(f, i * 0.07)); gong(0.55); },
    join: () => { ching(0); ching(0.28, 0.035); },
    click: () => ranat(880, 0, 0.05), select: () => ranat(784, 0, 0.06), vote: () => ranat(659),
    confirm: () => { ranat(784); ching(0.1); },
    timeup: () => { gong(0); ching(0.6); ching(0.9); },
    right: () => { [523, 659, 784, 1047, 1175].forEach((f, i) => ranat(f, i * 0.08)); ching(0.45); ching(0.75); },
    wrong: () => { gong(0, 0.14); [784, 659, 587, 523].forEach((f, i) => ranat(f, 0.3 + i * 0.16, 0.06)); },
    turn: () => { ching(0); ching(0.22); },
  },
  // 🤫 เบสดีดย่อง ๆ พิมพ์ดีด ตราประทับ วิทยุสื่อสาร
  spy: {
    start: () => { [110, 0, 131, 147, 156, 147, 131, 104].forEach((f, i) => { if (f) pluck(f, i * 0.15); hat(i * 0.15 + 0.075); }); stamp(1.25); },
    join: () => chirp(0), turn: () => { chirp(0); chirp(0.2); },
    click: () => key(0), select: () => key(0), vote: () => { key(0); key(0.07); },
    confirm: () => stamp(0),
    timeup: () => [0, 1, 2, 3, 4, 5].forEach(i => tone(i % 2 ? 660 : 880, 0.11, { type: 'square', at: i * 0.13, gain: 0.035 })),
    right: () => { stamp(0); [784, 988, 1175].forEach(f => tone(f, 0.9, { at: 0.18, gain: 0.04 })); },
    wrong: () => { [392, 370, 349].forEach((f, i) => brass(f, 0.32, i * 0.34, 0.08)); tone(330, 1.0, { type: 'sawtooth', at: 1.02, gain: 0.08, lp: 1100, vib: 10, vibRate: 7, attack: 0.05 }); },
  },
  // 🙈 ปาร์ตี้: ป๊อป โบอิ้ง ติ๊งต่อง บัซเซอร์
  headword: {
    start: () => { pop(0); pop(0.1); pop(0.2); arp([523, 659, 784, 1047], 0.08, { type: 'triangle', gain: 0.08, at: 0.32 }); },
    join: () => { pop(0); tone(700, 0.12, { at: 0.08, gain: 0.06, to: 1200 }); },
    click: () => pop(0, 0.08), select: () => pop(0, 0.1), vote: () => pop(0),
    confirm: () => { pop(0); pop(0.09, 0.1); },
    timeup: () => tone(620, 0.6, { gain: 0.08, to: 160, vib: 25, vibRate: 12 }),
    turn: () => { boing(0); bell(1319, 0.8, { at: 0.35, gain: 0.05 }); },
    right: () => { bell(1319, 0.9); bell(1760, 1.1, { at: 0.16 }); arp([2093, 2637, 3136], 0.05, { gain: 0.025, at: 0.35 }); },
    wrong: () => { tone(118, 0.55, { type: 'square', gain: 0.04 }); tone(125, 0.55, { type: 'square', gain: 0.04 }); },
  },
  // 🧭 แตรเดินทาง กลอง เข็มทิศ
  explore: {
    start: () => { brass(392, 0.4); brass(587, 0.8, 0.42); [0.9, 1.15, 1.4].forEach(at => thump(at, 0.28)); },
    join: () => bell(1568, 0.9, { gain: 0.05 }),
    click: () => tone(520, 0.05, { type: 'triangle', gain: 0.05 }), select: () => tone(620, 0.05, { type: 'triangle', gain: 0.05 }),
    confirm: () => { thump(0, 0.3); bell(1568, 0.6, { at: 0.05, gain: 0.04 }); },
    timeup: () => brass(196, 1.2),
    yourTurn: () => { brass(523, 0.25); brass(659, 0.45, 0.22); },
    right: () => [392, 523, 659, 784].forEach((f, i) => brass(f, i === 3 ? 0.9 : 0.22, i * 0.2)),
    wrong: () => [392, 330, 262].forEach((f, i) => brass(f, i === 2 ? 0.9 : 0.3, i * 0.3)),
  },
  // 🐺 นกฮูก เคาะประตู ระฆังโบสถ์
  werewolf: {
    start: () => SFX.howl(),
    join: () => hoot(0),
    click: () => knock(0), select: () => knock(0),
    confirm: () => { knock(0); knock(0.2); },
    timeup: () => [0, 0.9, 1.8].forEach(at => bell(220, 2.2, { at, gain: 0.08 })),
    right: () => SFX.morning(), wrong: () => SFX.death(),
  },
  // 🍰 กล่องดนตรี นาฬิกาปลุก งับ ๆ นกร้องตอนเช้า
  cake: {
    start: () => LULLABY.forEach((f, i) => box(f, i * 0.26)),
    night: () => LULLABY.forEach((f, i) => box(f, i * 0.3, 0.05)),
    join: () => { box(1319); box(1568, 0.15); },
    click: () => pop(0, 0.06), select: () => pop(0, 0.08), vote: () => pop(0, 0.1),
    confirm: () => { box(1047); box(1319, 0.12); },
    yourTurn: () => { for (let i = 0; i < 14; i++) bell(i % 2 ? 1760 : 2093, 0.12, { at: i * 0.045 + (i > 6 ? 0.25 : 0), gain: 0.035 }); },
    sabotage: () => { munch(0); box(523, 0.6); box(659, 0.75); },
    morning: () => { [1047, 1319, 1568, 2093].forEach((f, i) => box(f, i * 0.12)); bird(0.6); bird(0.95); bird(1.4); },
    execute: () => { roll(0, 1.0); noise(0.6, { at: 1.05, gain: 0.08, freq: 5000, type: 'highpass' }); thump(1.05, 0.4); },
    timeup: () => { for (let i = 0; i < 10; i++) bell(i % 2 ? 1760 : 2093, 0.12, { at: i * 0.05, gain: 0.035 }); },
    right: () => [1319, 1568, 2093].forEach((f, i) => box(f, i * 0.1)),
    wrong: () => [784, 659, 523].forEach((f, i) => box(f, i * 0.2, 0.05)),
    reveal: () => { box(1568); box(2093, 0.15); },
  },
  // 💥 ทุเรียนตูม: ป๊อป ๆ ชนวนฟู่ ระฆังรถเข็นผลไม้
  boom: {
    start: () => { noise(0.9, { gain: 0.06, freq: 5000, type: 'highpass' }); thump(0.9, 0.5); arp([523, 659, 784, 1047], 0.07, { type: 'triangle', gain: 0.07, at: 1.0 }); },
    join: () => { pop(0); pop(0.12, 0.1); },
    click: () => pop(0, 0.07), select: () => pop(0, 0.1),
    confirm: () => { pop(0); bell(1319, 0.5, { at: 0.06, gain: 0.04 }); },
    yourTurn: () => { bell(1568, 0.5, { gain: 0.06 }); bell(1568, 0.6, { at: 0.18, gain: 0.06 }); },
    win: () => { arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', gain: 0.08 }); [0.5, 0.62, 0.74].forEach(at => pop(at, 0.1)); },
  },
  // 💼 ปิดดีล!: กระดิ่งเคาน์เตอร์ เต๋ากลิ้ง เสียงเงินเข้า
  deal: {
    start: () => { arp([523, 659, 784, 1047], 0.08, { type: 'triangle', gain: 0.07 }); bell(2093, 0.8, { at: 0.35, gain: 0.04 }); },
    join: () => { bell(1319, 0.5, { gain: 0.04 }); bell(1760, 0.6, { at: 0.12, gain: 0.04 }); },
    click: () => pop(0, 0.07), select: () => pop(0, 0.1),
    confirm: () => { tone(880, 0.08, { type: 'triangle', gain: 0.06 }); tone(1320, 0.14, { type: 'triangle', gain: 0.06, at: 0.07 }); },
    yourTurn: () => { bell(1568, 0.5, { gain: 0.06 }); bell(2093, 0.6, { at: 0.16, gain: 0.05 }); },
    roll: () => [0, 0.08, 0.17, 0.27, 0.4].forEach((at, i) => noise(0.05, { at, gain: 0.1 - i * 0.012, freq: 2600, type: 'bandpass', q: 2 })),
    cash: () => { noise(0.09, { gain: 0.09, freq: 3200, type: 'bandpass', q: 2 }); bell(2637, 0.9, { at: 0.08, gain: 0.06 }); bell(3136, 1.0, { at: 0.17, gain: 0.05 }); },
    win: () => { arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', gain: 0.08 }); [0.5, 0.64].forEach(at => bell(2637, 0.8, { at, gain: 0.05 })); },
  },
  // 👮 จ่าตรวจวัยรุ่นทรงเอ: นกหวีดจ่า ไซเรน ซิปกระเป๋า เงินใต้โต๊ะ
  checkpoint: {
    start: () => { pea(0, 0.18); pea(0.26, 0.18); pea(0.52, 0.55); siren(1.1, 2); },
    join: () => { pea(0, 0.12); pop(0.16, 0.08); },
    click: () => pop(0, 0.07), select: () => pop(0, 0.1),
    confirm: () => { thump(0, 0.25); tone(1047, 0.12, { type: 'triangle', gain: 0.06, at: 0.05 }); tone(1568, 0.18, { type: 'triangle', gain: 0.05, at: 0.13 }); },
    yourTurn: () => { pea(0, 0.16); pea(0.24, 0.45); },
    round: () => siren(0, 1),
    whistle: () => { pea(0, 0.14); pea(0.2, 0.5); },
    siren: () => { thump(0, 0.5); noise(0.4, { gain: 0.1, freq: 600 }); siren(0.05, 3); },
    zip: () => { noise(0.55, { gain: 0.08, freq: 1500, to: 6500, type: 'bandpass', q: 3 }); [0, 0.07, 0.14, 0.21, 0.28, 0.35, 0.42].forEach(at => noise(0.025, { at, gain: 0.06, freq: 4200, type: 'highpass' })); },
    clean: () => { arp([523, 659, 784, 1047], 0.08, { type: 'triangle', gain: 0.07 }); tone(330, 0.5, { type: 'sawtooth', gain: 0.03, to: 196, lp: 900, at: 0.5 }); },
    slam: () => { noise(0.2, { gain: 0.12, freq: 650 }); thump(0.02, 0.45); },
    cash: () => { noise(0.09, { gain: 0.09, freq: 3200, type: 'bandpass', q: 2 }); bell(2637, 0.9, { at: 0.08, gain: 0.06 }); bell(3136, 1.0, { at: 0.17, gain: 0.05 }); },
    coin: () => bell(2637, 0.5, { gain: 0.04 }),
    win: () => { arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', gain: 0.08 }); pea(0.55, 0.5); },
  },
  // 💡 แก๊งใบ้คำ: เกมโชว์ — ติ๊งคำตอบถูก บัซเซอร์ตอนผิด ฟิ้วพลิกการ์ด ระเบิดตอนเจอคำบึ้ม
  clue: {
    start: () => { arp([523, 659, 784, 1047], 0.08, { type: 'triangle', gain: 0.07 }); bell(1568, 0.8, { at: 0.36, gain: 0.05 }); bell(2093, 0.9, { at: 0.48, gain: 0.04 }); },
    join: () => { pop(0, 0.09); tone(1175, 0.18, { type: 'triangle', gain: 0.05, at: 0.06 }); },
    click: () => pop(0, 0.07), select: () => tone(1320, 0.05, { type: 'triangle', gain: 0.045, attack: 0.003 }),
    confirm: () => { tone(880, 0.09, { type: 'triangle', gain: 0.06 }); tone(1320, 0.16, { type: 'triangle', gain: 0.06, at: 0.07 }); },
    clue: () => { noise(0.25, { gain: 0.05, freq: 900, to: 3800, type: 'bandpass', q: 1.2 }); bell(1047, 0.7, { at: 0.18, gain: 0.05 }); bell(1568, 0.9, { at: 0.3, gain: 0.05 }); },
    yourTurn: () => { bell(1319, 0.5, { gain: 0.06 }); bell(1760, 0.7, { at: 0.15, gain: 0.05 }); },
    turn: () => { tone(660, 0.12, { type: 'triangle', gain: 0.05 }); tone(990, 0.2, { type: 'triangle', gain: 0.045, at: 0.1 }); },
    flip: () => { noise(0.18, { gain: 0.08, freq: 1200, to: 5200, type: 'bandpass', q: 1.4 }); tone(420, 0.08, { type: 'triangle', gain: 0.04, at: 0.12, to: 640 }); },
    right: () => { arp([784, 988, 1319, 1568], 0.06, { type: 'triangle', gain: 0.07 }); bell(2637, 0.7, { at: 0.26, gain: 0.04 }); },
    neutral: () => { tone(392, 0.16, { type: 'sine', gain: 0.07 }); tone(370, 0.32, { type: 'sine', gain: 0.06, at: 0.16, to: 330 }); },
    enemy: () => { tone(220, 0.5, { type: 'square', gain: 0.05, lp: 1400 }); tone(233, 0.5, { type: 'square', gain: 0.05, lp: 1400 }); tone(160, 0.35, { type: 'sawtooth', gain: 0.04, at: 0.3, to: 110, lp: 900 }); },
    bomb: () => { noise(0.45, { gain: 0.05, freq: 5000, type: 'highpass' }); setTimeout(() => SFX.boom(), 300); },
    win: () => { arp([523, 659, 784, 1047, 1319, 1568], 0.08, { type: 'triangle', gain: 0.08 }); [0.55, 0.7, 0.85].forEach(at => bell(2637, 0.8, { at, gain: 0.045 })); },
    lose: () => { [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.8 : 0.28, { type: 'triangle', gain: 0.07, at: i * 0.28, to: i === 3 ? 196 : null })); },
  },
  // 🎨 สี่สีป่วน: เคาะโต๊ะ กระดิ่ง
  tam: {
    start: () => { knock(0); knock(0.16); knock(0.32); arp([659, 784, 988, 1319], 0.07, { type: 'triangle', gain: 0.07, at: 0.5 }); },
    join: () => { knock(0); knock(0.13); },
    click: () => pop(0, 0.07), select: () => pop(0, 0.1),
    confirm: () => { knock(0); bell(1568, 0.5, { at: 0.05, gain: 0.04 }); },
    yourTurn: () => { knock(0); bell(1319, 0.5, { at: 0.08, gain: 0.06 }); bell(1760, 0.6, { at: 0.24, gain: 0.05 }); },
    win: () => { [0, 0.14, 0.28].forEach(at => knock(at)); arp([659, 784, 988, 1319, 1568], 0.08, { type: 'triangle', gain: 0.08, at: 0.4 }); },
  },
};
// เสียงกลางที่หน้าหลักและเกมสปายใช้ (ถ้าธีมไม่ได้กำหนดไว้)
Object.assign(SFX, {
  join: () => { tone(660, 0.15, { gain: 0.06 }); tone(990, 0.25, { gain: 0.06, at: 0.1 }); },
  start: () => arp([523, 659, 784, 1047], 0.09, { type: 'triangle', gain: 0.07 }),
  select: () => tone(800, 0.05, { type: 'triangle', gain: 0.04 }),
  confirm: () => { tone(760, 0.1, { gain: 0.06 }); tone(1140, 0.16, { gain: 0.06, at: 0.08 }); },
  timeup: () => [0, 0.18, 0.36].forEach((at, i) => tone(660 - i * 120, 0.16, { at, gain: 0.07 })),
  right: () => arp([784, 988, 1319], 0.08, { gain: 0.07 }),
  wrong: () => tone(200, 0.4, { type: 'triangle', gain: 0.08, to: 140 }),
  turn: () => SFX.yourTurn(),
  // เกมไพ่
  shuffle: () => { for (let i = 0; i < 9; i++) noise(0.045, { at: i * 0.055 + (i > 4 ? 0.12 : 0), gain: 0.09, freq: 2600 + (i % 3) * 400, type: 'bandpass', q: 1.4 }); },
  card: () => { noise(0.09, { gain: 0.09, freq: 3200, type: 'highpass' }); tone(520, 0.06, { type: 'triangle', gain: 0.05, at: 0.06 }); },
  draw: () => noise(0.22, { gain: 0.1, freq: 1200, to: 5000, type: 'bandpass', q: 1.2 }),
  nope: () => { tone(330, 0.12, { type: 'square', gain: 0.05 }); tone(247, 0.24, { type: 'square', gain: 0.05, at: 0.13 }); },
  boom: () => { noise(1.6, { gain: 0.5, freq: 3500, to: 50, q: 0.4 }); thump(0, 0.6); thump(0.1, 0.45); tone(70, 1.4, { type: 'sawtooth', gain: 0.07, to: 30, lp: 300 }); thump(0.24, 0.5); noise(1.3, { at: 0.4, gain: 0.12, freq: 320, to: 60 }); [0.34, 0.47, 0.6, 0.76, 0.93, 1.1].forEach((at, i) => noise(0.06, { at, gain: 0.13 - i * 0.017, freq: 2300 + (i % 3) * 500, type: 'bandpass', q: 2 })); },
  slam: () => { noise(0.4, { gain: 0.07, freq: 400, to: 3000, type: 'bandpass', q: 0.8 }); thump(0.42, 0.34); noise(0.09, { at: 0.42, gain: 0.13, freq: 3200, type: 'highpass' }); },
  stamp: () => { noise(0.25, { gain: 0.05, freq: 600, to: 2500, type: 'bandpass', q: 0.8 }); thump(0.33, 0.4); noise(0.1, { at: 0.33, gain: 0.14, freq: 1800 }); tone(330, 0.12, { type: 'square', gain: 0.05, at: 0.36 }); tone(247, 0.24, { type: 'square', gain: 0.05, at: 0.49 }); },
  defuse: () => { noise(0.4, { gain: 0.08, freq: 1500, to: 300 }); tone(1400, 0.35, { gain: 0.06, to: 500 }); arp([659, 784, 1047], 0.1, { type: 'triangle', gain: 0.07, at: 0.4 }); },
});

// ---------- เสียงประกอบฉากเปิด/ปิดเกม (intro.jsx) — สังเคราะห์สด ไม่มีไฟล์ ----------
const tick = (at = 0) => tone(2200, 0.025, { type: 'square', at, gain: 0.018, attack: 0.001 });
const step = (at = 0, g = 0.07) => { noise(0.05, { at, gain: g, freq: 500, type: 'lowpass' }); tone(120, 0.06, { at, gain: g * 0.6, to: 70, attack: 0.002 }); };
export const FILMS = {
  cake: () => {
    [0, 0.5, 1, 1.5, 2, 2.5].forEach(at => tick(at + 0.1));
    tone(170, 0.9, { type: 'sawtooth', at: 1.25, gain: 0.035, to: 115, vib: 18, vibRate: 16, lp: 800, attack: 0.05 }); // ประตูตู้เย็นเอี๊ยด
    noise(2.6, { at: 1.4, gain: 0.025, freq: 160 }); tone(60, 2.4, { at: 1.4, gain: 0.025, attack: 0.3 });     // ตู้เย็นหึ่ง
    [1.8, 2.15, 2.5, 2.85, 3.2].forEach((at, i) => step(at, 0.03 + i * 0.008));                                  // ย่อง ๆ
    tone(311, 1.2, { type: 'triangle', at: 3.55, gain: 0.07, vib: 5 }); tone(330, 1.2, { type: 'triangle', at: 3.55, gain: 0.05 }); thump(3.55, 0.3);
  },
  'cake-caught': () => {
    noise(0.03, { at: 0.3, gain: 0.2, freq: 4000, type: 'highpass' }); tone(1500, 0.03, { type: 'square', at: 0.3, gain: 0.03 }); // ไฟเปิด แช้ะ
    tone(880, 0.25, { type: 'triangle', at: 0.55, gain: 0.07, to: 1400 }); tone(990, 0.25, { type: 'triangle', at: 0.75, gain: 0.07, to: 1500 }); // !! 
    brass(392, 0.22, 1.2); brass(523, 0.22, 1.4); stamp(1.6); brass(659, 0.9, 1.6, 0.08);
    boing(2.6); [1047, 1319, 1568].forEach((f, i) => box(f, 3.1 + i * 0.12, 0.05));
  },
  'cake-escape': () => {
    munch(0.1);
    for (let i = 0; i < 9; i++) step(0.7 + i * 0.13, 0.06);
    noise(0.5, { at: 1.6, gain: 0.08, freq: 500, to: 4000, type: 'bandpass', q: 1.2 });   // ฟิ้ว
    noise(0.2, { at: 2.0, gain: 0.12, freq: 650 }); thump(2.02, 0.45);                     // ปึง!
    [784, 698, 587, 523, 392].forEach((f, i) => pluck(f, 2.5 + i * 0.16, 0.12)); tone(392, 0.7, { type: 'triangle', at: 3.4, gain: 0.06, vib: 8 });
  },
  'deal-win': () => {
    for (let i = 0; i < 18; i++) noise(0.04, { at: 0.05 + i * 0.05, gain: 0.03 + i * 0.004, freq: 900, type: 'bandpass', q: 1 });   // กลองรัว
    thump(1.0, 0.45); noise(0.9, { at: 1.0, gain: 0.09, freq: 6000, type: 'highpass' });                                              // ฉาบ!
    thump(1.4, 0.25); tone(900, 0.08, { type: 'triangle', at: 1.42, gain: 0.05 });                                                    // หมวกลงหัว ป๊อก
    noise(0.05, { at: 1.6, gain: 0.1, freq: 3500, type: 'highpass' }); [1319, 1760].forEach((f, i) => box(f, 1.62 + i * 0.07, 0.06));  // ชิ้ง!
    brass(523, 0.18, 1.7); brass(659, 0.18, 1.88); brass(784, 0.18, 2.06); brass(1047, 0.9, 2.24, 0.08); brass(659, 0.9, 2.24, 0.05);  // แตรเจ้าสัว
    [2.4, 2.65, 2.85, 3.1, 3.3, 3.55, 3.8, 4.05].forEach((at, i) => box([2093, 2637, 2349, 3136][i % 4], at, 0.03));                 // เหรียญกรุ๊งกริ๊ง
  },
  checkpoint: () => {
    siren(0.05, 3);
    tone(55, 1.6, { type: 'sawtooth', at: 0.2, gain: 0.03, to: 90, lp: 400, attack: 0.3 });                    // มอไซค์มาแต่ไกล
    tone(2300, 0.6, { type: 'sawtooth', at: 1.9, gain: 0.025, to: 1700, lp: 3500 }); noise(0.6, { at: 1.9, gain: 0.06, freq: 3000, type: 'bandpass', q: 3 }); // เบรกเอี๊ยด
    pea(2.6, 0.16); pea(2.85, 0.6); thump(3.6, 0.3);
  },
};
export const playFilm = (on, id) => { if (!on) return; try { FILMS[id]?.(); } catch { /* ignore */ } };

// เสียงคนดูปรบมือ เฮ ตอนมีคนชนะ (ซ้อนใต้เพลงชนะของทุกธีม)
function crowd(at = 0) { for (let i = 0; i < 46; i++) { const k = i / 46; noise(0.03, { at: at + k * 1.9 + Math.random() * 0.05, gain: 0.05 * Math.sin(Math.PI * Math.min(1, k + 0.15)) + 0.006, freq: 1100 + Math.random() * 1500, type: 'bandpass', q: 1.1 }); } noise(1.7, { at, gain: 0.018, freq: 900, to: 1500, type: 'bandpass', q: 0.7 }); }
// อีโมจิของเพื่อน: คนละเสียง
Object.assign(SFX, {
  'rx😂': () => [0, 0.11, 0.22, 0.33].forEach((at, i) => tone(620 - i * 40, 0.08, { type: 'triangle', at, gain: 0.06, to: 480 - i * 40 })),
  'rx😱': () => tone(500, 0.5, { type: 'triangle', gain: 0.06, to: 1250, vib: 30, vibRate: 13 }),
  'rx🤨': () => tone(300, 0.3, { type: 'triangle', gain: 0.07, to: 520 }),
  'rx🤔': () => { tone(392, 0.16, { type: 'triangle', gain: 0.05 }); tone(370, 0.28, { type: 'triangle', gain: 0.05, at: 0.17 }); },
  'rx👀': () => { pop(0, 0.08); pop(0.11, 0.08); },
  'rx😡': () => { tone(120, 0.35, { type: 'sawtooth', gain: 0.06, to: 85, lp: 700 }); thump(0, 0.2); },
  'rx👏': () => [0, 0.12, 0.24, 0.36, 0.48].forEach(at => noise(0.035, { at, gain: 0.16, freq: 1600, type: 'bandpass', q: 1.1 })),
  'rx💀': () => [392, 330, 262].forEach((f, i) => ranat(f, i * 0.12, 0.06)),
  'rx🔥': () => noise(0.55, { gain: 0.1, freq: 500, to: 3200, type: 'bandpass', q: 0.8 }),
  'rx🙏': () => bell(1047, 1.3, { gain: 0.045 }),
});
// ชุดเสียงของเกมที่เคยใช้แต่เสียงกลาง
const chip = (at = 0, g = 0.06) => { tone(3100, 0.05, { at, gain: g, attack: 0.001 }); tone(4600, 0.035, { at: at + 0.012, gain: g * 0.6, attack: 0.001 }); };
const chips = (n = 5, at = 0) => { for (let i = 0; i < n; i++) chip(at + i * 0.055 + Math.random() * 0.02, 0.05); };
const flick = (at = 0) => { noise(0.07, { at, gain: 0.11, freq: 2400, to: 5200, type: 'bandpass', q: 1 }); thump(at + 0.05, 0.08); };
const zap = (at = 0) => { tone(1800, 0.12, { type: 'sawtooth', at, gain: 0.04, to: 240, lp: 4200 }); noise(0.09, { at, gain: 0.08, freq: 5000, type: 'highpass' }); };
const scratch = (at = 0) => [0, 0.07, 0.15].forEach((d, i) => noise(0.06, { at: at + d, gain: 0.07, freq: 2800 + i * 500, type: 'bandpass', q: 2.2 }));
const shovel = (at = 0) => { noise(0.16, { at, gain: 0.16, freq: 1800, to: 500, type: 'bandpass', q: 0.9 }); tone(1250, 0.12, { at, gain: 0.03, attack: 0.002 }); noise(0.2, { at: at + 0.16, gain: 0.07, freq: 420 }); };
const CASINO = {
  start: () => { [0, 0.09, 0.18, 0.27, 0.36].forEach(flick); chips(6, 0.55); },
  join: () => chips(3), click: () => chip(0, 0.045), select: () => { chip(0); chip(0.05); }, vote: () => chips(2),
  confirm: () => { chips(5); thump(0.12, 0.16); }, card: () => flick(0), draw: () => { flick(0); flick(0.1); },
  yourTurn: () => { bell(1319, 0.7, { gain: 0.05 }); bell(1976, 0.8, { at: 0.13, gain: 0.04 }); },
  win: () => { chips(12); arp([523, 659, 784, 1047, 1319], 0.09, { type: 'triangle', gain: 0.075, at: 0.15 }); },
};
THEMES.pokdeng = CASINO; THEMES.poker = CASINO;
THEMES.draw = {
  start: () => { scratch(0); scratch(0.28); arp([659, 784, 988, 1319], 0.08, { type: 'triangle', gain: 0.06, at: 0.5 }); },
  join: () => scratch(0), click: () => tone(1500, 0.04, { type: 'triangle', gain: 0.045, attack: 0.002 }), select: () => scratch(0),
  confirm: () => { noise(0.3, { gain: 0.08, freq: 900, to: 4500, type: 'bandpass', q: 1 }); bell(1568, 0.7, { at: 0.2, gain: 0.045 }); },
};
THEMES.insider = { ...THEMES.spy, yourTurn: () => { pluck(196, 0); pluck(233, 0.13); bell(1175, 0.8, { at: 0.26, gain: 0.045 }); } };
THEMES.niti = { ...THEMES.spy, yourTurn: () => { bell(988, 0.8, { gain: 0.045 }); bell(1175, 0.9, { at: 0.14, gain: 0.045 }); pluck(147, 0.05); }, reveal: () => { pluck(147, 0); pluck(175, 0.16); bell(1397, 1, { at: 0.34, gain: 0.04 }); } }; // นิติว่าไงฯ
THEMES.kwai = {
  start: () => { zap(0); zap(0.16); zap(0.32); arp([784, 988, 1319, 1568], 0.06, { type: 'square', gain: 0.025, at: 0.48 }); },
  join: () => zap(0), click: () => tone(1500, 0.03, { type: 'square', gain: 0.022 }), select: () => tone(1700, 0.04, { type: 'square', gain: 0.024 }),
  confirm: () => { zap(0); tone(1568, 0.14, { type: 'triangle', gain: 0.05, at: 0.08 }); },
  yourTurn: () => { zap(0); bell(1760, 0.5, { at: 0.08, gain: 0.05 }); }, wrong: () => { tone(150, 0.45, { type: 'sawtooth', gain: 0.07, to: 70, lp: 900 }); zap(0); },
};
THEMES.dig = {
  start: () => { bell(196, 2.2, { gain: 0.09 }); shovel(0.5); shovel(0.95); shovel(1.4); },
  join: () => shovel(0), click: () => knock(0), select: () => noise(0.08, { gain: 0.1, freq: 900, type: 'bandpass' }), vote: () => knock(0),
  confirm: () => shovel(0), card: () => shovel(0), yourTurn: () => { shovel(0); bell(880, 1, { at: 0.2, gain: 0.05 }); },
  win: () => { arp([392, 523, 659, 784, 1047], 0.1, { type: 'triangle', gain: 0.075 }); for (let i = 0; i < 8; i++) bell([2093, 2637, 3136][i % 3], 0.5, { at: 0.5 + i * 0.07, gain: 0.025 }); },
};
const shutter = (at = 0) => { noise(0.03, { at, gain: 0.16, freq: 3500, type: 'highpass' }); noise(0.05, { at: at + 0.07, gain: 0.1, freq: 2200, type: 'bandpass' }); };
THEMES.pics = { start: () => { shutter(0); shutter(0.25); shutter(0.5); bell(1319, 0.9, { at: 0.75, gain: 0.05 }); }, join: () => shutter(0), confirm: () => { shutter(0); bell(1568, 0.6, { at: 0.12, gain: 0.04 }); }, card: () => flick(0) };
THEMES.quiz = THEMES.clue || THEMES.deal; // ศึกควิซไวไฟ
// ไพ่เนียนซาลูน: ตะโกนโกหก • หัวใจเต้นตอนกระดก • รอด / ฟุบ
THEMES.yadong = { ...(THEMES.deal || {}),
  liar: () => { noise(0.15, { gain: 0.12, freq: 900 }); thump(0, 0.45); tone(520, 0.18, { type: 'square', gain: 0.05 }); tone(390, 0.3, { type: 'square', gain: 0.05, at: 0.16 }); },
  tension: () => { [0, 0.34, 0.9, 1.22, 1.75, 2.03].forEach((at, i) => thump(at, i % 2 ? 0.22 : 0.34)); [1.2, 1.5, 1.8].forEach(at => noise(0.18, { at, gain: 0.05, freq: 300, to: 120 })); },
  survive: () => { noise(0.3, { gain: 0.05, freq: 600, to: 200 }); arp([523, 659, 784], 0.1, { type: 'triangle', gain: 0.07, at: 0.2 }); },
  knock: () => { tone(400, 1.4, { type: 'sawtooth', gain: 0.05, to: 60, lp: 1200, vib: 20, vibRate: 7 }); thump(1.1, 0.55); noise(0.4, { at: 1.1, gain: 0.12, freq: 500 }); arp([1568, 1319, 1568, 1319], 0.12, { gain: 0.03, at: 1.4 }); },
};
THEMES.taak = { ...(THEMES.deal || {}), win: () => { arp([523, 659, 784, 988, 1319], 0.09, { type: 'triangle', gain: 0.08 }); [0.5, 0.66].forEach(at => bell(2093, 0.6, { at, gain: 0.03 })); } }; // ตากผ้าเรียงใจ
// สีไรวะ: ตัวละครกระโดดลงช่อง • กรอบเฉลยกางทีละขั้น • นับแต้ม
THEMES.sirai = { ...(THEMES.draw || {}),
  place: () => { tone(420, 0.12, { type: 'triangle', gain: 0.07, to: 760 }); thump(0.1, 0.16); },
  ring: () => arp([659, 880], 0.08, { type: 'triangle', gain: 0.07 }), ring2: () => arp([523, 698], 0.08, { type: 'triangle', gain: 0.06 }),
  tally: () => arp([784, 988, 1175, 1568], 0.07, { type: 'triangle', gain: 0.06 }),
  // ท้าชิงช่อง: ช่องไม่ว่าง (เบา ๆ) • ท้าดวล • เริ่ม • กดรัว • แพ้ชนะ
  sorry: () => { tone(330, 0.1, { type: 'triangle', gain: 0.06, to: 290 }); tone(262, 0.16, { type: 'triangle', gain: 0.06, at: 0.12, to: 220 }); },
  duel: () => { noise(0.12, { gain: 0.07, freq: 2600, type: 'bandpass', q: 2 }); arp([392, 523], 0.1, { type: 'triangle', gain: 0.07, at: 0.08 }); }, duelgo: () => tone(1047, 0.18, { type: 'triangle', gain: 0.07 }),
  tap: () => tone(300 + Math.random() * 60, 0.05, { type: 'triangle', gain: 0.05 }), duelwin: () => arp([523, 659, 784, 1047], 0.07, { type: 'triangle', gain: 0.07 }), duellose: () => arp([392, 330, 262], 0.12, { type: 'triangle', gain: 0.06 }),
};
THEMES.snake = THEMES.werewolf; // อีนังงูพิษ ใช้ชุดเสียงกลางคืน/โหวตเดียวกับแวร์วูฟ
export const setSfxTheme = t => { theme = t || 'hub'; warmed = ''; if (ctx?.state === 'running') warm(); };
let warmed = ''; const warm = () => { if (warmed === theme || !ctx) return; warmed = theme; preload(ctx, theme); };
let synthOnly = false; export const setSynthOnly = v => { synthOnly = v; }; // หน้าลองฟัง: เทียบเสียงเดิม
// เรียกแบบปลอดภัย: ปิดเสียงอยู่ = ไม่เล่น • เลือกเสียงตามธีมเกมที่เปิดอยู่ก่อน
// ทุกชื่อเสียงแจ้งไปที่ juice.jsx ด้วย (แม้ปิดเสียงอยู่) เพื่อเล่นภาพคู่กัน
const subs = new Set(); let lastAt = 0, lastCount = 0, enabled = false;
export const onSfx = f => { subs.add(f); return () => subs.delete(f); };
export const setSfxOn = v => { enabled = v; };
const VARY = new Set(['click', 'select', 'vote', 'card', 'draw', 'flip', 'coin', 'count']);
export const play = (on, name) => {
  lastAt = performance.now(); if (name === 'count') lastCount = lastAt;
  subs.forEach(f => { try { f(name); } catch { /* ignore */ } });
  if (!on) return; const f = THEMES[theme]?.[name] || SFX[name];
  pit = VARY.has(name) ? 0.95 + Math.random() * 0.1 : 1;
  try {
    const p = synthOnly ? null : plan(theme, name, !!THEMES[theme]?.[name]); const c = p && ac(); const ok = c && playParts(c, out(c), p.parts, pit);
    if (!ok || p.synth) f?.();
    if (name === 'win' && !ok) crowd(0.35);
  } catch { /* ignore */ } finally { pit = 1; }
};
// 5 วิสุดท้ายของวงเวลา (หลายวงพร้อมกันนับครั้งเดียว • เกมที่นับเองอยู่แล้วไม่ซ้อน)
export const tickDown = n => { setTimeout(() => { const t = performance.now(); if (t - lastCount < 700) return; lastCount = t; subs.forEach(f => f('tick')); if (enabled) try { tone(n <= 2 ? 1180 : 880, 0.07, { type: 'triangle', gain: 0.045, attack: 0.002 }); thump(0, 0.12 + (5 - n) * 0.03); } catch { /* ignore */ } }, 30); };
// ปุ่มที่เกมไม่ได้ใส่เสียงไว้: ให้มีเสียงคลิกเบา ๆ เสมอ
if (typeof window !== 'undefined') window.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.disabled) return; const t = performance.now(); setTimeout(() => { if (lastAt < t - 60) play(enabled, 'click'); }, 45); }, { passive: true, capture: true });
