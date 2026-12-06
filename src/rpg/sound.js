// นิทานลูกเต๋า — เสียงสังเคราะห์ (Web Audio ไม่ใช้ไฟล์): เสียงเหตุการณ์ + เสียงบรรยากาศประจำฉาก
// ทุกเสียงผ่าน bus ของ sfx.js → ปรับดังเบาตามหลอดเสียงของเว็บ และปิดได้ด้วยปุ่มเสียงเดิม
import { ac, sfxOut } from '../sfx.js';

const dst = (c, d) => d || sfxOut(c);
const LOUD = 1.8; // เสียงเหตุการณ์ของเกมนี้ดังขึ้น (เดิมเบาเกิน ถูกเสียงบรรยากาศกลบ) — เสียงบรรยากาศส่ง dest มาเอง ไม่โดนคูณ
const vol = (g, d) => d ? g : Math.min(0.5, g * LOUD);
function tone(f, dur, { type = 'sine', gain = 0.08, at = 0, to = null, attack = 0.01, lp = 0, vib = 0, vibRate = 6, dest } = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibRate; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol(gain, dest), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(g); } else o.connect(g);
  g.connect(dst(c, dest)); o.start(t); o.stop(t + dur + 0.05);
}
let noiseBuf = null;
function nbuf(c) { if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) { const len = c.sampleRate * 2; noiseBuf = c.createBuffer(1, len, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; }
function noise(dur, { gain = 0.12, at = 0, freq = 1200, to = null, type = 'lowpass', q = 0.8, attack = 0.005, dest } = {}) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  const s = c.createBufferSource(); s.buffer = nbuf(c); s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(freq, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol(gain, dest), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(dst(c, dest)); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const thump = (at = 0, gain = 0.3, f = 140, dest) => tone(f, 0.35, { at, gain, to: 38, attack: 0.004, dest });

// ---------- เสียงเหตุการณ์ ----------
export const RPG_SFX = {
  dice: () => { for (let i = 0; i < 7; i++) noise(0.04, { at: i * 0.055 + Math.random() * 0.02, gain: 0.09, freq: 2500 + Math.random() * 2500, type: 'bandpass', q: 3 }); tone(900, 0.06, { at: 0.42, type: 'triangle', gain: 0.05 }); },
  slash: () => { noise(0.22, { gain: 0.14, freq: 5000, to: 700, type: 'bandpass', q: 1.2 }); thump(0.16, 0.32); noise(0.1, { at: 0.16, gain: 0.1, freq: 1800 }); },
  miss: () => { noise(0.3, { gain: 0.08, freq: 3500, to: 500, type: 'bandpass', q: 1 }); },
  magic: () => { tone(220, 0.5, { type: 'sawtooth', gain: 0.05, to: 880, lp: 1800 }); noise(0.6, { gain: 0.1, freq: 600, to: 3000, type: 'bandpass', q: 0.8 }); thump(0.45, 0.35, 110); noise(0.5, { at: 0.45, gain: 0.12, freq: 900, to: 200 }); },
  heal: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.7, { at: i * 0.07, gain: 0.045, type: 'sine' })); tone(2093, 0.9, { at: 0.35, gain: 0.02, vib: 8, vibRate: 7 }); },
  potion: () => { [0, 0.12, 0.22, 0.34].forEach((at, i) => tone(300 + i * 60, 0.1, { at, gain: 0.07, to: 700 + i * 90 })); RPG_SFX.heal(); },
  shield: () => { tone(1250, 0.5, { type: 'square', gain: 0.03, lp: 3500 }); tone(1310, 0.45, { type: 'square', gain: 0.025, lp: 3500 }); thump(0, 0.2, 200); },
  bomb: () => { noise(1.1, { gain: 0.3, freq: 1600, to: 60 }); thump(0, 0.5, 90); thump(0.12, 0.3, 70); },
  crit: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { at: i * 0.09, type: 'triangle', gain: 0.07 })); tone(1568, 1, { at: 0.4, gain: 0.04, vib: 10, vibRate: 8 }); },
  fumble: () => { tone(330, 0.25, { type: 'sawtooth', gain: 0.05, lp: 900, to: 300 }); tone(294, 0.25, { at: 0.25, type: 'sawtooth', gain: 0.05, lp: 900, to: 270 }); tone(262, 0.7, { at: 0.5, type: 'sawtooth', gain: 0.05, lp: 800, to: 180, vib: 6, vibRate: 5 }); },
  roar: () => { tone(110, 0.9, { type: 'sawtooth', gain: 0.07, to: 70, lp: 700, vib: 12, vibRate: 22 }); noise(0.9, { gain: 0.1, freq: 500, to: 180 }); },
  bossRoar: () => { thump(0, 0.5, 80); tone(80, 1.8, { type: 'sawtooth', gain: 0.09, to: 45, lp: 500, vib: 9, vibRate: 18, attack: 0.15 }); tone(122, 1.6, { type: 'sawtooth', gain: 0.05, to: 60, lp: 600, vib: 14, vibRate: 25, attack: 0.2 }); noise(1.8, { gain: 0.14, freq: 400, to: 90, attack: 0.15 }); thump(1.2, 0.4, 70); },
  enemyDie: () => { tone(400, 0.6, { type: 'triangle', gain: 0.06, to: 80 }); noise(0.4, { at: 0.2, gain: 0.08, freq: 2500, to: 400, type: 'bandpass' }); },
  down: () => { thump(0, 0.45, 100); tone(220, 0.9, { at: 0.1, type: 'triangle', gain: 0.05, to: 110 }); },
  hurt: () => { thump(0, 0.3, 160); noise(0.12, { gain: 0.08, freq: 1500 }); },
  scene: () => { noise(1.4, { gain: 0.06, freq: 400, to: 4000, type: 'bandpass', q: 0.6, attack: 0.4 }); [392, 523, 659, 784].forEach((f, i) => tone(f, 1.2, { at: 0.3 + i * 0.15, gain: 0.04 })); },
  page: () => { noise(0.18, { gain: 0.05, freq: 3000, to: 1200, type: 'bandpass', q: 0.7, attack: 0.03 }); },
  loot: () => { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.25, { at: i * 0.06, type: 'triangle', gain: 0.05 })); },
};
export const rpgSfx = (on, name) => { if (!on) return; try { RPG_SFX[name]?.(); } catch { /* ignore */ } };

// เลือกเสียงให้ผลลูกเต๋าทั้งชุด (ไล่ทีละอัน ห่างกันนิดหน่อย)
export function playDiceLog(on, e) {
  if (!on) return; rpgSfx(on, 'dice');
  const steps = [];
  (e.list || []).forEach(d => {
    if (d.kind === 'heal') steps.push(d.skill ? 'heal' : 'potion');
    else if (d.kind === 'defend') steps.push('shield');
    else if (d.kind === 'bomb') steps.push('bomb');
    else if (d.kind === 'charm') steps.push('loot');
    else if (d.kind === 'attack' || d.kind === 'skill') steps.push(d.res === 'CRIT' ? 'crit' : d.res === 'FUMBLE' ? 'fumble' : d.dmg ? (d.skill && /ไฟ/.test(d.skill) ? 'magic' : 'slash') : 'miss', ...(d.dead ? ['enemyDie'] : []));
    else if (d.kind === 'check') steps.push(d.res === 'CRIT' ? 'crit' : d.res === 'FUMBLE' ? 'fumble' : null);
  });
  (e.foes || []).forEach(f => steps.push(f.down ? 'down' : f.hit ? 'hurt' : 'miss'));
  steps.filter(Boolean).slice(0, 8).forEach((s, i) => setTimeout(() => rpgSfx(on, s), 1150 + i * 380));
}

// ---------- เสียงบรรยากาศประจำฉาก (วนไปเรื่อย ๆ เบา ๆ) ----------
let amb = null;
export function stopAmbient() {
  const a = amb; amb = null; if (!a) return;
  a.alive = false; a.timers.forEach(clearTimeout);
  const c = ac(); if (!c) return;
  a.bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
  setTimeout(() => { a.nodes.forEach(n => { try { n.stop(); } catch { /* */ } }); try { a.bus.disconnect(); } catch { /* */ } }, 2000);
}
export function startAmbient(kind, { boss = false, level = 0.6 } = {}) {
  const key = kind + (boss ? '+boss' : '');
  if (amb && amb.key === key) return; stopAmbient();
  const c = ac(); if (!c) return;
  const bus = c.createGain(); bus.gain.value = 0.0001; bus.connect(sfxOut(c)); bus.gain.setTargetAtTime(level, c.currentTime, 1.2);
  const a = amb = { key, bus, nodes: [], timers: [], alive: true };
  // เสียงพื้นหลังต่อเนื่อง: noise กรองความถี่ + ค่อย ๆ ขึ้นลงด้วย LFO
  const bed = (freq, { type = 'lowpass', gain = 0.05, q = 0.7, lfo = 0, rate = 0.08 } = {}) => {
    const s = c.createBufferSource(); s.buffer = nbuf(c); s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = gain;
    if (lfo) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = rate; og.gain.value = lfo; o.connect(og); og.connect(g.gain); o.start(); a.nodes.push(o); }
    s.connect(f); f.connect(g); g.connect(bus); s.start(0, Math.random() * 2); a.nodes.push(s);
  };
  const drone = (f, { type = 'sine', gain = 0.02, lp = 0 } = {}) => {
    const o = c.createOscillator(); o.type = type; o.frequency.value = f; const g = c.createGain(); g.gain.value = gain;
    if (lp) { const fl = c.createBiquadFilter(); fl.frequency.value = lp; o.connect(fl); fl.connect(g); } else o.connect(g);
    g.connect(bus); o.start(); a.nodes.push(o);
  };
  // เสียงที่โผล่มาเป็นระยะแบบสุ่ม
  const every = (min, max, fn) => { const go = () => { const id = setTimeout(() => { if (!a.alive) return; try { fn(); } catch { /* */ } go(); }, min + Math.random() * (max - min)); a.timers.push(id); if (a.timers.length > 50) a.timers.splice(0, 25); }; go(); };
  const B = { dest: bus };
  const pent = [262, 294, 330, 392, 440, 523, 587, 659];
  if (kind === 'temple') {          // ป่ากลางคืน: ลมผ่านใบไม้ จิ้งหรีด นกกลางคืน
    bed(900, { type: 'bandpass', gain: 0.035, lfo: 0.02, rate: 0.07 });
    every(600, 1800, () => { const f = 4200 + Math.random() * 800; for (let i = 0; i < 5; i++) tone(f, 0.04, { ...B, at: i * 0.07, gain: 0.012 }); });
    every(5000, 11000, () => { tone(700, 0.25, { ...B, gain: 0.02, to: 520 }); tone(700, 0.3, { ...B, at: 0.4, gain: 0.018, to: 480 }); });
  } else if (kind === 'sky') {      // บนฟ้า: ลมแรงพัดหวีด โมบายกระดิ่ง
    bed(500, { type: 'bandpass', gain: 0.05, q: 1.2, lfo: 0.035, rate: 0.12 });
    every(1500, 4500, () => { const f = [1568, 1760, 2093, 2349, 2637][Math.floor(Math.random() * 5)]; tone(f, 1.8, { ...B, gain: 0.018, type: 'sine' }); tone(f * 2.01, 1.2, { ...B, gain: 0.006 }); });
  } else if (kind === 'mine') {     // ในถ้ำ: เสียงครางต่ำ น้ำหยด เสียงขุดไกล ๆ
    bed(120, { gain: 0.08, lfo: 0.03, rate: 0.05 }); drone(55, { gain: 0.025, type: 'triangle' });
    every(1200, 3500, () => { const f = 1400 + Math.random() * 900; tone(f, 0.12, { ...B, gain: 0.03, to: f * 0.45 }); });
    every(7000, 15000, () => { [0, 0.5, 1].forEach(at => thump(at, 0.12, 90, bus)); });
  } else if (kind === 'ship') {     // กลางทะเลพายุ: คลื่น ไม้ลั่นเอี๊ยด ฟ้าร้อง
    bed(500, { gain: 0.06, lfo: 0.05, rate: 0.13 }); bed(2500, { type: 'highpass', gain: 0.012, lfo: 0.01, rate: 0.2 });
    every(4000, 9000, () => tone(140 + Math.random() * 60, 0.7, { ...B, type: 'sawtooth', gain: 0.012, lp: 600, to: 90 + Math.random() * 60, vib: 6, vibRate: 30 }));
    every(12000, 25000, () => { noise(2.2, { ...B, gain: 0.12, freq: 700, to: 60, attack: 0.02 }); thump(0.05, 0.2, 70, bus); });
  } else if (kind === 'sunken') {   // ใต้น้ำ: เสียงอู้อี้ ฟองอากาศ เสียงร้องปลาวาฬไกล ๆ
    bed(260, { gain: 0.07, lfo: 0.03, rate: 0.06 }); drone(73, { gain: 0.015 });
    every(700, 2600, () => { const n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const f = 500 + Math.random() * 700; tone(f, 0.08, { ...B, at: i * 0.09, gain: 0.025, to: f * 1.8 }); } });
    every(14000, 26000, () => tone(300, 3, { ...B, gain: 0.02, to: 180, vib: 15, vibRate: 0.8, attack: 0.8, lp: 900 }));
  } else if (kind === 'fair') {     // งานวัดร้างตีสาม: กล่องดนตรีเพี้ยน ๆ ลมเย็น
    bed(700, { type: 'bandpass', gain: 0.03, lfo: 0.015, rate: 0.06 });
    let step = 0; const mel = [659, 587, 523, 494, 440, 523, 494, 415];
    every(420, 520, () => { const f = mel[step++ % mel.length] * (Math.random() < 0.1 ? 0.97 : 1); tone(f, 0.9, { ...B, type: 'triangle', gain: 0.016 }); tone(f * 2, 0.5, { ...B, gain: 0.005 }); });
    every(9000, 18000, () => noise(1.5, { ...B, gain: 0.03, freq: 1200, to: 3000, type: 'bandpass', q: 4, attack: 0.5 }));
  } else if (kind === 'frost') {    // หิมะ: ลมหวีดแรง เกล็ดน้ำแข็งกริ๊ง
    bed(700, { type: 'bandpass', gain: 0.055, q: 1.6, lfo: 0.04, rate: 0.09 }); bed(3000, { type: 'highpass', gain: 0.01, lfo: 0.008, rate: 0.15 });
    every(2500, 6000, () => { for (let i = 0; i < 3; i++) tone(2600 + Math.random() * 1600, 0.6, { ...B, at: i * 0.12, gain: 0.008 }); });
  } else if (kind === 'vamp') {     // คฤหาสน์: ออร์แกนต่ำ นาฬิกาตีก ค้างคาว
    drone(65, { type: 'sawtooth', gain: 0.01, lp: 300 }); drone(98, { type: 'triangle', gain: 0.008 });
    every(1000, 1000, () => tone(1800, 0.03, { ...B, gain: 0.01 }));
    every(8000, 16000, () => { for (let i = 0; i < 4; i++) tone(6000 + Math.random() * 2000, 0.03, { ...B, at: i * 0.06, gain: 0.008 }); });
  } else if (kind === 'desert') {   // ทะเลทราย: ลมทราย ฟันกระทบ กลองไกล
    bed(1500, { type: 'bandpass', gain: 0.03, q: 0.8, lfo: 0.025, rate: 0.05 });
    every(6000, 12000, () => { [0, 0.3, 0.6].forEach(at => thump(at, 0.08, 110, bus)); });
    every(4000, 9000, () => { const sc = [294, 311, 370, 392, 440]; tone(sc[Math.floor(Math.random() * 5)], 1.2, { ...B, type: 'triangle', gain: 0.012, vib: 4, vibRate: 5 }); });
  } else if (kind === 'tower') {    // หอคอยพ่อมด: กระดิ่งเวทมนตร์ ฟองยาเดือด
    bed(400, { gain: 0.02, lfo: 0.01, rate: 0.1 });
    every(1500, 4000, () => { const f = pent[Math.floor(Math.random() * pent.length)] * 2; tone(f, 0.5, { ...B, gain: 0.014, to: f * 1.5 }); });
    every(800, 2200, () => { const f = 300 + Math.random() * 400; tone(f, 0.06, { ...B, gain: 0.02, to: f * 2 }); });
  } else if (kind === 'mushroom') { // ป่าเห็ด: พรมเสียงฝัน ระฆังแก้ว
    drone(131, { gain: 0.008 }); drone(196, { gain: 0.006 }); bed(1200, { type: 'bandpass', gain: 0.015, lfo: 0.01, rate: 0.05 });
    every(1200, 3200, () => { const f = [784, 880, 988, 1175, 1319][Math.floor(Math.random() * 5)]; tone(f, 2, { ...B, gain: 0.012, attack: 0.3 }); });
  } else if (kind === 'dino') {     // ป่าดึกดำบรรพ์: แมลง เสียงคำรามไกล
    bed(3500, { type: 'bandpass', gain: 0.02, q: 2, lfo: 0.015, rate: 0.3 });
    every(9000, 18000, () => tone(90, 1.6, { ...B, type: 'sawtooth', gain: 0.03, lp: 400, to: 60, vib: 8, vibRate: 12, attack: 0.2 }));
    every(2000, 5000, () => { const f = 1500 + Math.random() * 1500; tone(f, 0.15, { ...B, gain: 0.012, to: f * 1.3 }); });
  } else if (kind === 'clock') {    // เมืองสตีมพังก์: ติ๊กต็อก ไอน้ำ ระฆังหอนาฬิกา
    every(500, 500, () => tone(2400, 0.02, { ...B, gain: 0.012 }));
    every(7000, 14000, () => noise(1.2, { ...B, gain: 0.03, freq: 3000, to: 1500, type: 'bandpass', q: 1, attack: 0.05 }));
    every(20000, 35000, () => [0, 1.2].forEach(at => tone(220, 2.5, { ...B, at, gain: 0.02, type: 'triangle' })));
  } else {
    bed(600, { type: 'bandpass', gain: 0.03, lfo: 0.015 });
    every(3000, 7000, () => tone(pent[Math.floor(Math.random() * pent.length)], 1, { ...B, gain: 0.012 }));
  }
  if (boss) {                       // ฉากบอส: กลองเต้นเหมือนหัวใจ + โน้ตต่ำกดดัน
    drone(41, { type: 'sawtooth', gain: 0.012, lp: 200 });
    every(1150, 1250, () => { thump(0, 0.16, 70, bus); thump(0.22, 0.11, 70, bus); });
  }
}

// เสียงพึมพำตอนคำเล่าขึ้นทีละคำ (แบบตัวละครพูดภาษาตัวเอง) — gm = เสียงคุณตาทุ้ม ๆ, npc = แหลมกว่า
export function babble(voice = 'gm') {
  const npc = voice === 'npc'; const base = npc ? 290 : 140;
  const f = base * (0.85 + Math.random() * 0.4);
  tone(f, 0.07, { type: 'square', gain: npc ? 0.028 : 0.034, lp: npc ? 2200 : 1300, to: f * (0.88 + Math.random() * 0.24), attack: 0.005 });
}
