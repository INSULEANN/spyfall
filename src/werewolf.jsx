// เกม "แวร์วูฟ" — กลางคืนหมาป่าแอบกัดชาวบ้าน กลางวันทุกคนโหวตประหารคนที่สงสัย (ระบบเป็นผู้ดำเนินเกมให้)
import React, { useEffect, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import { Art } from './play-art.jsx';
import { Phase, Steps, PlayerGrid, WhoDone, RoleCard, useRoleCard, Outcome, RevealGrid, Leaderboard, HostBar, SecH, Avatar, Voters, ActionSheet } from './ui.jsx';
import { play as sfx } from './sfx.js';
import { WolfStage } from './stages.jsx';
import { WolfFx } from './wolffx.jsx';
import { Replay } from './replay.jsx';
import { shuffle, pickBad } from './rand.js';
import { WOLF_MIN } from './limits.js';
export { WOLF_MIN };

// เวลาจำกัดต่อช่วง (วินาที, 0 = ไม่จำกัด) — หัวหน้าห้องเลือกในห้องรอ
export const WOLF_NIGHT_SECS = [30, 45, 60, 90, 120, 0];
export const WOLF_DAY_SECS = [60, 120, 180, 300, 420, 0];
export const secTxt = s => !s ? 'ไม่จำกัด' : s < 60 ? `${s} วิ` : s % 60 ? `${Math.floor(s / 60)} นาที ${s % 60} วิ` : `${s / 60} นาที`;
// นาฬิกาเซิร์ฟเวอร์ (หน้าเกมตั้ง skew ให้) — ใช้ตั้งเวลาหมดของแต่ละช่วงให้ทุกเครื่องตรงกัน
let SKEW = 0; export const setWolfSkew = k => { SKEW = k || 0; }; const wNow = () => Date.now() + SKEW;
const phaseUntil = (rd, ph) => { const sec = ph === 'night' ? rd.nightSec : rd.daySec; return sec > 0 ? wNow() + sec * 1000 : null; };
export const WOLF_SCORE = { village: 1, wolf: 2, fool: 3, love: 1 }; // แต้มต่อคนของฝ่ายที่ชนะ • love = โบนัสคู่รักที่รอดทั้งคู่
export const wolfCount = n => (n <= 6 ? 1 : n <= 9 ? 2 : 3);
// จำนวนบทบาทในวง (บทเสริมใช้ที่นั่งของชาวบ้านธรรมดา ถ้าไม่พอก็ไม่มี)
// บทเสริมที่ติ๊กไว้ ถ้าที่นั่งชาวบ้านไม่พอใส่ครบ → สุ่มว่าจะมีบทไหน (pick=true ตอนแจกจริง • ห้องรอเรียกแบบไม่สุ่มเพื่อแสดงว่า "สุ่ม x จาก y")
export const WOLF_EXTRA = ['hunter', 'shush', 'cupid', 'fool', 'medium', 'barista', 'lycan', 'halfwolf'];
// ล็อกที่นั่ง: ชาวบ้านธรรมดา = ครึ่งหนึ่งของที่นั่งชาวบ้านที่เหลือ (ปัดลง อย่างน้อย 1) • หมาป่าพิเศษ ≤ ครึ่งฝูง (ปัดลง) → มีของธรรมดาทุกเกม
// บทที่ติ๊กไว้เกินโควตา → สุ่ม (pick=true ตอนแจกจริง • ห้องรอเรียกแบบไม่สุ่มเพื่อแสดงสรุป)
export const WOLF_SPECIAL = ['swolf', 'dwolf'];
export function wolfPlan(n, o = {}, pick = false) {
  const k = wolfCount(n); const slots = Math.max(0, n - k - 2);
  const plain = Math.min(slots, Math.max(1, Math.floor(slots / 2))); const cap = slots - plain;
  const opt = WOLF_EXTRA.filter(r => !!o[r] && (r !== 'hunter' || n >= 6));
  const random = opt.length > cap;
  const chosen = random ? (pick ? shuffle(opt).slice(0, cap) : []) : opt;
  const wopt = WOLF_SPECIAL.filter(r => !!o[r]); const wcap = Math.floor(k / 2);
  const wrandom = wopt.length > wcap;
  const wchosen = wrandom ? (pick ? shuffle(wopt).slice(0, wcap) : []) : wopt;
  const P = { k, opt, slots, cap, random, villagers: slots - (random ? cap : opt.length), wopt, wcap, wrandom, wcount: wrandom ? wcap : wopt.length };
  WOLF_EXTRA.forEach(r => P[r] = chosen.includes(r));
  WOLF_SPECIAL.forEach(r => P[r] = wchosen.includes(r));
  return P;
}
export const W_ROLES = {
  wolf: { icon: '🐺', name: 'มนุษย์หมาป่า', side: 'wolf', desc: 'กลางคืนตกลงกับเพื่อนหมาป่าเลือกกัดชาวบ้าน 1 คน กลางวันทำตัวเนียนเป็นชาวบ้าน' },
  seer: { icon: '🔮', name: 'หมอดู', side: 'village', desc: 'กลางคืนเลือกดู 1 คนว่าเป็นหมาป่าหรือไม่' },
  doctor: { icon: '💉', name: 'แพทย์', side: 'village', desc: 'กลางคืนเลือกปกป้อง 1 คน (ปกป้องตัวเองได้ แต่ห้ามคนเดิม 2 คืนติด)' },
  hunter: { icon: '🏹', name: 'นายพราน', side: 'village', desc: 'ถ้าคุณตาย ไม่ว่ากลางวันหรือกลางคืน ยิงพาใครไปด้วยได้ 1 คน' },
  cupid: { icon: '💘', name: 'กามเทพ', side: 'village', desc: 'คืนแรกยิงศรรักจับคู่ 2 คน (รวมตัวเองได้) — ถ้าคู่รักคนหนึ่งตาย อีกคนตรอมใจตายตาม' },
  fool: { icon: '🤪', name: 'คนบ้า', side: 'fool', desc: 'คุณอยู่ฝ่ายตัวเอง! ชนะทันทีถ้าถูกชาวบ้านโหวตประหารตอนกลางวัน — ทำตัวให้น่าสงสัยเข้าไว้ (ถูกหมาป่ากัดตาย = แพ้)' },
  lycan: { icon: '🌕', name: 'ไลแคน', side: 'village', desc: 'ชาวบ้านที่มีเลือดหมาป่าจาง ๆ — อยู่ฝ่ายชาวบ้าน ไม่มีพลังพิเศษ แต่ถ้าหมอดูส่อง จะขึ้นว่า "เป็นหมาป่า"! ต้องพูดให้คนเชื่อว่าคุณบริสุทธิ์' },
  dwolf: { icon: '🎭', name: 'หมาป่านักปลอมตัว', side: 'wolf', desc: 'หมาป่าที่ปลอมตัวเก่ง — ล่ากับเพื่อนหมาป่าตามปกติ แต่ถ้าหมอดูส่อง จะขึ้นว่า "ไม่ใช่หมาป่า" ใช้ตรงนี้หลอกหมู่บ้านให้เชื่อใจ' },
  halfwolf: { icon: '🌗', name: 'ลูกครึ่งหมาป่า', side: 'village', desc: 'ตอนนี้อยู่ฝ่ายชาวบ้าน — แต่ถ้าหมาป่ากัดคุณ คุณจะไม่ตาย แต่กลายร่างเป็นหมาป่าแล้วย้ายไปอยู่ฝ่ายหมาป่าทันที (แพทย์เฝ้าไว้ = กันได้)' },
  twolf: { icon: '🐺', name: 'ลูกครึ่ง (กลายร่างแล้ว)', side: 'wolf', desc: 'คุณถูกหมาป่ากัดจนกลายร่างแล้ว! ตอนนี้อยู่ฝ่ายหมาป่า — กลางคืนเลือกเหยื่อกับเพื่อนหมาป่า กลางวันทำตัวเนียนเป็นชาวบ้านเหมือนเดิม' },
  swolf: { icon: '👃', name: 'หมาป่านักดมกลิ่น', side: 'wolf', desc: 'หมาป่าที่จมูกไว — กลางคืนก่อนเลือกเหยื่อ ดมกลิ่นได้ 1 คนว่าเป็น "คนมีความสามารถพิเศษ" หรือ "ชาวบ้านธรรมดา" เพื่อนหมาป่าเห็นผลด้วย แล้วค่อยตกลงกันว่าจะกัดใคร' },
  shush: { icon: '🤫', name: 'คนจุ๊', side: 'village', desc: 'กลางคืนเลือก 1 คนให้เป็นใบ้ตลอดกลางวันพรุ่งนี้ (ไมค์ปิด พูดไม่ได้ แต่ยังโหวตได้) • ห้ามคนเดิม 2 คืนติด • ไม่มีใครรู้ว่าคุณคือคนจุ๊' },
  medium: { icon: '🕯️', name: 'ผู้เชื่อมจิต', side: 'village', desc: 'กลางคืนคุยกับวิญญาณคนที่ตายแล้วได้ ทั้งในห้องเสียงและพิมพ์แชท — วิญญาณเห็นบทบาททุกคน จะบอกตรง ๆ หรือใบ้ก็แล้วแต่เขา • ไม่มีใครรู้ว่าคุณคือผู้เชื่อมจิต' },
  barista: { icon: '☕', name: 'บาริสต้า', side: 'village', desc: 'กลางวันดื่มกาแฟได้ 1 ครั้งต่อเกม → คืนนั้นตาค้าง เห็นว่าหมาป่าเล็งใคร หมอดูส่องใคร แพทย์เฝ้าใคร และได้ยินหมาป่าคุยกัน • แต่เช้ามาหมาป่าและคนที่มีบทกลางคืนจะรู้ว่าคุณคือบาริสต้า และวันนั้นคุณพูดไม่ได้ (ง่วงหลับคาโต๊ะ)' },
  villager: { icon: '👨‍🌾', name: 'ชาวบ้าน', side: 'village', desc: 'ไม่มีพลังพิเศษ ใช้สมองจับหมาป่าให้ได้ตอนกลางวัน' },
};
export const wSide = r => W_ROLES[r]?.side || 'village';
export const isWolfR = r => wSide(r) === 'wolf';   // หมาป่าทุกแบบ (รวมนักปลอมตัว)
export const seerSaysWolf = r => r === 'wolf' || r === 'lycan' || r === 'twolf' || r === 'swolf';
export const isPlain = r => r === 'villager';   // นักดมกลิ่น: ชาวบ้านธรรมดา vs มีบทพิเศษ (บทอื่นทั้งหมด)   // หมอดูเห็น: ไลแคน = หมาป่า • นักปลอมตัว = ไม่ใช่

export function makeWolfRound(ids, opts = {}, number = 1) {
  const P = wolfPlan(ids.length, opts, true); const k = P.k; const wolves = pickBad(ids, k, opts.hist); const roles = {}; let i = k;
  const deck = [...wolves, ...shuffle(ids.filter(id => !wolves.includes(id)))];
  wolves.forEach(id => roles[id] = 'wolf'); if (P.dwolf && wolves.length) roles[wolves[Math.floor(Math.random() * wolves.length)]] = 'dwolf';
  if (P.swolf) { const pw = wolves.filter(id => roles[id] === 'wolf'); if (pw.length) roles[pw[Math.floor(Math.random() * pw.length)]] = 'swolf'; }
  roles[deck[i++]] = 'seer'; roles[deck[i++]] = 'doctor';
  if (P.hunter) roles[deck[i++]] = 'hunter';
  if (P.cupid) roles[deck[i++]] = 'cupid';
  if (P.fool) roles[deck[i++]] = 'fool';
  if (P.shush) roles[deck[i++]] = 'shush';
  if (P.medium) roles[deck[i++]] = 'medium';
  if (P.barista) roles[deck[i++]] = 'barista';
  if (P.lycan) roles[deck[i++]] = 'lycan';
  if (P.halfwolf) roles[deck[i++]] = 'halfwolf';
  deck.slice(i).forEach(id => roles[id] = 'villager');
  const alive = {}; ids.forEach(id => alive[id] = true);
  const nightSec = +opts.nightSec || 0, daySec = +opts.daySec || 0;
  return { number, kind: 'wolf', roles, alive, reveal: opts.reveal !== false, showRoles: opts.showRoles !== false, phase: 'night', day: 1, order: shuffle(ids), startedAt: Date.now(), nightSec, daySec, until: nightSec ? wNow() + nightSec * 1000 : null };
}

// ---------- ตรรกะเกม (ทำงานบนข้อมูลห้องทั้งก้อนภายใน transaction) ----------
const here = (cur, id) => !!cur.players?.[id];
const living = cur => Object.keys(cur.round.alive || {}).filter(id => cur.round.alive[id] && here(cur, id));
const isAlive = (cur, id) => !!cur.round.alive?.[id] && here(cur, id);
const hasRole = (cur, role) => living(cur).filter(id => role === 'wolf' ? isWolfR(cur.round.roles[id]) : cur.round.roles[id] === role);   // 'wolf' = หมาป่าทุกแบบ
function log(rd, e) { rd.log = [...(rd.log || []), e]; }
function winner(cur) {
  const al = living(cur); const w = al.filter(id => wSide(cur.round.roles[id]) === 'wolf').length;
  if (w === 0) return 'village'; if (w >= al.length - w) return 'wolf'; return null;
}
function endGame(cur, win) {
  const rd = cur.round; const points = {}, sc = { ...(cur.scores || {}) };
  const L = rd.lovers || []; const loveBonus = L.length === 2 && L.every(id => isAlive(cur, id));
  Object.keys(cur.players || {}).forEach(id => { points[id] = (wSide(rd.roles?.[id]) === win ? WOLF_SCORE[win] : 0) + (loveBonus && L.includes(id) ? WOLF_SCORE.love : 0); sc[id] = (sc[id] || 0) + points[id]; });
  cur.status = 'result'; rd.phase = 'done'; cur.scores = sc; cur.result = { type: 'wolf', winner: win, points, loveBonus };
  return cur;
}
// คู่รัก: คนหนึ่งตาย อีกคนตรอมใจตายตาม → คืนรายชื่อคนตายทั้งหมด
function heartbreak(cur, dead) {
  const rd = cur.round; const L = rd.lovers; const all = [...dead]; if (!L || L.length !== 2) return all;
  dead.forEach(id => { const i = L.indexOf(id); if (i < 0) return; const p = L[1 - i]; if (rd.alive[p] && !all.includes(p)) { rd.alive[p] = false; all.push(p); log(rd, { t: 'love', day: rd.day, by: id, dead: [p] }); } });
  return all;
}
// หลังมีคนตาย: นายพรานได้ยิงก่อน แล้วค่อยเช็กผู้ชนะ แล้วไป phase ถัดไป
function afterDeaths(cur, dead, next) {
  const rd = cur.round; const hunter = dead.find(id => rd.roles[id] === 'hunter' && here(cur, id));
  if (hunter) { rd.phase = 'hunter'; rd.hunter = hunter; rd.hunterNext = next; return cur; }
  const w = winner(cur); if (w) return endGame(cur, w);
  return goTo(cur, next);
}
function goTo(cur, next) {
  const rd = cur.round; rd.hunter = null; rd.hunterNext = null;
  if (next === 'night') { rd.phase = 'night'; rd.day = (rd.day || 1) + 1; rd.night = null; rd.mute = null; rd.coffeeMute = null; }
  else { rd.phase = 'day'; rd.votes = null; }
  rd.until = phaseUntil(rd, rd.phase); rd.pending = null; rd.final = null;
  return cur;
}
// หมดเวลาคุยกลางวัน → ยังไม่สรุปทันที เปิดช่วง "โหวตตัดสิน" FINAL_MS ให้ทุกคน (ป๊อปอัปกลางจอเตือน) แล้วค่อยสรุป
export const FINAL_MS = 25000;
export function startFinal(cur, now = wNow()) {
  const rd = cur.round; if (rd.phase !== 'day' || rd.final) return;
  rd.final = true; rd.until = now + FINAL_MS; return cur;
}
// หมดเวลาของช่วง → สรุปเลยโดยไม่รอ (คนที่ยังไม่เลือก/ไม่โหวตถูกข้าม) • ถ้ากำลังนับถอยหลังอยู่แล้ว ปล่อยให้นับจบเอง
export function wolfTimeUp(cur, now = wNow()) {
  const rd = cur.round; if (!rd?.until || now < rd.until - 400 || rd.pending) return;
  if (rd.phase === 'night') return resolveNight(cur, true);
  if (rd.phase === 'day') return rd.final ? resolveDay(cur, true) : startFinal(cur, now);
}

export function nightAct(cur, me, kind, target, now = Date.now()) {
  const rd = cur.round; if (rd.phase !== 'night' || !isAlive(cur, me) || !isAlive(cur, target)) return;
  const role = rd.roles[me]; const n = { ...(rd.night || {}) };
  if (kind === 'wolf') { if (!isWolfR(role) || isWolfR(rd.roles[target])) return; n.wolf = { ...(n.wolf || {}), [me]: target }; }
  else if (kind === 'seer') { if (role !== 'seer' || target === me || n.seer) return; n.seer = target; }
  else if (kind === 'doc') { if (role !== 'doctor' || target === rd.lastDoc || n.doc) return; n.doc = target; }
  else if (kind === 'sniff') { if (role !== 'swolf' || target === me || isWolfR(rd.roles[target]) || n.sniff) return; n.sniff = target; }
  else if (kind === 'shush') { if (role !== 'shush' || target === me || target === rd.lastShush || n.shush) return; n.shush = target; }
  else return;
  rd.night = n; return queueEnd(cur, 'night', nightReady(cur), false, now);
}
// กามเทพ: คืนแรก เลือกคู่รัก 2 คน (เลือกตัวเองได้) เลือกแล้วเปลี่ยนไม่ได้
export function cupidPick(cur, me, a, b, now = Date.now()) {
  const rd = cur.round; if (rd.phase !== 'night' || rd.day !== 1 || rd.lovers || rd.roles[me] !== 'cupid' || !isAlive(cur, me)) return;
  if (!a || !b || a === b || !isAlive(cur, a) || !isAlive(cur, b)) return;
  rd.lovers = [a, b]; log(rd, { t: 'cupid', day: 1, by: me, a, b });
  return queueEnd(cur, 'night', nightReady(cur), false, now);
}
// force = host สรุปคืนนี้โดยไม่รอ (หมาป่าเสียงไม่ตรงกัน → เอาเป้าที่ได้มากที่สุด เสมอ = ไม่มีใครถูกกัด)
// ทุกบทบาทกลางคืนทำครบแล้วหรือยัง (หมาป่าเลือกเหยื่อตรงกัน + หมอดู/แพทย์/กามเทพเลือกแล้ว)
function nightReady(cur) {
  const rd = cur.round; const n = rd.night || {}; const wv = n.wolf || {};
  const tgt = hasRole(cur, 'wolf').map(id => wv[id]); const agreed = tgt.length > 0 && tgt.every(t => t && t === tgt[0]);
  const seerDone = !hasRole(cur, 'seer').length || !!n.seer; const docDone = !hasRole(cur, 'doctor').length || !!n.doc;
  const cupidDone = rd.day !== 1 || !hasRole(cur, 'cupid').length || !!rd.lovers;
  const shushDone = !hasRole(cur, 'shush').length || !!n.shush;
  const sniffDone = !living(cur).some(id => rd.roles[id] === 'swolf') || !!n.sniff;
  return agreed && seerDone && docDone && cupidDone && shushDone && sniffDone;
}
// ก่อนเปลี่ยนเวลา (คืน→เช้า) หรือสรุปโหวต: นับถอยหลัง END_MS ให้ทุกคนตั้งตัวทัน ระหว่างนับยังเปลี่ยนใจได้
// ถ้าเปลี่ยนจนไม่ครบเงื่อนไข (เช่น หมาป่าเปลี่ยนเหยื่อไม่ตรงกัน) → ยกเลิกการนับ • host กด "ไม่รอ" ก็นับเหมือนกันแต่ไม่ยกเลิก
export const END_MS = 5000;
export function queueEnd(cur, ph, ready, force, now = Date.now()) {
  const rd = cur.round; if (rd.phase !== ph) return;
  if (!ready && !force) { if (rd.pending?.ph === ph && !rd.pending.force) rd.pending = null; return cur; }
  if (rd.pending?.ph !== ph) rd.pending = { ph, at: now + END_MS, force: !!force }; else if (force) rd.pending.force = true;
  return cur;
}
// หมดเวลานับ → สรุปจริง (ทุกเครื่องเรียกได้ ทำแค่ครั้งเดียวเพราะอยู่ใน transaction)
export function finishPending(cur, now = Date.now()) {
  const rd = cur.round; const p = rd?.pending; if (!p || now < p.at - 400) return;
  rd.pending = null; if (p.ph !== rd.phase) return cur;
  return p.ph === 'night' ? resolveNight(cur, p.force) : resolveDay(cur, p.force);
}
export function resolveNight(cur, force) {
  const rd = cur.round; if (rd.phase !== 'night') return; const n = rd.night || {};
  const wolves = hasRole(cur, 'wolf'); const wv = n.wolf || {};
  const tgt = wolves.map(id => wv[id]); const agreed = tgt.length > 0 && tgt.every(t => t && t === tgt[0]) ? tgt[0] : null;
  if (!force && !nightReady(cur)) return cur;
  rd.pending = null;
  let victim = agreed;
  if (!victim) { const c = {}; tgt.filter(Boolean).forEach(t => c[t] = (c[t] || 0) + 1); const max = Math.max(0, ...Object.values(c)); const top = Object.keys(c).filter(t => c[t] === max); victim = max > 0 && top.length === 1 ? top[0] : null; }
  if (victim && !isAlive(cur, victim)) victim = null;
  rd.shot = null;
  if (n.seer) { const s = hasRole(cur, 'seer')[0]; rd.seerLog = [...(rd.seerLog || []), { day: rd.day, by: s, target: n.seer, wolf: seerSaysWolf(rd.roles[n.seer]) }]; }
  rd.lastDoc = n.doc || null;
  rd.lastShush = n.shush || null;
  if (n.sniff) rd.sniffLog = [...(rd.sniffLog || []), { day: rd.day, target: n.sniff, plain: isPlain(rd.roles[n.sniff]) }];
  const saved = !!victim && n.doc === victim;
  // ลูกครึ่งหมาป่าถูกกัด (แพทย์ไม่ได้เฝ้า) → ไม่ตาย แต่กลายร่างย้ายไปฝ่ายหมาป่า • เช้ามาดูเหมือนคืนสงบ
  const turned = victim && !saved && rd.roles[victim] === 'halfwolf' ? victim : null;
  if (turned) { rd.roles[victim] = 'twolf'; rd.turned = { by: turned, day: rd.day }; }
  const dead = victim && !saved && !turned ? [victim] : [];
  dead.forEach(id => rd.alive[id] = false);
  // บันทึกละเอียดไว้เล่นย้อนตอนจบเกม (ระหว่างเกมแสดงแค่คนตาย)
  const bar = rd.coffee?.night === rd.day && (rd.alive[rd.coffee.by] || dead.includes(rd.coffee.by)) && here(cur, rd.coffee.by) ? rd.coffee.by : null;   // บาริสต้าที่ตาค้างคืนนี้ (ยังมีชีวิตตอนหัวค่ำ)
  log(rd, { t: 'night', day: rd.day, turned, sniff: n.sniff || null, sniffPlain: n.sniff ? isPlain(rd.roles[n.sniff]) : null, barista: bar, dead, bite: victim || null, doc: n.doc || null, seer: n.seer || null, seerWolf: n.seer ? !!rd.seerLog?.[rd.seerLog.length - 1]?.wolf : null, saved, shush: n.shush || null });
  const all = heartbreak(cur, dead); const love = all.filter(id => !dead.includes(id));
  rd.dawn = { day: rd.day, dead, saved, love: love.length ? love : null };
  rd.mute = n.shush && rd.alive[n.shush] ? n.shush : null;   // ใบ้ตลอดกลางวันนี้ (ไม่บอกว่าใครเป็นคนจุ๊)
  if (bar) { rd.baristaSeen = { by: bar, day: rd.day }; rd.coffeeMute = rd.alive[bar] ? bar : null; }   // เช้า: หมาป่า+บทกลางคืนรู้ตัวบาริสต้า • บาริสต้าง่วง พูดไม่ได้ทั้งวัน
  return afterDeaths(cur, all, 'day');
}
// ผู้เชื่อมจิต: กลางคืน ผู้เชื่อมจิต (ยังมีชีวิต) กับวิญญาณคนตายพิมพ์คุยกัน • เห็นกันแค่ผู้เชื่อมจิตกับคนตาย
export function seanceSay(cur, me, text) {
  const rd = cur.round; if (rd.phase !== 'night' || !here(cur, me)) return;
  const t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 140); if (!t) return;
  if (!hasRole(cur, 'medium').length) return;
  if (isAlive(cur, me) ? rd.roles[me] !== 'medium' : !(me in (rd.alive || {}))) return;
  rd.seance = [...(rd.seance || []), { by: me, text: t, day: rd.day }].slice(-80); return cur;
}
// บาริสต้า: กลางวันดื่มกาแฟ (ครั้งเดียวต่อเกม) → คืนถัดไปตาค้าง
export function drinkCoffee(cur, me) {
  const rd = cur.round; if (rd.phase !== 'day' || rd.roles[me] !== 'barista' || !isAlive(cur, me) || rd.coffee) return;
  rd.coffee = { by: me, night: (rd.day || 1) + 1 }; return cur;
}
export const BAR_KNOW = ['wolf', 'dwolf', 'twolf', 'swolf', 'seer', 'doctor', 'shush', 'medium', 'cupid'];   // บทที่รู้ตัวบาริสต้าตอนเช้า
export function dayVote(cur, me, target, now = Date.now()) {
  const rd = cur.round; if (rd.phase !== 'day' || !isAlive(cur, me)) return;
  if (target !== 'skip' && (!isAlive(cur, target) || target === me)) return;
  rd.votes = { ...(rd.votes || {}), [me]: target }; return queueEnd(cur, 'day', living(cur).every(id => id in rd.votes), false, now);
}
// เสียงมากที่สุด (ไม่เสมอ) ถูกประหาร; ถ้า "ไม่ประหาร" ชนะ หรือเสมอ = ไม่มีใครตาย
export function resolveDay(cur, force) {
  const rd = cur.round; if (rd.phase !== 'day') return; const al = living(cur); const v = rd.votes || {};
  if (!force && !al.every(id => id in v)) return cur;
  rd.pending = null;
  const c = {}; al.forEach(id => { if (v[id]) c[v[id]] = (c[v[id]] || 0) + 1; });
  const max = Math.max(0, ...Object.values(c)); const top = Object.keys(c).filter(t => c[t] === max);
  const out = max > 0 && top.length === 1 && top[0] !== 'skip' && isAlive(cur, top[0]) ? top[0] : null;
  rd.lastVote = { day: rd.day, votes: v, out, counts: c }; rd.shot = null;
  const dead = out ? [out] : []; dead.forEach(id => rd.alive[id] = false);
  log(rd, { t: 'day', day: rd.day, dead, votes: v, out }); rd.dawn = null;
  const all = heartbreak(cur, dead); const love = all.filter(id => !dead.includes(id)); rd.lastVote.love = love.length ? love : null;
  if (out && rd.roles[out] === 'fool') { log(rd, { t: 'fool', day: rd.day, by: out }); return endGame(cur, 'fool'); } // คนบ้าถูกประหาร = ชนะทันที
  return afterDeaths(cur, all, 'night');
}
export function hunterShoot(cur, me, target) {
  const rd = cur.round; if (rd.phase !== 'hunter' || rd.hunter !== me || (target && !isAlive(cur, target))) return;
  if (target) { rd.alive[target] = false; log(rd, { t: 'shot', day: rd.day, by: me, dead: [target] }); }
  const love = target ? heartbreak(cur, [target]).slice(1) : [];
  rd.shot = { by: me, target: target || null, love: love.length ? love : null };
  const w = winner(cur); if (w) return endGame(cur, w);
  return goTo(cur, rd.hunterNext || 'day');
}

// ---------- หน้าจอ ----------
const W_ART = { wolf: 'wolf', seer: 'crystal', doctor: 'potion', hunter: 'bow', lycan: 'lycan', dwolf: 'dwolf', halfwolf: 'halfwolf', twolf: 'wolf', swolf: 'swolf', medium: 'medium', barista: 'barista', villager: 'villager', cupid: 'cupid', fool: 'fool', shush: 'ninja' };
const SIDE_LABEL = { wolf: '🐺 ฝ่ายหมาป่า', village: '🏡 ฝ่ายชาวบ้าน', fool: '🤪 ฝ่ายตัวเอง' };
const WIN_TXT = { village: 'ชาวบ้านชนะ! หมาป่าหมดหมู่บ้าน 🏡', wolf: 'หมาป่าชนะ! ยึดหมู่บ้านได้แล้ว 🐺', fool: 'คนบ้าชนะ! หลอกให้ทุกคนประหารสำเร็จ 🤪' };
const tk = id => `{${id}}`;
// ฉากเล่นย้อนเหตุการณ์ทั้งเกม (สร้างจากบันทึกหมู่บ้าน)
export function wolfScenes(r, res) {
  const roles = r.roles || {}; const rn = id => W_ROLES[roles[id]] ? `${W_ROLES[roles[id]].icon} ${W_ROLES[roles[id]].name}` : '';
  const ofRole = k => Object.keys(roles).filter(id => k === 'wolf' ? isWolfR(roles[id]) : roles[id] === k);
  const S = [{ kicker: '🎭 เริ่มเกม', title: 'บทบาทที่ระบบแจก', tone: 'night', lines: [
    { ico: '🐺', text: `หมาป่า: ${ofRole('wolf').filter(id => roles[id] !== 'twolf').map(tk).join(' ')}`, cls: 'bad' },
    ...Object.keys(roles).filter(id => roles[id] === 'twolf').map(id => ({ ico: '🌗', text: `ลูกครึ่งหมาป่า: ${tk(id)}` })),
    ...['seer', 'doctor', 'hunter', 'cupid', 'fool', 'shush', 'medium', 'barista', 'lycan', 'dwolf', 'swolf', 'halfwolf'].flatMap(k => ofRole(k).map(id => ({ ico: W_ROLES[k].icon, text: `${W_ROLES[k].name}: ${tk(id)}`, cls: k === 'fool' ? 'warn' : '' }))),
  ] }];
  let sc = null; const open = (kind, kicker, title) => { sc = { kind, kicker, title, tone: kind === 'night' ? 'night' : 'day', lines: [] }; S.push(sc); };
  (r.log || []).forEach(e => {
    if (e.t === 'cupid') { open('night', '🌙 คืนที่ 1', 'กามเทพแผลงศร'); sc.lines.push({ ico: '💘', text: `กามเทพ ${tk(e.by)} จับคู่ ${tk(e.a)} กับ ${tk(e.b)} เป็นคู่รัก`, cls: 'love' }); return; }
    if (e.t === 'night') {
      if (!(sc && sc.kind === 'night' && e.day === 1 && S.length === 2)) open('night', `🌙 คืนที่ ${e.day}`, null);
      const dead = e.dead || [];
      sc.title = dead.length ? `${dead.map(tk).join(' ')} ถูกกัด` : e.saved ? 'แพทย์ช่วยไว้ทัน!' : 'คืนที่เงียบสงบ';
      if (e.bite !== undefined) sc.lines.push(e.bite ? { ico: '🐺', text: `หมาป่าย่องไปหา ${tk(e.bite)}`, cls: 'bad' } : { ico: '🐺', text: 'หมาป่าตกลงกันไม่ได้ คืนนี้ไม่ได้กัดใคร', cls: 'dim' });
      if (e.doc) sc.lines.push({ ico: '💉', text: `แพทย์เฝ้าบ้าน ${tk(e.doc)}`, cls: e.doc === e.bite ? 'good' : '' });
      if (e.barista) sc.lines.push({ ico: '☕', text: `บาริสต้า ${tk(e.barista)} ดื่มกาแฟ ตาค้างแอบดูทั้งคืน` });
      if (e.shush) sc.lines.push({ ico: '🤫', text: `คนจุ๊สั่งให้ ${tk(e.shush)} เป็นใบ้ตอนกลางวัน` });
      if (e.seer) sc.lines.push({ ico: '🔮', text: `หมอดูส่อง ${tk(e.seer)} → ${e.seerWolf ? 'เจอหมาป่า!' : 'ไม่ใช่หมาป่า'}${roles[e.seer] === 'lycan' ? ' — แต่จริง ๆ คือไลแคน 😅' : roles[e.seer] === 'dwolf' ? ' — แต่จริง ๆ คือหมาป่านักปลอมตัว 😈' : ''}`, cls: e.seerWolf ? 'good' : '' });
      if (e.sniff) sc.lines.push({ ico: '👃', text: `หมาป่านักดมกลิ่นดม ${tk(e.sniff)} → ${e.sniffPlain ? 'ชาวบ้านธรรมดา' : 'มีความสามารถพิเศษ!'}` });
      if (e.turned) sc.lines.push({ ico: '🌗', text: `${tk(e.turned)} เป็นลูกครึ่งหมาป่า โดนกัดแล้วไม่ตาย แต่กลายร่างย้ายไปฝ่ายหมาป่า!`, cls: 'bad' });
      if (e.saved) sc.lines.push({ ico: '🙏', text: `${tk(e.bite)} รอดตาย เพราะแพทย์เฝ้าไว้พอดี`, cls: 'good' });
      dead.forEach(id => sc.lines.push({ ico: '💀', text: `${tk(id)} ถูกกัดตาย — เป็น ${rn(id)}`, cls: 'bad' }));
      return;
    }
    if (e.t === 'day') {
      open('day', `☀️ วันที่ ${e.day}`, e.out ? `โหวตประหาร ${tk(e.out)}` : 'ไม่มีใครถูกประหาร');
      const c = {}; Object.values(e.votes || {}).forEach(t => c[t] = (c[t] || 0) + 1);
      const tally = Object.keys(c).sort((a, b) => c[b] - c[a]).map(t => `${t === 'skip' ? 'ไม่ประหาร' : tk(t)} ×${c[t]}`).join(' · ');
      if (tally) sc.lines.push({ ico: '🗳️', text: `ผลโหวต: ${tally}` });
      sc.lines.push(e.out ? { ico: '🔨', text: `${tk(e.out)} ถูกประหาร — เป็น ${rn(e.out)}`, cls: isWolfR(roles[e.out]) ? 'good' : roles[e.out] === 'fool' ? 'warn' : 'bad' } : { ico: '🤷', text: 'เสียงไม่ขาด ไม่มีใครถูกประหาร', cls: 'dim' });
      return;
    }
    if (!sc) open('day', '☀️', null);
    if (e.t === 'love') (e.dead || []).forEach(p => sc.lines.push({ ico: '💔', text: `${tk(p)} ตรอมใจตายตาม ${tk(e.by)} — เป็น ${rn(p)}`, cls: 'love' }));
    if (e.t === 'shot') { sc.hunter = true; (e.dead || []).forEach(p => sc.lines.push({ ico: '🏹', text: `นายพราน ${tk(e.by)} ยิงสวน ${tk(p)} — เป็น ${rn(p)}`, cls: isWolfR(roles[p]) ? 'good' : 'bad' })); }
    if (e.t === 'fool') { sc.fool = true; sc.lines.push({ ico: '🤪', text: `${tk(e.by)} คือคนบ้า! หลอกให้ทุกคนประหารตัวเองได้สำเร็จ`, cls: 'warn' }); }
  });
  if (res) {
    const L = r.lovers || [];
    S.push({ kind: 'end', kicker: '🏁 จบเกม', title: WIN_TXT[res.winner], tone: res.winner === 'village' ? 'good' : 'bad', lines: [
      { ico: '🐺', text: `หมาป่าคือ ${ofRole('wolf').map(tk).join(' ')}`, cls: 'bad' },
      ...(L.length === 2 ? [{ ico: res.loveBonus ? '💞' : '💔', text: res.loveBonus ? `คู่รัก ${tk(L[0])} กับ ${tk(L[1])} รอดทั้งคู่ ได้โบนัส +${WOLF_SCORE.love}` : `คู่รัก ${tk(L[0])} กับ ${tk(L[1])} ไปด้วยกันไม่ถึงฝั่ง`, cls: 'love' }] : []),
    ] });
  }
  return S.map(s => ({ ...s, stage: <WolfStage mode={s.kind === 'end' ? (res.winner === 'wolf' ? 'wolfWin' : res.winner === 'fool' ? 'foolWin' : 'villageWin') : s.fool ? 'foolWin' : s.hunter ? 'hunter' : s.kind === 'day' ? 'day' : 'night'} dead={s.kind === 'day' ? s.lines.filter(l => l.ico === '🔨' || l.ico === '💔' || l.ico === '🏹').length : 0} /> }));
}
function Seance({ msgs, myId, av, nameOf, isMedium, send }) {
  const [t, setT] = useState(''); const box = useRef(null);
  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, [msgs.length]);
  const go = e => { e.preventDefault(); if (!t.trim()) return; send(t); setT(''); };
  return <div className="seance"><div className="seance-h">🕯️ <b>ห้องเข้าทรง</b><small>{isMedium ? 'เห็นแค่คุณกับวิญญาณคนตาย' : 'คุยกับผู้เชื่อมจิตได้ — คนเป็นคนอื่นไม่เห็น'}</small></div>
    <div className="seance-log" ref={box}>{msgs.length ? msgs.map((m, i) => <div key={i} className={'seance-m' + (m.by === myId ? ' me' : '')}><Avatar id={m.by} av={av} size={22} /><span><b>{nameOf(m.by)}</b><small> คืนที่ {m.day}</small><br />{m.text}</span></div>)
      : <div className="seance-empty">{isMedium ? 'จุดเทียนแล้ว… ลองถามวิญญาณดูสิ' : 'ยังเงียบอยู่… ทักผู้เชื่อมจิตก่อนได้เลย'}</div>}</div>
    <form className="seance-in" onSubmit={go}><input value={t} maxLength={140} onChange={e => setT(e.target.value)} placeholder={isMedium ? 'ถามวิญญาณ…' : 'กระซิบบอกผู้เชื่อมจิต…'} /><button className="primary" disabled={!t.trim()}>ส่ง</button></form></div>;
}
export function WolfGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow = Date.now() }) {
  const r = room.round; const res = room.status === 'result' && room.result;
  const card = useRoleCard(r.number);
  const [pair, setPair] = useState([]);
  const myRole = r.roles?.[myId]; const info = W_ROLES[myRole] || W_ROLES.villager;
  const alive = r.alive || {}; const meAlive = !!alive[myId];
  const order = (r.order || []).filter(id => room.players?.[id]);
  const liveIds = order.filter(id => alive[id]);
  const n = r.night || {}; const votes = r.votes || {};
  const wolves = Object.keys(r.roles || {}).filter(id => isWolfR(r.roles[id]));
  const hasShush = Object.values(r.roles || {}).includes('shush');
  const mutes = r.phase === 'day' ? [...new Set([r.mute, r.coffeeMute].filter(id => id && alive[id]))] : [];
  const iAwake = !res && r.phase === 'night' && meAlive && r.coffee?.by === myId && r.coffee.night === r.day;
  const barKnown = !res && r.baristaSeen && BAR_KNOW.includes(myRole) && r.baristaSeen.by !== myId ? r.baristaSeen : null;
  // คนตายดูเกมได้ทั้งหมด (ห้ามบอกคนที่ยังเล่น!) • ยกเว้นตอนผู้เชื่อมจิตยังมีชีวิต: คนตายคุยกับผู้เชื่อมจิตได้ → ซ่อนบทบาท/การกระทำกลางคืน จะได้บอกคำตอบตรง ๆ ไม่ได้
  const ghostHide = !res && order.some(id => alive[id] && r.roles?.[id] === 'medium');
  const seeAll = res || (!meAlive && !ghostHide);
  // โหมดเนียน: ซ่อนบทบาทแล้ว → หมาป่าเห็นจอแบบชาวบ้าน และทุกคนไม่เห็นบทบาทตัวเอง/เพื่อนในรายชื่อ (จอเหมือนกันทุกบรรทัด)
  const vRole = card.disguise && isWolfR(myRole) ? 'villager' : isWolfR(myRole) ? 'wolf' : myRole;
  const showRoleOf = id => seeAll || (r.reveal && !alive[id]) || (!card.disguise && (id === myId || (isWolfR(myRole) && isWolfR(r.roles[id]))));
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), cur => { if (!cur || cur.status !== 'playing' || cur.round?.kind !== 'wolf') return; return f(cur); });
  const skew = srvNow - Date.now(); const sNow = () => Date.now() + skew; setWolfSkew(skew);   // เวลาเซิร์ฟเวอร์ (คลาด ≤ 0.5 วิ)
  const act = (kind, t) => { sfx(sound, 'click'); return tx(cur => nightAct(cur, myId, kind, t, sNow())); };
  const lovers = r.lovers || []; const myLove = lovers.includes(myId) ? lovers.find(id => id !== myId) : null;
  const pickLove = id => { sfx(sound, 'click'); setPair(p => p.includes(id) ? p.filter(x => x !== id) : p.length >= 2 ? [p[1], id] : [...p, id]); };
  const sendLove = () => { if (pair.length !== 2) return; sfx(sound, 'confirm'); tx(cur => cupidPick(cur, myId, pair[0], pair[1], sNow())); };
  const vote = t => { sfx(sound, 'vote'); return tx(cur => dayVote(cur, myId, t, sNow())); };
  // นับถอยหลังก่อนเปลี่ยนเวลา/สรุปโหวต: ครบเวลาแล้วเครื่องไหนก็ได้สั่งสรุป (transaction กันซ้ำ)
  const pend = !res && r.pending && r.pending.ph === r.phase ? r.pending : null;
  const pendLeft = pend ? Math.max(0, Math.ceil((pend.at - srvNow) / 1000)) : 0;
  useEffect(() => { if (!pend) return; const t = setTimeout(() => tx(cur => finishPending(cur, sNow())), Math.max(0, pend.at - sNow()) + 150); return () => clearTimeout(t); }, [pend?.at, pend?.ph]);
  // เวลาจำกัดของช่วงนี้ (ตั้งในห้องรอ) — หมดแล้วสรุปเลย
  const until = !res && (r.phase === 'night' || r.phase === 'day') && r.until ? r.until : null;
  const tLeft = until ? Math.max(0, Math.ceil((until - srvNow) / 1000)) : 0;
  useEffect(() => { if (!until) return; const t = setTimeout(() => tx(cur => wolfTimeUp(cur, sNow())), Math.max(0, until - sNow()) + 200); return () => clearTimeout(t); }, [until]);
  // ช่วงโหวตตัดสิน (หมดเวลาคุยแล้ว) → ป๊อปอัปกลางจอ + เสียงเตือนทุกเครื่อง
  const final = !res && r.phase === 'day' && !!r.final;
  useEffect(() => { if (final) sfx(sound, 'yourTurn'); }, [final, r.day]);
  const lastBeep = useRef(0);
  useEffect(() => { if (pend && pendLeft > 0 && pendLeft !== lastBeep.current) sfx(sound, 'count'); lastBeep.current = pend ? pendLeft : 0; }, [pendLeft, !!pend]);
  // เสียงตามเหตุการณ์ในหมู่บ้าน (ทุกเครื่องได้ยินพร้อมกัน) — เทียบกับสถานะก่อนหน้า
  const prev = useRef(null);
  useEffect(() => {
    const s = { key: `${r.day}-${r.phase}`, phase: r.phase, shot: r.shot?.target || '', res: !!res };
    const p = prev.current; prev.current = s;
    if (!p) { if (r.phase === 'night' && r.day === 1 && !res && Date.now() - (r.startedAt || 0) < 8000) { sfx(sound, 'howl'); setTimeout(() => sfx(sound, 'night'), 1800); } return; }
    const seq = list => { let t = 0; list.forEach(([n, d]) => { setTimeout(() => sfx(sound, n), t); t += d; }); return t; };
    let t = 0;
    if (s.shot && s.shot !== p.shot) t = seq([['shot', 1200]]);
    if (s.res && !p.res) {
      if (p.phase === 'night') t = seq([['morning', 700], [r.dawn?.dead?.length ? 'death' : 'safe', 1200]]);
      else if (p.phase === 'day') t = seq([[r.lastVote?.out ? 'execute' : 'safe', 1300]]);
      setTimeout(() => sfx(sound, room.result?.winner === info.side ? 'win' : 'lose'), t); return;
    }
    if (s.key === p.key) return;
    if (r.phase === 'day' && p.phase === 'night') seq([['morning', 800], [r.dawn?.dead?.length ? 'death' : 'safe', 0]]);
    else if (r.phase === 'hunter') seq([[p.phase === 'night' ? 'morning' : r.lastVote?.out ? 'execute' : 'safe', p.phase === 'night' ? 800 : 1300], ...(p.phase === 'night' ? [['death', 1200]] : []), ['reveal', 0]]);
    else if (r.phase === 'night') setTimeout(() => seq([[p.phase === 'day' ? (r.lastVote?.out ? 'execute' : 'safe') : null, p.phase === 'day' ? 1500 : 0], ['howl', 1800], ['night', 0]].filter(x => x[0])), t);
  });
  const roleTxt = id => `${W_ROLES[r.roles[id]]?.icon} ${W_ROLES[r.roles[id]]?.name}`;
  // อนิเมชันเหตุการณ์ (ทุกเครื่องเห็นพร้อมกัน): เช้า = ถูกกัด/หมอช่วย/ไม่มีใครตาย • โหวต = ประหาร • นายพรานยิง • คู่รักตรอมใจ
  const rTxt = id => (r.reveal ? roleTxt(id) : '');
  const fxItems = []; const folk = Object.keys(r.alive || {}).filter(id => r.alive[id] && room.players?.[id]);   // คืนสงบ: ทุกคนที่ยังอยู่หลับในบ้านตัวเอง
  if (r.dawn) { const d = r.dawn; const ev = (d.dead || []).map(id => ({ kind: 'bite', who: id, role: rTxt(id) }));
    if (d.saved) ev.push({ kind: 'save' }); if (!ev.length) ev.push({ kind: 'calm', day: true, folk, text: '☀️ เมื่อคืนทุกคนหลับสบาย เช้านี้ไม่มีใครตาย' });
    (d.love || []).forEach(id => ev.push({ kind: 'heart', who: id, role: rTxt(id) })); fxItems.push({ key: r.number + 'dawn' + d.day, events: ev }); }
  // บาริสต้าถูกจับได้ตอนเช้า: เด้งฉากแอบดูเฉพาะคนที่รู้ (หมาป่า + บทกลางคืน + ตัวบาริสต้าเอง + คนตายที่ดูได้หมด)
  const bs = r.baristaSeen; if (bs && r.phase !== 'night' && bs.day === r.day && (barKnown || bs.by === myId || seeAll)) fxItems.push({ key: r.number + 'peek' + bs.day, events: [{ kind: 'peek', who: bs.by }] });
  if (r.lastVote) { const v = r.lastVote; const ev = v.out ? [{ kind: 'vote', who: v.out, role: rTxt(v.out) }] : [{ kind: 'calm', folk, text: '🏠 วันนี้ไม่มีใครถูกประหาร ทุกคนกลับบ้านนอน' }];
    (v.love || []).forEach(id => ev.push({ kind: 'heart', who: id, role: rTxt(id) })); fxItems.push({ key: r.number + 'vote' + v.day, events: ev }); }
  if (r.shot?.target) fxItems.push({ key: r.number + 'shot' + r.day + r.shot.target, events: [{ kind: 'shot', who: r.shot.target, role: rTxt(r.shot.target) }, ...(r.shot.love || []).map(id => ({ kind: 'heart', who: id, role: rTxt(id) }))] });
  const deadNames = ids => (ids || []).map(id => `${nameOf(id)}${r.reveal ? ` (${roleTxt(id)})` : ''}`).join(', ');
  const loveTxt = ids => ids?.length ? ` • 💔 ${deadNames(ids)} ตรอมใจตายตามคู่รัก` : '';
  // ผู้เชื่อมจิต ↔ วิญญาณ: ห้องแชทกลางคืน (คนอื่นที่ยังมีชีวิตไม่เห็น)
  const medAlive = liveIds.some(id => r.roles?.[id] === 'medium');
  const inSeance = !res && medAlive && (meAlive ? myRole === 'medium' : myId in alive);
  const seance = inSeance && r.phase === 'night' ? <Seance msgs={(r.seance || [])} myId={myId} av={av} nameOf={nameOf} isMedium={meAlive}
    send={t => { sfx(sound, 'click'); return tx(cur => seanceSay(cur, myId, t)); }} /> : null;
  const hasSniff = !res && r.phase === 'night' && liveIds.some(id => r.roles?.[id] === 'swolf');
  const stack = list => list.length ? <Voters ids={list} av={av} size={20} /> : null;

  const voteUI = <>
      <PlayerGrid ids={liveIds.filter(id => id !== myId)} av={av} nameOf={nameOf} selected={votes[myId]} onPick={meAlive ? vote : undefined}
        badge={id => stack(Object.keys(votes).filter(v => votes[v] === id)) || <span className="ptile-note">ยังไม่มีเสียง</span>} />
      {meAlive && <button className={'skip-vote' + (votes[myId] === 'skip' ? ' sel' : '')} onClick={() => vote('skip')}><span>🤷 ไม่ประหารใครวันนี้{votes[myId] === 'skip' ? ' ✓' : ''}</span>{stack(Object.keys(votes).filter(v => votes[v] === 'skip'))}</button>}
      <WhoDone ids={liveIds} done={id => id in votes} av={av} nameOf={nameOf} label="🗳️ โหวตแล้ว" /></>;

  return <div className="explore-game wolf-game">
    <ActionSheet open={final && meAlive && !pend} k={'final' + r.day} icon="⚖️" title="หมดเวลาคุย! โหวตประหารเลย"
      sub={votes[myId] ? `คุณโหวต ${votes[myId] === 'skip' ? 'ไม่ประหาร' : nameOf(votes[myId])} • เปลี่ยนใจได้จนหมดเวลา` : 'ยังไม่ได้โหวต — หมดเวลาแล้วสรุปทันที ใครไม่โหวตไม่นับ'}
      secs={tLeft} total={FINAL_MS / 1000}>{voteUI}</ActionSheet>
    {pend && <div className={'wcount ' + pend.ph} role="status" aria-live="assertive"><span className="wcount-ico">{pend.ph === 'night' ? '🌅' : '⚖️'}</span>
      <div><b>{pend.ph === 'night' ? 'กำลังจะเช้า…' : 'กำลังสรุปโหวต…'}</b><small>{pend.ph === 'night' ? 'ใครยังเปลี่ยนใจได้ รีบเลย' : 'ยังเปลี่ยนโหวตได้จนกว่าจะหมดเวลา'}</small></div>
      <span key={pendLeft} className="wcount-n">{pendLeft}</span></div>}
    <div className="round-top"><span className="eyebrow">รอบที่ {r.number} • วันที่ {r.day}</span>{until && !pend && <span className={'wtimer' + (tLeft <= 10 ? ' low' : '')} title={final ? 'เวลาโหวตตัดสิน หมดแล้วสรุปทันที' : 'เหลือเวลาคุย หมดแล้วเปิดโหวตตัดสิน'}>{final ? '🗳️' : '⏱️'}{' '}{Math.floor(tLeft / 60)}:{String(tLeft % 60).padStart(2, '0')}</span>}<span className="cat-tag">{r.phase === 'night' ? '🌙 กลางคืน' : r.phase === 'hunter' ? '🏹 นายพราน' : res ? '🏁 จบเกม' : '☀️ กลางวัน'}</span></div>
    <div className="gcols flow"><div className="gmain">
    {!res && <Steps items={['🌙 กลางคืน', '☀️ ประกาศ', '⚖️ โหวตประหาร']} at={r.phase === 'night' ? 0 : r.phase === 'hunter' ? 1 : 2} />}
    <WolfFx items={fxItems} av={av} nameOf={nameOf} />
    <WolfStage mode={res ? (res.winner === 'wolf' ? 'wolfWin' : res.winner === 'fool' ? 'foolWin' : 'villageWin') : r.phase === 'night' ? 'night' : r.phase === 'hunter' ? 'hunter' : 'day'} dead={(r.dawn?.dead?.length || 0) + (r.dawn?.love?.length || 0)} />

    {/* คู่รัก: เห็นแค่ตัวเอง */}
    {!res && myLove && meAlive && <div className="tip love-tip"><span className="lt-heart">💞</span><span>กามเทพยิงศรใส่คุณ! คู่รักของคุณคือ <Avatar id={myLove} av={av} size={22} /> <b>{nameOf(myLove)}</b> — ถ้าเขาตาย คุณตายตาม • รอดทั้งคู่จนจบเกม ได้ +{WOLF_SCORE.love}</span></div>}

    {/* เมื่อวานใครถูกประหาร (แสดงตอนกลางคืน) */}
    {!res && r.phase === 'night' && r.lastVote && r.lastVote.day === r.day - 1 && <div className={'event ' + (r.lastVote.out ? 'fail' : 'ok')}><Art name={r.lastVote.out ? 'gavel' : 'shield'} size={46} /><span><b>เมื่อวาน: {r.lastVote.out ? `${deadNames([r.lastVote.out])} ถูกประหาร` : 'ไม่มีใครถูกประหาร'}</b>{loveTxt(r.lastVote.love)}{r.shot?.target && !r.dawn ? ` • นายพรานยิง ${deadNames([r.shot.target])}${loveTxt(r.shot.love)}` : ''}
      <span className="ev-votes">{Object.entries(r.lastVote.votes || {}).map(([a, b]) => <span key={a}><Avatar id={a} av={av} size={20} />→{b === 'skip' ? '🤷' : <Avatar id={b} av={av} size={20} />}</span>)}</span></span></div>}

    {/* ---------- กลางคืน ---------- */}
    {!res && r.phase === 'night' && <>
      {!meAlive ? <Phase art="tombstone" tone="night" kicker={`🌙 คืนที่ ${r.day}`} title="คุณตายแล้ว 👻">{ghostHide ? 'เกมนี้มีผู้เชื่อมจิต คนตายเลยไม่เห็นบทบาทใครจนจบเกม • ' : 'ดูเกมต่อได้และเห็นบทบาททุกคน แต่'}<b>ห้ามพูดหรือใบ้</b>คนที่ยังเล่นอยู่{medAlive && <> • ยกเว้น<b>ผู้เชื่อมจิต 🕯️</b> — กลางคืนไมค์คุณจะเปิด คุยกับผู้เชื่อมจิตทางเสียงได้ (คนเป็นคนอื่นไม่ได้ยิน) หรือพิมพ์ในกล่องด้านล่าง</>}</Phase>
        : vRole === 'wolf' ? <Phase art="wolf" tone="me" kicker={`🌙 คืนที่ ${r.day} — หมาป่าออกล่า`} title="เลือกเหยื่อคืนนี้">หมาป่าทุกตัวต้องเลือก<b>คนเดียวกัน</b> (เปลี่ยนใจได้){wolves.length > 1 && <> • คุยกับเพื่อนหมาป่าได้ในห้องเสียง</>}</Phase>
        : myRole === 'seer' ? <Phase art="crystal" tone={n.seer ? 'good' : 'me'} kicker={`🌙 คืนที่ ${r.day} — หมอดู`} title={n.seer ? `คืนนี้ส่อง ${nameOf(n.seer)} แล้ว` : 'ส่องลูกแก้วดู 1 คน'}>{n.seer ? 'ผลจะขึ้นในการ์ดบทบาทตอนเช้า' : 'เลือกแล้วเปลี่ยนไม่ได้ • รู้ว่าเขาเป็นหมาป่าหรือไม่'}</Phase>
        : myRole === 'doctor' ? <Phase art="potion" tone={n.doc ? 'good' : 'me'} kicker={`🌙 คืนที่ ${r.day} — แพทย์`} title={n.doc ? `คืนนี้ปกป้อง ${nameOf(n.doc)}` : 'เลือกปกป้อง 1 คน'}>{n.doc ? 'ถ้าหมาป่ากัดคนนี้ เขาจะรอด' : <>ปกป้องตัวเองได้{r.lastDoc ? <> • คืนก่อนปกป้อง <b>{nameOf(r.lastDoc)}</b> คืนนี้ห้ามซ้ำ</> : ''}</>}</Phase>
        : myRole === 'cupid' && r.day === 1 ? <Phase art="cupid" tone={lovers.length ? 'good' : 'me'} kicker="🌙 คืนแรก — กามเทพ" title={lovers.length ? `จับคู่ ${nameOf(lovers[0])} 💘 ${nameOf(lovers[1])} แล้ว` : 'ยิงศรรักให้ 2 คน'}>{lovers.length ? 'คู่รักรู้ตัวแล้ว • ถ้าคนหนึ่งตาย อีกคนตรอมใจตายตาม' : <>เลือก 2 คน (รวมตัวเองได้) • เลือกแล้วเปลี่ยนไม่ได้ • คู่รักจะรู้ว่าคู่ของตัวเองคือใคร</>}</Phase>
        : myRole === 'shush' ? <Phase art="ninja" tone={n.shush ? 'good' : 'me'} kicker={`🌙 คืนที่ ${r.day} — คนจุ๊`} title={n.shush ? `พรุ่งนี้ ${nameOf(n.shush)} จะเป็นใบ้` : 'เลือก 1 คนให้เป็นใบ้พรุ่งนี้'}>{n.shush ? 'ทั้งวันพรุ่งนี้เขาพูดไม่ได้ (ไมค์ปิด) แต่ยังโหวตได้ • ไม่มีใครรู้ว่าใครสั่ง' : <>เลือกแล้วเปลี่ยนไม่ได้ • ใบ้ตัวเองไม่ได้{r.lastShush ? <> • คืนก่อนใบ้ <b>{nameOf(r.lastShush)}</b> คืนนี้ห้ามซ้ำ</> : ''}</>}</Phase>
        : iAwake ? <Phase art="barista" tone="me" kicker={`🌙 คืนที่ ${r.day} — บาริสต้า`} title="ตาค้าง… แอบดูทั้งคืน ☕">ได้ยินหมาป่าคุยกันในห้องเสียง (มันไม่ได้ยินคุณ) • ดูความเคลื่อนไหวด้านล่าง • เช้ามาหมาป่าจะรู้ว่าเป็นคุณ</Phase>
        : myRole === 'medium' ? <Phase art="medium" tone="me" kicker={`🌙 คืนที่ ${r.day} — ผู้เชื่อมจิต`} title="เข้าทรง… คุยกับวิญญาณ 🕯️">{order.some(id => !alive[id]) ? 'ห้องเสียงจะได้ยินเฉพาะวิญญาณคนตาย (คนเป็นไม่ได้ยินคุณ) • พิมพ์ในกล่องด้านล่างก็ได้ คุยได้จนเช้า' : 'ยังไม่มีใครตาย — รอวิญญาณดวงแรกก่อน'}</Phase>
        : <Phase art="night" tone="night" kicker={`🌙 คืนที่ ${r.day}`} title="หลับตาฝันดี… 😴">คุณไม่มีอะไรต้องทำคืนนี้ ทำหน้าเฉย ๆ ไว้ อย่าให้ใครรู้ว่าคุณว่าง</Phase>}
      {meAlive && isWolfR(myRole) && hasSniff && <div className={'event ' + (n.sniff ? (isPlain(r.roles[n.sniff]) ? 'ok' : 'fail') : '')}><Art name="swolf" size={46} /><span>{n.sniff ? <><b>👃 ดมกลิ่น {nameOf(n.sniff)} → {isPlain(r.roles[n.sniff]) ? 'ชาวบ้านธรรมดา' : 'มีความสามารถพิเศษ!'}</b> ใช้ประกอบการเลือกเหยื่อได้เลย</> : <><b>👃 รอนักดมกลิ่นดมก่อน…</b> {myRole === 'swolf' ? 'คุณคือนักดมกลิ่น เลือกดม 1 คน' : 'ผลจะขึ้นตรงนี้ เลือกเหยื่อรอไว้ก่อนก็ได้'}</>}</span></div>}
      <ActionSheet open={meAlive && myRole === 'swolf' && !n.sniff} k={'sniff' + r.day} icon="👃" title="ดมกลิ่น 1 คนก่อนล่า" sub="รู้ว่าเป็นคนมีความสามารถพิเศษ หรือชาวบ้านธรรมดา • เพื่อนหมาป่าเห็นผลด้วย • เลือกแล้วเปลี่ยนไม่ได้"><PlayerGrid ids={liveIds.filter(id => !isWolfR(r.roles[id]))} av={av} nameOf={nameOf} onPick={t => act('sniff', t)} badge={() => <span className="tag">👃 ดม</span>} /></ActionSheet>
      {meAlive && vRole === 'wolf' && (myRole !== 'swolf' || n.sniff) && (n.wolf?.[myId] ? <PlayerGrid ids={liveIds.filter(id => !isWolfR(r.roles[id]))} av={av} nameOf={nameOf} myId={myId} selected={n.wolf?.[myId]} onPick={t => act('wolf', t)} badge={id => stack(wolves.filter(x => n.wolf?.[x] === id)) || <span className="ptile-note">กัดคนนี้</span>} />
        : <ActionSheet open k={'wolf' + r.day} icon="🐺" title="เลือกเหยื่อคืนนี้" sub={wolves.length > 1 ? 'หมาป่าทุกตัวต้องเลือกคนเดียวกัน • เลือกแล้วเปลี่ยนใจได้' : 'แตะรูปคนที่จะกัด • เลือกแล้วเปลี่ยนใจได้'}><PlayerGrid ids={liveIds.filter(id => !isWolfR(r.roles[id]))} av={av} nameOf={nameOf} myId={myId} selected={n.wolf?.[myId]} onPick={t => act('wolf', t)} badge={id => stack(wolves.filter(x => n.wolf?.[x] === id)) || <span className="ptile-note">กัดคนนี้</span>} /></ActionSheet>)}
      <ActionSheet open={meAlive && myRole === 'seer' && !n.seer} k={'seer' + r.day} icon="🔮" title="ส่องลูกแก้วดู 1 คน" sub="เลือกแล้วเปลี่ยนไม่ได้ • รู้ว่าเขาเป็นหมาป่าหรือไม่"><PlayerGrid ids={liveIds.filter(id => id !== myId)} av={av} nameOf={nameOf} onPick={t => act('seer', t)} badge={() => <span className="tag">🔮 ส่อง</span>} /></ActionSheet>
      <ActionSheet open={meAlive && myRole === 'cupid' && r.day === 1 && !lovers.length} k="cupid" icon="💘" title="ยิงศรรักให้ 2 คน" sub="รวมตัวเองได้ • เลือกแล้วเปลี่ยนไม่ได้">
        <PlayerGrid ids={liveIds} av={av} nameOf={nameOf} myId={myId} selected={pair} onPick={pickLove} badge={id => pair.includes(id) ? <span className="tag love">💘 คู่ที่ {pair.indexOf(id) + 1}</span> : <span className="ptile-note">แตะเพื่อเลือก</span>} />
        <button className="primary wide" disabled={pair.length !== 2} onClick={sendLove}>💘 {pair.length === 2 ? `ยิงศร: ${nameOf(pair[0])} ❤ ${nameOf(pair[1])}` : `เลือกอีก ${2 - pair.length} คน`}</button></ActionSheet>
      <ActionSheet open={meAlive && myRole === 'doctor' && !n.doc} k={'doc' + r.day} icon="💉" title="เลือกปกป้อง 1 คน" sub={r.lastDoc ? `ปกป้องตัวเองได้ • คืนก่อนปกป้อง ${nameOf(r.lastDoc)} คืนนี้ห้ามซ้ำ` : 'ปกป้องตัวเองได้'}><PlayerGrid ids={liveIds} av={av} nameOf={nameOf} myId={myId} onPick={t => act('doc', t)} off={id => id === r.lastDoc} badge={id => id === r.lastDoc ? <span className="ptile-note">คืนก่อนแล้ว</span> : <span className="tag good">💉 ปกป้อง</span>} /></ActionSheet>
      <ActionSheet open={meAlive && myRole === 'shush' && !n.shush} k={'shush' + r.day} icon="🤫" title="เลือก 1 คนให้เป็นใบ้พรุ่งนี้" sub={`ทั้งวันพรุ่งนี้เขาพูดไม่ได้ (ไมค์ปิด) แต่ยังโหวตได้ • เลือกแล้วเปลี่ยนไม่ได้${r.lastShush ? ` • คืนก่อนใบ้ ${nameOf(r.lastShush)} คืนนี้ห้ามซ้ำ` : ''}`}><PlayerGrid ids={liveIds.filter(id => id !== myId)} av={av} nameOf={nameOf} onPick={t => act('shush', t)} off={id => id === r.lastShush} badge={id => id === r.lastShush ? <span className="ptile-note">คืนก่อนแล้ว</span> : <span className="tag">🤐 ใบ้</span>} /></ActionSheet>
      {seance}
      {iAwake && <div className="tip"><Art name="barista" size={42} /><span>☕ แอบดู — หมาป่าเล็ง: <b>{Object.entries(n.wolf || {}).map(([w, t]) => `${nameOf(w)}→${nameOf(t)}`).join(', ') || 'ยังไม่เลือก'}</b>{Object.values(r.roles || {}).includes('seer') && <> • หมอดูส่อง: <b>{n.seer ? nameOf(n.seer) : '-'}</b></>}{Object.values(r.roles || {}).includes('doctor') && <> • แพทย์เฝ้า: <b>{n.doc ? nameOf(n.doc) : '-'}</b></>}{hasShush && <> • คนจุ๊ใบ้: <b>{n.shush ? nameOf(n.shush) : '-'}</b></>}{n.sniff && <> • นักดมกลิ่นดม: <b>{nameOf(n.sniff)}</b></>}</span></div>}
      {seeAll && <div className="tip"><Art name="crystal" size={42} /><span>👻 มุมคนตาย — หมาป่าเล็ง: <b>{Object.entries(n.wolf || {}).map(([w, t]) => `${nameOf(w)}→${nameOf(t)}`).join(', ') || '-'}</b> • หมอดู: <b>{n.seer ? nameOf(n.seer) : '-'}</b> • แพทย์: <b>{n.doc ? nameOf(n.doc) : '-'}</b>{hasShush && <> • คนจุ๊: <b>{n.shush ? nameOf(n.shush) : '-'}</b></>}{r.coffee?.night === r.day && <> • ☕ บาริสต้าตาค้าง: <b>{nameOf(r.coffee.by)}</b></>}{lovers.length === 2 && <> • คู่รัก: <b>{nameOf(lovers[0])} 💘 {nameOf(lovers[1])}</b></>}{n.sniff && <> • นักดมกลิ่นดม: <b>{nameOf(n.sniff)}</b></>}</span></div>}
      {isHost && <HostBar><button className="secondary" onClick={() => { if (confirm('จบคืนนี้เลยโดยไม่รอ? (คนที่หลุดหรือยังไม่เลือกจะถูกข้าม)')) tx(cur => queueEnd(cur, 'night', false, true, sNow())); }}>จบคืนนี้เลย (ไม่รอ)</button></HostBar>}
    </>}

    {/* ---------- นายพราน ---------- */}
    {!res && r.phase === 'hunter' && <>
      <Phase art="bow" tone={r.hunter === myId ? 'me' : 'bad'} kicker="🏹 ก่อนตาย…" title={r.hunter === myId ? 'คุณคือนายพราน! ยิงใครดี?' : `${nameOf(r.hunter)} คือนายพราน!`}>นายพรานยิงพาใครไปด้วยได้ 1 คน (หรือไม่ยิงก็ได้)</Phase>
      {r.hunter === myId ? <ActionSheet open k="hunter" icon="🏹" title="คุณคือนายพราน! ยิงใครดี?" sub="ยิงพาไปด้วยได้ 1 คน หรือไม่ยิงก็ได้"><PlayerGrid ids={liveIds} av={av} nameOf={nameOf} myId={myId} onPick={t => { if (confirm(`ยิง ${nameOf(t)}?`)) tx(cur => hunterShoot(cur, myId, t)); }} badge={() => <span className="tag bad">🏹 ยิง</span>} />
        <button className="secondary wide" onClick={() => tx(cur => hunterShoot(cur, myId, null))}>ไม่ยิงใคร</button></ActionSheet>
        : <div className="waiting">⏳ รอนายพรานเล็งเป้า…</div>}
      {isHost && r.hunter !== myId && <HostBar><button className="secondary" onClick={() => { if (confirm('ข้ามนายพราน (ไม่ยิงใคร)?')) tx(cur => hunterShoot(cur, cur.round.hunter, null)); }}>ข้ามนายพราน</button></HostBar>}
    </>}

    {/* ---------- กลางวัน ---------- */}
    {!res && r.phase === 'day' && <>
      <Phase art={r.dawn?.dead?.length ? 'tombstone' : 'shield'} tone={r.dawn?.dead?.length ? 'bad' : 'day'} kicker={`☀️ เช้าวันที่ ${r.day}`} title={r.dawn ? (r.dawn.dead?.length ? `${r.dawn.dead.map(nameOf).join(', ')} ถูกหมาป่ากัดตาย 🩸` : 'เมื่อคืนไม่มีใครตาย 🙏') : 'กลางวัน'}>
        {r.dawn?.dead?.length && r.reveal ? <>บทบาท: <b>{r.dawn.dead.map(roleTxt).join(', ')}</b> • </> : ''}{r.dawn?.love?.length ? <>💔 <b>{deadNames(r.dawn.love)}</b> ตรอมใจตายตามคู่รัก • </> : ''}{r.shot?.target && r.dawn ? <>นายพรานยิง <b>{deadNames([r.shot.target])}</b>{loveTxt(r.shot.love)} • </> : ''}คุยกันให้พอ แล้วโหวตประหารคนที่สงสัย</Phase>
      {mutes.map(id => <div key={id} className={'wmute' + (id === myId ? ' me' : '')}><span className="wmute-ico">{id === myId && r.coffeeMute === myId && r.mute !== myId ? '😴' : '🤐'}</span><span>{id === myId ? (r.mute === myId ? <><b>คุณถูกคนจุ๊ใบ้!</b> วันนี้พูดไม่ได้ ไมค์ปิดอัตโนมัติ — ใช้อีโมจิกับโหวตได้</> : <><b>เมื่อคืนตาค้างทั้งคืน ง่วงจนพูดไม่ออก!</b> วันนี้ไมค์ปิด — ใช้อีโมจิกับโหวตได้</>) : <><b>{nameOf(id)}</b> พูดไม่ได้วันนี้ 🤐 (ไม่บอกสาเหตุ)</>}</span></div>)}
      {meAlive && myRole === 'barista' && !r.coffee && <button className="skip-vote" onClick={() => { if (confirm('ดื่มกาแฟเลย? คืนนี้คุณจะตาค้างแอบดูทุกอย่าง แต่เช้ามาหมาป่าจะรู้ว่าคุณคือบาริสต้า และพรุ่งนี้คุณจะพูดไม่ได้ (ใช้ได้ครั้งเดียวต่อเกม)')) { sfx(sound, 'confirm'); tx(cur => drinkCoffee(cur, myId)); } }}><span>☕ ดื่มกาแฟ — คืนนี้ตาค้าง แอบดูทุกอย่าง (ครั้งเดียวต่อเกม)</span></button>}
      {meAlive && myRole === 'barista' && r.coffee?.night === r.day + 1 && <div className="info-line">☕ ดื่มกาแฟแล้ว — คืนนี้คุณจะตาค้าง แอบดูทุกอย่าง</div>}
      <SecH icon="⚖️">โหวตประหาร <small>{meAlive ? (votes[myId] ? `คุณโหวต ${votes[myId] === 'skip' ? 'ไม่ประหาร' : nameOf(votes[myId])}` : 'แตะรูป • เปลี่ยนใจได้') : 'คนตายโหวตไม่ได้'}</small></SecH>
      {final && <div className="event fail"><Art name="gavel" size={40} /><span><b>⏰ หมดเวลาคุยแล้ว — โหวตตัดสินเลย!</b> เหลือ {tLeft} วิ แล้วสรุปทันที (ใครไม่โหวตไม่นับ)</span></div>}
      {voteUI}
      <p className="hint">เสียงมากที่สุดถูกประหาร • เสมอ หรือ “ไม่ประหาร” ชนะ = ไม่มีใครตาย • สรุปเมื่อคนที่ยังมีชีวิตโหวตครบ • หมดเวลาคุยแล้วมีอีก {FINAL_MS / 1000} วิ ให้โหวตตัดสิน</p>
      {isHost && <HostBar>{!r.final && <button className="secondary" onClick={() => tx(cur => startFinal(cur, sNow()))}>⏰ หมดเวลาคุย → เปิดโหวตตัดสิน</button>}<button className="secondary" onClick={() => { if (confirm('สรุปโหวตเลย? คนที่ยังไม่โหวตไม่นับ')) tx(cur => queueEnd(cur, 'day', false, true, sNow())); }}>สรุปโหวตเลย (ไม่รอ)</button></HostBar>}
    </>}

    {/* ---------- จบเกม ---------- */}
    {res && <>
      <Outcome art={res.winner === 'village' ? 'villager' : res.winner === 'fool' ? 'fool' : 'wolf'} tone={res.winner === 'village' ? 'good' : 'bad'} title={WIN_TXT[res.winner] || WIN_TXT.wolf}>
        หมาป่าคือ <Voters ids={wolves} av={av} size={24} /> <b>{wolves.map(nameOf).join(', ')}</b> • เล่นไป {r.day} วัน{lovers.length === 2 && <><br />💞 คู่รัก: <b>{nameOf(lovers[0])} ❤ {nameOf(lovers[1])}</b>{res.loveBonus ? ` — รอดทั้งคู่ +${WOLF_SCORE.love}` : ''}</>}</Outcome>
      <Replay scenes={wolfScenes(r, res)} av={av} nameOf={nameOf} />
    </>}

    </div><div className="gside">
    {/* จบเกม: บทบาทกับคะแนนอยู่ช่องขวา ไม่ปล่อยครึ่งจอโล่ง */}
    {res && <>
      <SecH icon="🎭">บทบาทของแต่ละคน</SecH>
      <RevealGrid av={av} nameOf={nameOf} items={players.map(p => { const k = r.roles?.[p.id]; const ri = W_ROLES[k] || W_ROLES.villager; return { id: p.id, art: W_ART[k] || 'villager', label: ri.name, bad: ri.side === 'wolf', dead: !alive[p.id], extra: (alive[p.id] ? 'รอดชีวิต' : '💀 ตาย') + (lovers.includes(p.id) ? ' • 💞' : '') }; })} />
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH>
      <Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นรอบใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มรอบใหม่…</div>}
    </>}
    {/* ---------- บทบาท ---------- */}
    {!res && <RoleCard show={card.show} onToggle={card.toggle} onFake={card.fake} faking={card.disguise} art={W_ART[myRole] || 'villager'} cover="moon" name={info.name} side={info.side === 'wolf' ? 'bad' : info.side === 'fool' ? 'warn' : 'good'} sideLabel={SIDE_LABEL[info.side]}>
      <p>{info.desc}</p>
      {myLove && <div className="info-line">💞 คู่รักของคุณ: <Avatar id={myLove} av={av} size={22} /> <b>{nameOf(myLove)}</b> (ไม่รู้บทบาทของกันและกัน)</div>}
      {myRole === 'cupid' && lovers.length === 2 && <div className="info-line">💘 คู่ที่คุณจับ: <b>{nameOf(lovers[0])} ❤ {nameOf(lovers[1])}</b></div>}
      {r.turned && isWolfR(myRole) && <div className="info-line">🌗 {r.turned.by === myId ? <><b>คุณถูกกัดจนกลายร่างแล้ว!</b> คืนที่ {r.turned.day} — ตอนนี้อยู่ฝ่ายหมาป่า</> : <><Avatar id={r.turned.by} av={av} size={22} /> <b>{nameOf(r.turned.by)}</b> เป็นลูกครึ่ง — กลายร่างมาเป็นพวกเราแล้ว (คืนที่ {r.turned.day})</>}</div>}
      {isWolfR(myRole) && <div className="info-line">เพื่อนหมาป่า: {wolves.filter(id => id !== myId).length ? <><Voters ids={wolves.filter(id => id !== myId)} av={av} /> <b>{wolves.filter(id => id !== myId).map(nameOf).join(', ')}</b></> : '— ไม่มี —'}</div>}
      {barKnown && <div className="info-line">☕ บาริสต้าคือ <Avatar id={barKnown.by} av={av} size={22} /> <b>{nameOf(barKnown.by)}</b> — ตาค้างแอบดูคืนที่ {barKnown.day}</div>}
      {myRole === 'swolf' && (r.sniffLog || []).length > 0 && <div className="seer-log">{r.sniffLog.map((s, i) => <span key={i} className={s.plain ? 'good' : 'bad'}>คืนที่ {s.day}: <Avatar id={s.target} av={av} size={22} /> <b>{nameOf(s.target)}</b> {s.plain ? '🙂 ชาวบ้านธรรมดา' : '✨ มีความสามารถพิเศษ'}</span>)}</div>}
      {myRole === 'seer' && (r.seerLog || []).length > 0 && <div className="seer-log">{r.seerLog.map((s, i) => <span key={i} className={s.wolf ? 'bad' : 'good'}>คืนที่ {s.day}: <Avatar id={s.target} av={av} size={22} /> <b>{nameOf(s.target)}</b> {s.wolf ? '🐺 เป็นหมาป่า!' : '🙂 ไม่ใช่หมาป่า'}</span>)}</div>}
    </RoleCard>}

    {!res && r.showRoles && (() => { const c = {}; Object.values(r.roles || {}).forEach(k => { k = k === 'twolf' ? 'halfwolf' : k; c[k] = (c[k] || 0) + 1; });   // นับตามบทตอนเริ่ม (ไม่บอกว่ามีคนกลายร่าง)
      return <div className="score-rules"><b>🎭 บทบาทในเกมนี้</b><span>{Object.keys(W_ROLES).filter(k => c[k]).map(k => `${W_ROLES[k].icon} ${W_ROLES[k].name} ${c[k]}`).join(' • ')}</span></div>; })()}
    {!res && <><SecH icon="🏘️">ชาวบ้าน <small>ยังอยู่ {liveIds.length} • ตาย {order.length - liveIds.length}</small></SecH>
      <PlayerGrid ids={order} av={av} nameOf={nameOf} myId={myId} small dead={id => !alive[id]} note={id => showRoleOf(id) ? roleTxt(id) : alive[id] ? 'ยังมีชีวิต' : 'ตายแล้ว'} /></>}

    {!res && (r.log || []).some(e => e.t !== 'cupid') && <><SecH icon="📜">บันทึกหมู่บ้าน</SecH><ul className="head-log">{r.log.filter(e => e.t !== 'cupid').reverse().map((e, i) => <li key={i}>
      {e.t === 'night' && <>🌙 คืนที่ {e.day}: {e.dead?.length ? <span className="bad">{deadNames(e.dead)} ถูกกัด</span> : 'ไม่มีใครตาย'}</>}
      {e.t === 'day' && <>☀️ วันที่ {e.day}: {e.dead?.length ? <span className="bad">{deadNames(e.dead)} ถูกประหาร</span> : 'ไม่มีใครถูกประหาร'}</>}
      {e.t === 'shot' && <>🏹 นายพราน {nameOf(e.by)} ยิง <span className="bad">{deadNames(e.dead)}</span></>}
      {e.t === 'love' && <>💔 <span className="bad">{deadNames(e.dead)}</span> ตรอมใจตายตาม {nameOf(e.by)}</>}
    </li>)}</ul></>}
    </div></div>
  </div>;
}
