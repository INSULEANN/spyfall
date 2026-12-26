// เกม สีไรวะ (type 'hu', id 'sirai') — คนใบ้เลือก 1 สีจากการ์ด 4 สี พูดบอกว่าเป็นสีแบบไหน ทุกคนส่งตัวละครไปยืนบนช่องสีที่คิดว่าใช่
// ลำดับช่วง: pick → clue1 → place1 → clue2 → place2 → reveal → (คนถัดไปใบ้) … → มีคนถึงเป้าหลังเฉลย = จบเกม
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import './sirai.css';
import { play as sfx } from './sfx.js';
import { rint, pick } from './rand.js';
import { Char } from './char.jsx';
import { Avatar, Outcome, Leaderboard, HostBar, SecH, TimerRing, ActionSheet } from './ui.jsx';
import { COLS, ROWS, CELLS, COLORS, LAB, dist, rowOf, colOf, cellAt, coord, inkOn } from './sirai/colors.js';
import { DuelBox, GAME_NAME } from './sirai/duel.jsx';
import { HU_MIN, HU_MAX } from './limits.js';
export { HU_MIN, HU_MAX };

export const HU_GOALS = [15, 25, 35, 50], HU_GOAL = 25, HU_WIN = 3;   // HU_WIN = แต้มสะสมของห้องที่ผู้ชนะได้
export const WORD_MAX = 40, MAX_ROUNDS = 80;                          // กันเกมไม่จบถ้าไม่มีใครได้แต้มเลย
// วินาทีของแต่ละช่วง [ไว, ปกติ, ชิล] • place = ใครไวใครได้ (ทุกคนพร้อมกัน) • turn = วางทีละคน (ต่อคน)
export const SPEED = { fast: 0, normal: 1, slow: 2 };
export const SECS = { pick: [20, 30, 45], clue1: [30, 45, 75], place: [25, 40, 60], turn: [12, 20, 30], clue2: [20, 35, 60] };
export const AWAY_MS = 5000, REVEAL_MS = 7400, REVEAL_REST = 14000;
const STAGES = [1500, 3100, 4700, 6300];   // เฉลย: ช่องกลาง → 3×3 → 5×5 → แต้มคนใบ้

const arr = a => Object.values(a || []).filter(x => x != null);
export const huFix = r => { ['order', 'card', 'q', 'used', 'hist'].forEach(k => { r[k] = arr(r[k]); }); ['t1', 't2', 'pts', 'duels', 'dared', 'locked', 'evict'].forEach(k => { r[k] = r[k] || {}; }); Object.values(r.duels).forEach(d => { d.m = d.m || {}; }); return r; };

// ---------- ตัวช่วย ----------
const here = (cur, id) => !!cur.players?.[id] && cur.players[id].online !== false;
export const guessers = r => r.order.filter(id => id !== r.giver);
export const slotOf = r => (r.phase === 'place1' ? 't1' : r.phase === 'place2' ? 't2' : null);
export const taken = r => new Set([...Object.values(r.t1 || {}), ...Object.values(r.t2 || {})]);
// คะแนนของช่อง: ตรงช่อง 3 • ในกรอบ 3×3 ได้ 2 • ขอบของ 5×5 ได้ 1 (ช่องเฉลยติดขอบกระดาน = กรอบแหว่งไปเอง)
export const ringOf = (cell, target) => Math.max(Math.abs(rowOf(cell) - rowOf(target)), Math.abs(colOf(cell) - colOf(target)));
export const ptsOf = (cell, target) => [3, 2, 1][ringOf(cell, target)] || 0;
export function gains(r) {
  const g = {}; let n = 0;
  guessers(r).forEach(id => { g[id] = 0; [r.t1[id], r.t2[id]].forEach(c => { if (c == null) return; g[id] += ptsOf(c, r.target); if (ringOf(c, r.target) <= 1) n++; }); });
  if (r.order.includes(r.giver)) g[r.giver] = n; return g;
}
// การ์ด 4 สี: ต่างกันชัด (ระยะสีในสายตาคน) และไม่ซ้ำสีที่เคยเป็นคำตอบในเกมนี้
export function makeCard(used = []) {
  const ban = new Set(used); let gap = .24;
  for (let t = 0; ; t++) { if (t % 30 === 29) gap *= .9; const c = []; for (let k = 0; k < 60 && c.length < 4; k++) { const x = rint(CELLS); if (!ban.has(x) && c.every(y => dist(LAB[x], LAB[y]) >= gap)) c.push(x); } if (c.length === 4) return c; }
}
// ห้ามบอกพิกัดเป็นคำใบ้ เช่น "C7" หรือ "c 12"
export const clueBad = w => /(^|[^a-z])[a-l]\s*[-–]?\s*\d{1,2}(?!\d)/i.test(String(w || '').replace(/[๐-๙]/g, c => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)));
const ms = (r, k) => SECS[k][r.sp] * 1000;
const go = (r, phase, now, len) => { r.phase = phase; r.at = now; r.until = now + len; };
const tell = (r, now, text) => { r.note = { n: (r.note?.n || 0) + 1, at: now, text }; };

export function makeHuRound(ids, set = {}, number = 1, t0 = Date.now(), mem = {}) {
  const k = Math.max(0, ids.indexOf(mem?.next)), order = [...ids.slice(k), ...ids.slice(0, k)], pts = {}; ids.forEach(id => { pts[id] = 0; });
  const r = { number, kind: 'hu', order, giver: order[0], no: 1, goal: Math.max(5, Math.min(100, +set.goal || HU_GOAL)), mode: set.mode === 'turn' ? 'turn' : 'fast', duelOn: !!set.duel, sp: SPEED[set.speed] ?? 1, pts, used: [], hist: [], startedAt: t0 };
  start(r, t0); return r;
}
function start(r, now) { r.card = makeCard(r.used); r.target = null; r.clue1 = r.clue2 = null; r.t1 = {}; r.t2 = {}; r.q = []; r.gain = null; r.last = null; r.nextG = null; r.duels = {}; r.dared = {}; r.locked = {}; r.evict = {}; go(r, 'pick', now, ms(r, 'pick')); }
const after = (r, id) => r.order[(r.order.indexOf(id) + 1) % r.order.length];
function finish(cur, now) {
  const r = cur.round, points = {}, sc = { ...(cur.scores || {}) }; const top = Math.max(0, ...r.order.map(id => r.pts[id] || 0)); const win = top > 0 ? r.order.filter(id => (r.pts[id] || 0) === top) : [];
  Object.keys(cur.players || {}).forEach(id => { points[id] = win.includes(id) ? HU_WIN : 0; sc[id] = (sc[id] || 0) + points[id]; });
  cur.huMem = { next: r.nextG && r.order.includes(r.nextG) ? r.nextG : after(r, r.giver) || null };
  r.phase = 'done'; r.at = now; cur.status = 'result'; cur.scores = sc; cur.result = { type: 'hu', points, win, top }; return cur;
}
function nextRound(cur, now) {
  const r = cur.round; if (Object.values(r.pts).some(p => p >= r.goal) || r.no >= MAX_ROUNDS || r.order.length < 2) return finish(cur, now);
  let g = r.nextG && r.order.includes(r.nextG) ? r.nextG : after(r, r.giver); for (let i = 0; i < r.order.length && !here(cur, g); i++) g = after(r, g);   // ข้ามคนที่หลุดอยู่
  r.giver = g; r.no++; start(r, now); return cur;
}
// คนใบ้หลุดก่อนได้ใบ้ → ยกเลิกตานี้ ไม่มีใครได้แต้ม คนถัดไปใบ้แทน
const skipGiver = (cur, now) => { const r = cur.round; tell(r, now, '📴 คนใบ้หลุด ข้ามไปให้คนถัดไปใบ้แทน'); return nextRound(cur, now); };
function toPlace(r, k, now) {
  const base = r.order.indexOf(r.giver); const g = base < 0 ? guessers(r) : r.order.map((_, i) => r.order[(base + i) % r.order.length]).slice(1);
  r.q = r.mode === 'turn' ? (k === 1 ? g : g.reverse()) : [];   // วางทีละคน: เริ่มจากคนถัดจากคนใบ้ (เวียนทุกตา) • ตัวที่ 2 วนกลับ คนท้ายได้วางก่อน
  go(r, 'place' + k, now, ms(r, r.mode === 'turn' ? 'turn' : 'place'));
}
function endPlace(cur, now) {
  const r = cur.round; r.q = []; if (r.phase === 'place1') { go(r, 'clue2', now, ms(r, 'clue2')); return cur; }
  r.gain = gains(r); Object.entries(r.gain).forEach(([id, p]) => { r.pts[id] = (r.pts[id] || 0) + p; });
  r.used = [...r.used, r.target]; r.hist = [...r.hist, { by: r.giver, cell: r.target, c1: r.clue1 || '', c2: r.clue2 || '', gain: r.gain }].slice(-MAX_ROUNDS);
  go(r, 'reveal', now, REVEAL_MS + REVEAL_REST); return cur;
}
// ---------- ท้าชิงช่อง (เปิดในห้องรอ) ----------
// ดวล = เกริ่น → เล่น 5 วิ → เผื่อเน็ตช้า → โชว์ผล แล้วค่อยย้ายตัว • ผูกกับช่อง: duels['c'+ช่อง] (คนแรกที่ท้าได้ไป)
export const DUEL = { intro: 1400, play: 5000, grace: 1500, show: 2400 }, EVICT_MS = 10000, DUEL_GAMES = ['rps', 'odd', 'tug'], TAP_MAX = 90, ODD_MISS = 1000;
const BEAT = { r: 's', p: 'r', s: 'p' };
export const ck = cell => 'c' + cell;
export const duelOf = (r, id) => Object.values(r.duels).find(d => d.by === id || d.own === id);
export const settled = r => !Object.keys(r.duels).length && !Object.keys(r.evict).length;   // ช่วงวางจบได้เมื่อดวลกับย้ายช่องจบหมดแล้ว
export const standing = (r, cell) => Object.keys(r.t1).find(x => r.t1[x] === cell) || Object.keys(r.t2).find(x => r.t2[x] === cell);
// เหตุผลที่ท้าช่องนี้ไม่ได้ (null = ท้าได้)
export function whyDare(r, me, cell, now) {
  const w = whyNot(r, me, cell); if (w !== 'taken') return w || 'empty'; if (!r.duelOn) return 'off'; const own = standing(r, cell); if (own === me) return 'self';
  if (r.duels[ck(cell)]) return 'fight'; if (r.locked[ck(cell)]) return 'locked'; if (r.evict[me]) return 'evict'; if (r.dared[me]) return 'used'; if (duelOf(r, own) || r.evict[own]) return 'fight'; return now >= r.until ? 'late' : null;
}
export function huDare(cur, me, cell, now, game = pick(DUEL_GAMES)) {
  const r = cur.round; if (!live(cur) || whyDare(r, me, cell, now)) return; const own = standing(r, cell); r.dared[me] = true; r.dn = (r.dn || 0) + 1;
  r.duels[ck(cell)] = { n: r.dn, game, cell, by: me, own, ok: r.t1[own] === cell ? 't1' : 't2', st: 'play', at: now, until: now + DUEL.intro + DUEL.play + DUEL.grace, odd: rint(9), m: {} }; return cur;
}
// ส่งผลมินิเกม: rps = 'r'|'p'|'s' • odd = เวลาที่หาเจอ (ms จับในเครื่องตัวเอง) • tug = ยอดกดสะสม (ส่งเป็นชุด)
export function huDuelMove(cur, me, n, v, fin, now) {
  const r = cur.round; if (!live(cur)) return; const d = Object.values(r.duels).find(x => x.n === n); if (!d || d.st !== 'play' || ![d.by, d.own].includes(me) || now >= d.until) return; const old = d.m[me]; if (old?.fin) return;
  if (d.game === 'rps') { if (!BEAT[v]) return; fin = true; } else { if (!Number.isFinite(v)) return; v = Math.round(d.game === 'tug' ? Math.max(old?.v || 0, Math.min(TAP_MAX, v)) : Math.max(120, Math.min(30000, v))); if (d.game === 'odd') fin = true; }
  d.m[me] = { v, fin: !!fin }; return cur;
}
// เสมอทุกแบบ (รวมไม่เล่นทั้งคู่) = เจ้าของช่องอยู่ต่อ
export function duelWin(d) {
  const a = d.m[d.by]?.v, b = d.m[d.own]?.v; if (a == null) return d.own;
  const ok = d.game === 'rps' ? b == null || BEAT[a] === b : d.game === 'odd' ? b == null || a < b : a > (b || 0); return ok ? d.by : d.own;
}
const duelDue = (d, now) => now >= d.until || (d.st === 'play' && !!d.m[d.by]?.fin && !!d.m[d.own]?.fin);
const mishap = (r, now) => Object.values(r.duels).some(d => duelDue(d, now)) || Object.values(r.evict).some(e => now >= e.until);
// มีคนเสียเวลาไปกับการดวล แล้วยังไม่ได้วางตัวของช่วงนี้ → เติมเวลาให้พอเลือกช่อง
function breathe(r, now, ids) { const s = slotOf(r); if (r.mode === 'turn') { if (ids.includes(r.q[0])) go(r, r.phase, now, ms(r, 'turn')); } else if (ids.some(id => r.order.includes(id) && r[s][id] == null)) r.until = Math.max(r.until, now + EVICT_MS); }
function endDuel(cur, d, now) {
  const r = cur.round, s = slotOf(r); delete r.duels[ck(d.cell)]; r.locked[ck(d.cell)] = true;
  if (d.win === d.by) {
    if (r[d.ok][d.own] === d.cell) { delete r[d.ok][d.own]; r.evict[d.own] = { k: d.ok, from: d.cell, until: now + EVICT_MS }; }
    r[s][d.by] = d.cell; r.last = { n: (r.last?.n || 0) + 1, id: d.by, cell: d.cell }; if (r.mode === 'turn' && r.q[0] === d.by) { r.q = r.q.slice(1); if (r.q.length) go(r, r.phase, now, ms(r, 'turn')); }
  }
  breathe(r, now, [d.by, d.own]);
}
// ย้ายไม่ทัน → ช่องว่างที่ใกล้ช่องเดิมที่สุด
function rehome(r, id, now, cell) {
  const e = r.evict[id], T = taken(r); if (cell == null) { let best = 1e9; for (let c = 0; c < CELLS; c++) { const q = (rowOf(c) - rowOf(e.from)) ** 2 + (colOf(c) - colOf(e.from)) ** 2; if (!T.has(c) && q < best) { best = q; cell = c; } } }
  delete r.evict[id]; r[e.k][id] = cell; r.last = { n: (r.last?.n || 0) + 1, id, cell }; breathe(r, now, [id]);
}
function runDuels(cur, now, all) {
  const r = cur.round; Object.values(r.duels).forEach(d => { if (all) { if (d.st === 'play') d.win = d.own; endDuel(cur, d, now); } else if (duelDue(d, now)) { if (d.st === 'show') endDuel(cur, d, now); else { d.win = duelWin(d); d.st = 'show'; d.end = now; d.until = now + DUEL.show; } } });
  Object.entries(r.evict).forEach(([id, e]) => { if (all || now >= e.until) rehome(r, id, now); });
}

const live = (cur, ph) => cur.status === 'playing' && cur.round?.kind === 'hu' && (!ph || cur.round.phase === ph);
const allPlaced = cur => { const r = cur.round, s = slotOf(r); return settled(r) && guessers(r).filter(id => here(cur, id)).every(id => r[s][id] != null); };

// ---------- การกระทำ (เรียกใน transaction) ----------
export function huPick(cur, me, cell, now) { const r = cur.round; if (!live(cur, 'pick') || me !== r.giver || !r.card.includes(cell)) return; r.target = cell; go(r, 'clue1', now, ms(r, 'clue1')); return cur; }
// text ว่าง = พูดในห้องเสียงแล้ว
export function huClue(cur, me, text, now) {
  const r = cur.round; if (!live(cur) || me !== r.giver || !['clue1', 'clue2'].includes(r.phase)) return; const t = String(text || '').trim().slice(0, WORD_MAX); if (clueBad(t)) return;
  const k = r.phase === 'clue1' ? 1 : 2; r['clue' + k] = t || null; toPlace(r, k, now); return cur;
}
// พิมพ์ตามหลังได้ (พูดไปแล้ว อยากให้ขึ้นจอด้วย) — เฉพาะคำใบ้ที่ยังว่าง ระหว่างที่ยังวางอยู่
export function huLate(cur, me, text) { const r = cur.round, s = slotOf(r), t = String(text || '').trim().slice(0, WORD_MAX); if (!live(cur) || me !== r.giver || !s || !t || clueBad(t)) return; const k = s === 't1' ? 'clue1' : 'clue2'; if (r[k]) return; r[k] = t; return cur; }
// เหตุผลที่วางช่องนี้ไม่ได้ (ใช้ทั้งใน transaction และบนหน้าจอ)
export function whyNot(r, me, cell) {
  const s = slotOf(r); if (!s || me === r.giver || !r.order.includes(me)) return 'phase'; if (duelOf(r, me)) return 'busy';
  if (!r.evict[me]) { if (r[s][me] != null) return 'done'; if (r.mode === 'turn' && r.q[0] !== me) return 'turn'; }   // โดนแย่งช่อง = ได้เลือกช่องใหม่ก่อน ไม่ต้องรอตา
  if (!Number.isInteger(cell) || cell < 0 || cell >= CELLS) return 'cell'; return taken(r).has(cell) ? 'taken' : null;
}
export function huPlace(cur, me, cell, now) {
  const r = cur.round; if (!live(cur) || whyNot(r, me, cell)) return;
  if (r.evict[me]) rehome(r, me, now, cell);
  else { r[slotOf(r)][me] = cell; r.last = { n: (r.last?.n || 0) + 1, id: me, cell }; if (r.mode === 'turn') { r.q = r.q.slice(1); if (r.q.length) go(r, r.phase, now, ms(r, 'turn')); } }
  return (r.mode === 'turn' ? !r.q.length && settled(r) : allPlaced(cur)) ? endPlace(cur, now) : cur;
}
// หมดเวลา / คนออก / คนที่ถึงตาหลุด → เดินเกมต่อเอง (ทุกเครื่องเรียก)
const stepDue = (cur, now) => {
  const r = cur.round; if (!slotOf(r)) return now >= r.until; if (r.mode !== 'turn') return allPlaced(cur) || (settled(r) && now >= r.until);
  if (!r.q.length) return settled(r); return !duelOf(r, r.q[0]) && !r.evict[r.q[0]] && (now >= r.until || (!here(cur, r.q[0]) && now >= r.at + AWAY_MS));
};
export function huDue(cur, now) { const r = cur.round; return live(cur) && (r.order.some(id => !cur.players?.[id]) || (!!slotOf(r) && mishap(r, now)) || stepDue(cur, now)); }
export function huTick(cur, now) {
  if (cur.round?.kind !== 'hu') return; huFix(cur.round); if (!huDue(cur, now)) return; const r = cur.round;
  const gone = r.order.filter(id => !cur.players?.[id]);
  if (gone.length) {
    const old = [...r.order], lost = gone.includes(r.giver), turn0 = r.q[0];
    const heir = id => { let x = id; do x = old[(old.indexOf(x) + 1) % old.length]; while (gone.includes(x) && x !== id); return x; };
    if (lost) r.nextG = heir(r.giver); else if (r.nextG && gone.includes(r.nextG)) r.nextG = heir(r.nextG);
    r.order = old.filter(id => !gone.includes(id)); r.q = r.q.filter(id => !gone.includes(id)); gone.forEach(id => { ['t1', 't2', 'pts', 'evict'].forEach(k => delete r[k][id]); if (r.gain) delete r.gain[id]; });
    if (r.order.length < 2) return finish(cur, now);
    // คู่ดวลออกจากห้อง: เจ้าของช่องออก = คนท้าได้ช่องเลย • คนท้าออก = เจ้าของอยู่ต่อ
    Object.values(r.duels).forEach(d => { if (gone.includes(d.by)) { delete r.duels[ck(d.cell)]; r.locked[ck(d.cell)] = true; breathe(r, now, [d.own]); } else if (gone.includes(d.own)) { d.win = d.by; endDuel(cur, d, now); } });
    if (lost && ['pick', 'clue1'].includes(r.phase)) return skipGiver(cur, now);
    if (lost && r.phase === 'clue2') { toPlace(r, 2, now); return cur; }
    if (r.mode === 'turn' && r.q.length && r.q[0] !== turn0) go(r, r.phase, now, ms(r, 'turn'));
    if (!huDue(cur, now)) return cur;
  }
  if (slotOf(r) && mishap(r, now)) { runDuels(cur, now); if (!stepDue(cur, now)) return cur; }
  return step(cur, now);
}
// หัวหน้าห้องกดข้าม: ปิดดวลที่ค้างก่อน (เจ้าของช่องอยู่ต่อ) แล้วเดินต่อ
export function huForce(cur, now) { if (!live(cur)) return; const r = huFix(cur.round), q0 = r.q[0]; if (slotOf(r) && !settled(r)) { runDuels(cur, now, true); if (r.mode === 'turn' && r.q[0] !== q0) return r.q.length ? cur : endPlace(cur, now); } return step(cur, now); }
function step(cur, now) {
  const r = cur.round, away = !here(cur, r.giver);
  if (r.phase === 'pick') { if (away) return skipGiver(cur, now); r.target = pick(r.card); go(r, 'clue1', now, ms(r, 'clue1')); return cur; }
  if (r.phase === 'clue1') { if (away) return skipGiver(cur, now); toPlace(r, 1, now); return cur; }
  if (r.phase === 'clue2') { toPlace(r, 2, now); return cur; }
  if (r.phase === 'reveal') return nextRound(cur, now);
  if (r.mode === 'turn') { r.q = r.q.slice(1); if (r.q.length) { go(r, r.phase, now, ms(r, 'turn')); return cur; } if (!settled(r)) return cur; }
  return endPlace(cur, now);
}

// ---------- กระดาน ----------
const Grid = memo(() => <>{COLORS.map((c, i) => <i key={i} data-c={i} style={{ background: c }} />)}</>);   // 288 ช่องวาดครั้งเดียว ของที่ขยับอยู่ชั้นบน
const Axis = memo(() => <><div className="hu-ax x" aria-hidden="true">{Array.from({ length: COLS }, (_, i) => <span key={i}>{i + 1}</span>)}</div><div className="hu-ax y" aria-hidden="true">{[...'ABCDEFGHIJKL'].map(x => <span key={x}>{x}</span>)}</div></>);
const at = c => ({ left: colOf(c) / COLS * 100 + '%', top: rowOf(c) / ROWS * 100 + '%' });
const edge = c => (rowOf(c) ? '' : 'dn ') + (colOf(c) < 3 ? 'l' : colOf(c) > COLS - 4 ? 'r' : '');   // ป้ายลอยไม่ล้นขอบกระดาน
function box(c, d) { const r0 = Math.max(0, rowOf(c) - d), r1 = Math.min(ROWS - 1, rowOf(c) + d), c0 = Math.max(0, colOf(c) - d), c1 = Math.min(COLS - 1, colOf(c) + d);
  return { left: c0 / COLS * 100 + '%', top: r0 / ROWS * 100 + '%', width: (c1 - c0 + 1) / COLS * 100 + '%', height: (r1 - r0 + 1) / ROWS * 100 + '%', transformOrigin: `${(colOf(c) - c0 + .5) / (c1 - c0 + 1) * 100}% ${(rowOf(c) - r0 + .5) / (r1 - r0 + 1) * 100}%` }; }
const Token = memo(({ id, cell, look, color, ring, name, mine, mood, pop, dim, no, foe }) => <span className={'hu-tok' + (mine ? ' mine' : '') + (dim ? ' dim' : '') + (no ? ' no' : '') + (foe ? ' vs' : '')} style={{ ...at(cell), '--pc': ring }} title={name}>
  <span className="hu-tk"><Char look={look} color={color} full size={40} mood={mood} /></span>{foe && <span className="hu-foe"><Char look={foe.look} color={foe.c} full size={40} mood="idle" /></span>}{foe && <b className="hu-x">⚔️</b>}{pop > 0 && <b className="hu-pop">+{pop}</b>}<em>{name}</em></span>);

export function HuBoard({ r, me, av, nameOf, canPlace, sel, setSel, cur, setCur, onPlace, onTaken, nope, dare, stage = 0, myTarget, scroller }) {
  const show = stage > 0, T = r.target, held = taken(r);
  const hit = e => { const c = e.target.dataset?.c; return c == null ? null : +c; };
  const key = e => { const c = cur ?? sel ?? cellAt(5, 11), d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (d) { e.preventDefault(); const n = cellAt(rowOf(c) + d[0], colOf(c) + d[1]); if (n >= 0) { setCur(n); if (canPlace) setSel(held.has(n) ? null : n); } } else if ((e.key === 'Enter' || e.key === ' ') && canPlace) { e.preventDefault(); if (e.repeat) return; const t = dare ?? cur; if (sel != null) onPlace(sel); else if (t != null && held.has(t)) onTaken(t); } else if (e.key === 'Escape') setSel(null); };
  const toks = ['t1', 't2'].flatMap(k => Object.entries(r[k] || {}).map(([id, cell]) => ({ k: k + id, id, cell })));
  return <div className="hu-scroll" ref={scroller}><div className="hu-frame"><Axis />
    <div className={'hu-board' + (canPlace ? ' can' : '') + (stage >= 2 ? ' lit' : '')} tabIndex={0} role="application" aria-label={`กระดานสี ${CELLS} ช่อง ใช้ลูกศรเลื่อน Enter วาง`} onKeyDown={key}
      onPointerMove={e => { const c = hit(e); if (c != null && c !== cur) setCur(c); }} onPointerLeave={() => setCur(null)}
      onClick={e => { const c = hit(e); if (c == null) return; setCur(c); if (!canPlace) return; if (held.has(c)) onTaken(c); else if (sel === c) onPlace(c); else setSel(c); }}>
      <Grid />
      {show && stage >= 3 && <u className="hu-box b5" style={box(T, 2)}><s>1</s></u>}{show && stage >= 2 && <u className="hu-box b3" style={box(T, 1)}><s>2</s></u>}
      {show && <u className="hu-hit" style={{ ...at(T), background: COLORS[T], color: inkOn(T) }}>★</u>}
      {!show && myTarget != null && <u className="hu-mine" style={{ ...at(myTarget), color: inkOn(myTarget) }}>★</u>}
      {cur != null && !show && <u className="hu-cur" style={at(cur)} />}
      {toks.map(t => { const a = av(t.id), p = show ? ptsOf(t.cell, T) : 0, on = p && stage >= 4 - p; return <Token key={t.k} id={t.id} cell={t.cell} look={a.look} color={a.c} ring={a.f} name={t.id === me ? 'คุณ' : nameOf(t.id)} mine={t.id === me} pop={on ? p : 0} mood={show ? (on ? 'happy' : stage >= 4 ? 'sad' : 'shock') : 'idle'} dim={show && stage >= 4 && !p} no={nope?.cell === t.cell} foe={r.duels[ck(t.cell)] ? av(r.duels[ck(t.cell)].by) : undefined} />; })}
      {!show && Object.values(r.evict).map(e => <u key={'e' + e.from + e.k} className="hu-poof" style={at(e.from)} />)}
      {dare != null && canPlace && <u className="hu-dare" style={at(dare)}><b className={edge(dare)}>⚔️ กดซ้ำ = ท้าดวล</b></u>}
      {nope && <u className="hu-nope" key={nope.k} style={at(nope.cell)}><b className={edge(nope.cell)}>{nope.text}</b></u>}
      {sel != null && canPlace && <u className="hu-sel" style={{ ...at(sel), background: COLORS[sel] }}><Char look={av(me).look} color={av(me).c} full size={40} mood="still" /></u>}
    </div></div></div>;
}
const Swatch = ({ c, big, children, ...p }) => <span className={'hu-sw' + (big ? ' big' : '')} style={{ background: c == null ? 'transparent' : COLORS[c], color: c == null ? undefined : inkOn(c) }} {...p}>{children}</span>;

// ---------- หน้าจอ ----------
export function HuGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow }) {
  const r = huFix({ ...room.round }); const res = room.status === 'result' && room.result; const view = { ...room, round: r };
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'hu') return; huFix(c.round); return f(c); }).then(x => x.committed).catch(() => null);
  const due = !res && huDue(view, srvNow); const left = Math.max(0, Math.ceil((r.until - srvNow) / 1000));
  useEffect(() => { if (due) tx(c => huTick(c, srvNow)); }, [due, r.at, r.phase, due ? Math.floor(srvNow / 3000) : 0]);

  const giver = r.giver === myId, slot = slotOf(r), inGame = r.order.includes(myId), who = id => (id === myId ? 'คุณ' : nameOf(id)); const gName = who(r.giver);
  const can = !res && !!slot && !['phase', 'done', 'turn', 'busy'].includes(whyNot(r, myId, 0)); const duel = !res && duelOf(r, myId), evict = !res && r.evict[myId];
  const [sel, setSel] = useState(null), [cur, setCur] = useState(null), [word, setWord] = useState(''), [warn, setWarn] = useState(null), [busy, setBusy] = useState(false), [nope, setNope] = useState(null), [dare, setDare] = useState(null); const nopeT = useRef(0);
  const scroller = useRef(null), warnT = useRef(0);
  const phaseKey = `${r.number}-${r.no}-${r.phase}`;
  useEffect(() => { setSel(null); setDare(null); setWord(''); }, [phaseKey]);
  const oops = t => { setWarn({ t, k: Date.now() }); clearTimeout(warnT.current); warnT.current = setTimeout(() => setWarn(null), 3200); };
  useEffect(() => () => { clearTimeout(warnT.current); clearTimeout(nopeT.current); }, []);
  const T = useMemo(() => taken(r), [JSON.stringify(r.t1), JSON.stringify(r.t2)]), on = c => standing(r, c);
  // กดช่องที่มีคนแล้ว: ช่องสั่น เจ้าของส่ายหัว ป้ายเล็ก ๆ หายเองใน 1 วิ เห็นคนเดียว ไม่บังการกดช่องอื่น
  const NOPE = { used: 'เสียใจด้วย ใช้สิทธิ์ท้าไปแล้ว', locked: 'เสียใจด้วย ช่องนี้ล็อกแล้ว', fight: 'เขากำลังดวลกันอยู่', self: 'คุณยืนช่องนี้อยู่แล้ว' };
  const no = (c, why) => { setSel(null); setDare(null); if (nope?.cell === c) return; sfx(sound, 'sorry'); setNope({ cell: c, k: Date.now(), text: NOPE[why] || 'เสียใจด้วย มีคนจองแล้ว' }); clearTimeout(nopeT.current); nopeT.current = setTimeout(() => setNope(null), 1150); };
  // ช่องที่เล็งไว้โดนคนอื่นชิงไปก่อนกดยืนยัน → บอกทันที
  useEffect(() => { if (can && !busy && sel != null && T.has(sel)) no(sel); }, [T, can, busy]);
  useEffect(() => { if (dare && (!can || whyDare(r, myId, dare.c, srvNow))) setDare(null); }, [T, can, r.dn, srvNow]);
  const place = c => { if (busy || c == null) return; if (T.has(c)) return no(c); let why = null; setBusy(true);
    tx(x => { why = whyNot(x.round, myId, c); return huPlace(x, myId, c, srvNow); }).then(ok => { setBusy(false); if (ok) { setSel(null); setWarn(null); } else if (why === 'taken') no(c); else if (ok === null) oops('ส่งไม่สำเร็จ ลองกดอีกครั้ง'); }); };
  // ท้าดวล: กดครั้งแรก = เล็ง กดซ้ำ (หรือ Enter / ปุ่มข้างกระดาน) = ยืนยัน กันมือลั่น
  const challenge = c => { if (busy) return; const w = whyDare(r, myId, c, srvNow); if (w) return no(c, w); if (dare?.c !== c) { setSel(null); setDare({ c, k: Date.now() }); return sfx(sound, 'select'); } if (Date.now() - dare.k < 400) return;
    let why = null; setBusy(true); setDare(null); tx(x => { why = whyDare(x.round, myId, c, srvNow); return huDare(x, myId, c, srvNow); }).then(ok => { setBusy(false); if (ok === null) oops('ส่งไม่สำเร็จ ลองกดอีกครั้ง'); else if (!ok) no(c, why); }); };
  useEffect(() => { if (r.dn && Object.keys(r.duels).length) sfx(sound, 'duel'); }, [r.dn]);
  useEffect(() => { if (evict) sfx(sound, 'yourTurn'); }, [!!evict]);
  useEffect(() => { if (r.last && r.phase !== 'pick') sfx(sound, 'place'); }, [r.last?.n]);
  const myGo = can || (giver && ['pick', 'clue1', 'clue2'].includes(r.phase)); useEffect(() => { if (myGo && !res) sfx(sound, 'yourTurn'); }, [myGo, phaseKey]);

  // เฉลยทีละขั้น: ตั้งนาฬิกาเองให้ตรงจังหวะ (srvNow เดินเป็นวินาที หยาบไป)
  const rev = r.phase === 'reveal', [stage, setStage] = useState(0);
  useEffect(() => { if (!rev) { setStage(0); return; } const past = srvNow - r.at; setStage(STAGES.filter(t => past >= t).length); sfx(sound, past < 1000 ? 'tension' : 'click');
    const tm = STAGES.map((t, i) => t > past && setTimeout(() => { setStage(i + 1); sfx(sound, ['reveal', 'ring', 'ring2', 'tally'][i]); }, t - past)); return () => tm.forEach(t => t && clearTimeout(t)); }, [rev, r.at]);
  useEffect(() => { const e = scroller.current; if (!stage || !e || e.scrollWidth <= e.clientWidth) return; e.scrollTo({ left: (colOf(r.target) + .5) / COLS * e.scrollWidth - e.clientWidth / 2, behavior: 'smooth' }); }, [stage > 0]);
  useEffect(() => { if (res) sfx(sound, arr(res.win).includes(myId) ? 'win' : 'right'); }, [!!res]);

  if (res) {
    const win = arr(res.win), rank = [...r.order].sort((a, b) => (r.pts[b] || 0) - (r.pts[a] || 0));
    return <div className="hu-game">
      <Outcome art="win" tone="good" title={!win.length ? 'จบเกมแบบไม่มีใครได้แต้ม' : win.length > 1 ? `🎨 ชนะร่วมกัน ${win.length} คน!` : `🎨 ${who(win[0])}ตาถึงที่สุด!`}>{win.length ? `${win.map(who).join(' + ')} จบที่ ${res.top} แต้ม (เป้า ${r.goal})` : 'ลองกันใหม่อีกตา'}</Outcome>
      <ol className="hu-rank">{rank.map((id, i) => <li key={id} className={win.includes(id) ? 'win' : ''} style={{ '--w': (r.pts[id] || 0) / Math.max(1, res.top) * 100 + '%', '--pc': av(id).f }}><Avatar id={id} av={av} size={34} mood={win.includes(id) ? 'happy' : undefined} /><span>{win.includes(id) ? '👑 ' : `${i + 1}. `}{who(id)}</span><i /><b>{r.pts[id] || 0}</b></li>)}</ol>
      <SecH icon="🖌️">สีที่ใบ้กันทุกตา</SecH>
      <div className="hu-hist">{r.hist.map((h, i) => <div key={i}><Swatch c={h.cell}>{coord(h.cell)}</Swatch><span><b>{h.c1 ? `“${h.c1}”` : '🎙️ พูดในห้องเสียง'}{h.c2 && ` • “${h.c2}”`}</b><small>{who(h.by)}ใบ้ • ได้ +{h.gain?.[h.by] || 0}</small></span></div>)}</div>
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH><Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มเกมใหม่…</div>}
    </div>;
  }

  const total = Math.max(1, (r.until - r.at) / 1000), clueing = r.phase === 'clue1' || r.phase === 'clue2', second = ['clue2', 'place2', 'reveal'].includes(r.phase); const badWord = clueBad(word), allUp = rev && stage >= 4;
  const sendClue = t => { if (clueBad(t)) return; sfx(sound, 'confirm'); tx(c => (c.round.phase === r.phase && c.round.no === r.no ? huClue(c, myId, t, srvNow) : undefined)); };
  const late = giver && slot && !r[slot === 't1' ? 'clue1' : 'clue2'];
  const fights = Object.values(r.duels); const evLeft = evict && Math.max(0, Math.ceil((evict.until - srvNow) / 1000));
  const wait = slot ? [...Object.keys(r.evict), ...(r.mode === 'turn' ? r.q.slice(0, 1) : guessers(r).filter(id => r[slot][id] == null && here(room, id)))] : [];
  const title = r.phase === 'pick' ? (giver ? 'เลือกสีที่จะใบ้' : `${gName}กำลังเลือกสี…`) : clueing ? (giver ? (second ? 'ใบ้เพิ่มอีกหนึ่งคำ' : 'บอกเพื่อนว่าเป็นสีแบบไหน') : `ฟัง${gName}ใบ้${second ? 'เพิ่มอีกคำ' : ''}…`)
    : evict ? '😵 โดนแย่งช่อง! เลือกช่องว่างใหม่' : duel ? '⚔️ กำลังดวลชิงช่อง' : slot ? (can ? `ส่งตัวที่ ${slot === 't1' ? 1 : 2} ไปยืนบนสีที่ใช่` : giver ? 'เพื่อนกำลังเลือกช่อง อย่าหลุดปากนะ' : !inGame ? 'กำลังดูอยู่' : r[slot][myId] != null ? 'วางแล้ว รอเพื่อน…' : r.mode === 'turn' && r.q.length ? `ตาของ ${nameOf(r.q[0])}` : 'รอเพื่อน…')
      : stage < 1 ? 'สีที่ถูกคือ…' : `เฉลย ช่อง ${coord(r.target)}`;
  const shownPts = id => (r.pts[id] || 0) - (rev && !allUp ? r.gain?.[id] || 0 : 0);   // แต้มรอบนี้ยังไม่ขึ้นจนกว่าเฉลยจบ (รวมลำดับในรายชื่อ)
  const zoom = cur ?? sel ?? (rev && stage ? r.target : giver ? r.target : null);
  const clueBox = (k, t) => { const said = t || (k === 1 ? r.phase !== 'pick' && r.phase !== 'clue1' : ['place2', 'reveal'].includes(r.phase)); return <div className={'hu-clue' + (said ? ' on' : '')} key={k + (said ? 's' : '')}><small>คำใบ้ที่ {k}</small><b>{t ? `“${t}”` : said ? '🎙️ พูดในห้องเสียงแล้ว' : '…'}</b></div>; };
  const note = r.note && srvNow - r.note.at < 7000;
  return <div className="hu-game">
    <div className={'hu-top' + (myGo ? ' me' : '')}>
      <div className="hu-g"><Avatar id={r.giver} av={av} size={54} mood={clueing ? 'talk' : undefined} /><div><small>ตาที่ {r.no} • คนใบ้</small><b>{gName}</b></div></div>
      <div className="hu-mid"><h2>{title}</h2>{!(giver && clueing) && r.phase !== 'pick' && <div className="hu-clues">{clueBox(1, r.clue1)}{clueBox(2, r.clue2)}
        {late && <form className="hu-say sm" onSubmit={e => { e.preventDefault(); if (word.trim() && !badWord) { sfx(sound, 'confirm'); tx(c => huLate(c, myId, word)).then(ok => ok && setWord('')); } }}><input value={word} maxLength={WORD_MAX} onChange={e => setWord(e.target.value)} placeholder="พิมพ์คำที่พูดไปให้ขึ้นจอด้วยก็ได้" aria-label="คำใบ้ที่พูดไปแล้ว" /><button className="secondary" disabled={!word.trim() || badWord}>ขึ้นจอ</button></form>}</div>}
        {giver && clueing && <form className="hu-say" onSubmit={e => { e.preventDefault(); if (word.trim()) sendClue(word); }}><Swatch c={r.target}>{coord(r.target)}</Swatch>
          <input autoFocus value={word} maxLength={WORD_MAX} onChange={e => setWord(e.target.value)} placeholder={second ? 'อีกหนึ่งคำ เช่น อ่อนกว่านั้น' : 'เช่น สีเหลืองบับเบิ้ลบี'} aria-label="คำใบ้" />
          <button className="primary" disabled={!word.trim() || badWord}>ขึ้นจอ</button><button type="button" className="secondary" onClick={() => sendClue('')}>🎙️ พูดแล้ว</button></form>}
        {giver && clueing && (badWord ? <div className="hu-err">⚠️ ห้ามบอกพิกัดช่อง ใช้คำอื่นแทน</div> : <small className="hu-hint">{second ? `คำแรก: ${r.clue1 ? `“${r.clue1}”` : 'พูดในห้องเสียง'} • ` : ''}พูดในห้องเสียงแล้วกด “พูดแล้ว” หรือพิมพ์ให้ขึ้นจอก็ได้</small>)}
      </div>
      {!rev && (evict ? <TimerRing secs={evLeft} total={EVICT_MS / 1000} size={64} /> : <TimerRing secs={left} total={total} size={64} />)}
    </div>
    <div className="hu-bar">{warn ? <div className="hu-warn" key={warn.k} role="alert">{warn.t}</div> : note ? <div className="hu-warn soft">{r.note.text}</div> : null}</div>
    <ActionSheet open={giver && r.phase === 'pick'} k={phaseKey} icon="🎨" title="เลือก 1 สีที่จะใบ้" sub="เห็นคนเดียว ห้ามบอกพิกัดช่อง" secs={left} total={total}>
      <div className="hu-card">{r.card.map(c => <button key={c} type="button" style={{ background: COLORS[c], color: inkOn(c) }} onClick={() => { sfx(sound, 'confirm'); tx(x => huPick(x, myId, c, srvNow)); }} aria-label={`สีช่อง ${coord(c)}`}><b>{coord(c)}</b></button>)}</div>
    </ActionSheet>
    <ActionSheet open={!!duel} k={'d' + duel?.n} icon="⚔️" title={duel ? `ท้าชิงช่อง ${coord(duel.cell)}` : ''} sub={duel ? GAME_NAME[duel.game] : ''}>
      {duel && <DuelBox key={duel.n} d={duel} me={myId} av={av} who={who} srvNow={srvNow} play={n => sfx(sound, n)} send={(v, fin) => tx(c => huDuelMove(c, myId, duel.n, v, fin, srvNow))} />}
    </ActionSheet>
    <div className="hu-main">
      <HuBoard r={r} me={myId} av={av} nameOf={nameOf} canPlace={can && !busy} sel={sel} setSel={c => { if (c != null) sfx(sound, 'select'); setDare(null); setSel(c); }} onTaken={challenge} nope={nope} dare={dare?.c} cur={cur} setCur={setCur} onPlace={place} stage={rev ? stage : 0} myTarget={giver ? r.target : null} scroller={scroller} />
      <aside className="hu-side">
        <div className={'hu-zoom' + (zoom == null ? ' none' : '')} style={zoom == null ? undefined : { background: COLORS[zoom], color: inkOn(zoom) }}>{zoom == null ? <small>ชี้ช่องไหน สีจะขยายตรงนี้</small> : <><b>{coord(zoom)}</b>{on(zoom) && <small>{who(on(zoom))}ยืนอยู่</small>}</>}</div>
        {can && dare && <button type="button" className="primary hu-go put" disabled={busy} onClick={() => challenge(dare.c)}>⚔️ ท้าดวล {nameOf(on(dare.c))}</button>}
        {can && !dare && <button type="button" className={'primary hu-go' + (sel != null ? ' put' : '')} disabled={sel == null || busy} onClick={() => place(sel)}>{sel == null ? 'เลือกช่องก่อน' : `📍 ยืนช่อง ${coord(sel)}`}</button>}
        {can && <small className="hu-hint">คลิกช่องเดิมซ้ำ หรือกด Enter = วางเลย{r.duelOn && !evict && (r.dared[myId] ? ' • ใช้สิทธิ์ท้าแล้ว' : ' • คลิกช่องที่มีคน = ท้าชิง (ตาละครั้ง)')}</small>}
        {fights.map(d => <div key={d.n} className={'hu-fight' + (d.st === 'show' ? ' end' : '')}>{d.st === 'show' ? <>🏆 <b>{who(d.win)}</b> ได้ช่อง {coord(d.cell)}</> : <>⚔️ <b>{who(d.by)}</b> ท้าชิง {coord(d.cell)} ของ <b>{who(d.own)}</b></>}</div>)}
        <ul className="hu-list">{[...r.order].sort((a, b) => shownPts(b) - shownPts(a) || r.order.indexOf(a) - r.order.indexOf(b)).map(id => { const g = r.gain?.[id] || 0, p = shownPts(id), off = !here(room, id);
          return <li key={id} className={(id === myId ? 'me ' : '') + (wait.includes(id) ? 'wait ' : '') + (off ? 'off' : '')} style={{ '--w': Math.min(100, p / r.goal * 100) + '%', '--pc': av(id).f }}><Avatar id={id} av={av} size={28} /><span>{who(id)}</span>
            {id === r.giver ? <em>🎨 ใบ้</em> : off ? <em>📴</em> : !rev && <em className="dots"><i className={r.t1[id] != null ? 'on' : ''} /><i className={r.t2[id] != null ? 'on' : ''} /></em>}{allUp && <strong className={g ? 'up' : ''}>+{g}</strong>}<b>{p}</b></li>; })}</ul>
        <small className="hu-hint goal">🏁 ถึง {r.goal} แต้มก่อนชนะ • {r.mode === 'turn' ? 'วางทีละคน' : 'ใครไวใครได้'}{r.duelOn && ' • ⚔️ ท้าชิงได้'}</small>
        {allUp && (isHost ? <button className="primary hu-go" onClick={() => tx(c => (c.round.phase === 'reveal' && c.round.no === r.no ? huForce(c, srvNow) : undefined))}>{Object.values(r.pts).some(p => p >= r.goal) ? '🏁 ดูผู้ชนะ' : '🎨 ตาต่อไป'}</button> : <small className="hu-hint">ไปต่อเองใน {left} วิ</small>)}
      </aside>
    </div>
    {isHost && !rev && <HostBar><button className="secondary" onClick={() => tx(c => (c.round.phase === r.phase && c.round.no === r.no && c.round.at === r.at ? huForce(c, srvNow) : undefined))}>⏩ {r.phase === 'pick' ? 'สุ่มสีให้คนใบ้' : clueing ? 'ข้ามคำใบ้' : !settled(r) ? 'ข้ามการดวล' : r.mode === 'turn' ? `ข้ามตา ${nameOf(r.q[0])}` : 'ปิดรับวางเลย'}</button></HostBar>}
  </div>;
}

// ---------- ห้องรอ ----------
export function HuLobby({ db, roomCode, room, isHost }) {
  const set = room.settings?.hu || {};
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/hu`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  return <div className="uc-lobby">
    <label>🏁 เล่นถึงกี่แต้ม {isHost ? '' : '(หัวหน้าห้องตั้ง)'}</label>
    <select value={set.goal ?? HU_GOAL} disabled={!isHost} onChange={e => save({ goal: +e.target.value })}>{HU_GOALS.map((g, i) => <option key={g} value={g}>{g} แต้ม ({['สั้น', 'กำลังดี', 'ยาว', 'มาราธอน'][i]})</option>)}</select>
    <label>🥚 วิธีวางตัวละคร</label>
    <select value={set.mode || 'fast'} disabled={!isHost} onChange={e => save({ mode: e.target.value })}><option value="fast">ใครไวใครได้ (ทุกคนวางพร้อมกัน)</option><option value="turn">วางทีละคน (เวียนคนเริ่ม เน็ตช้าไม่เสียเปรียบ)</option></select>
    <label>⏱️ ความเร็ว</label>
    <select value={set.speed || 'normal'} disabled={!isHost} onChange={e => save({ speed: e.target.value })}>{[['fast', 'ไว'], ['normal', 'ปกติ'], ['slow', 'ชิล ๆ']].map(([k, t]) => { const i = SPEED[k]; return <option key={k} value={k}>{t} (ใบ้ {SECS.clue1[i]} วิ • วาง {set.mode === 'turn' ? `${SECS.turn[i]} วิต่อคน` : `${SECS.place[i]} วิ`})</option>; })}</select>
    <label className="cat-toggle"><input type="checkbox" className="tick" checked={!!set.duel} disabled={!isHost} onChange={e => save({ duel: e.target.checked })} /> ⚔️ ท้าชิงช่อง — กดช่องที่มีคนยืนเพื่อท้าดวลมินิเกม 5 วิ ชนะได้ช่อง แพ้ต้องหาช่องใหม่ (คนละ 1 ครั้งต่อตา)</label>
  </div>;
}
