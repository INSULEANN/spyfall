// นิติว่าไงนักสืบว่างั้น (type nt) — แนวหาฆาตกรจากเบาะแสของหมอนิติที่พูดไม่ได้
//   🔬 นิติ      รู้คำตอบทั้งหมด (ทุกคนรู้ว่าใครเป็นนิติ) ใบ้ผ่านกระดานผลตรวจเท่านั้น
//   🔪 ฆาตกร    เลือกหลักฐาน 1 + อาวุธ 1 จากไพ่ตัวเอง แล้วเนียน
//   👀 พยาน     รู้ว่าใครเป็นฆาตกร แต่ไม่รู้ไพ่ (มีเมื่อ 6 คนขึ้นไป หรือหัวหน้าห้องตั้ง)
//   🤝 ผู้สมรู้  รู้ว่าใครเป็นฆาตกรและใช้ไพ่ใบไหน แต่ฆาตกรไม่รู้ว่าผู้สมรู้คือใคร ชนะพร้อมฆาตกร (8 คนขึ้นไป 1 คน, 11 คนขึ้นไป 2 คน)
//   🕵️ นักสืบ   หาฆาตกร + หลักฐาน + อาวุธ
// ลำดับ: pick (ฆาตกรเลือก) → [clue (นิติส่งผลตรวจ) → talk (สืบสวน)] × รอบ → vote (คำฟ้องปิดผนึก) → [hunt (ฆาตกรที่โดนจับชี้ตัวพยาน)] → done
// ห้ามใช้ชื่อ round.endsAt: main.jsx จะเปลี่ยน status เป็น voting เองเมื่อถึงเวลา
import React, { useEffect, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import { play as sfx } from './sfx.js';
import { shuffle, rint, pick, pickBad } from './rand.js';
import { Avatar, Phase, PlayerGrid, WhoDone, Outcome, Leaderboard, HostBar, SecH, TimerRing, ActionSheet } from './ui.jsx';
import { RED, BLUE, MAIN, EXTRA, boardOf, Icon } from './niti/cards.jsx';
import { NtScene } from './niti/scene.jsx';
import './niti.css';
import { NT_MIN, NT_MAX } from './limits.js';
export { NT_MIN, NT_MAX };

export const HAND = 4;
export const NT_SCORE = { team: 1, solve: 1, killer: 3, aid: 2 };
export const PICK_MS = 60000, CLUE_MS = 120000, CLUE2_MS = 60000, VOTE_MS = 120000, HUNT_MS = 60000;
export const NT_ROLES = { sci: { n: 'นิติ', e: '🔬' }, killer: { n: 'ฆาตกร', e: '🔪' }, wit: { n: 'พยาน', e: '👀' }, aid: { n: 'ผู้สมรู้ร่วมคิด', e: '🤝' }, inv: { n: 'นักสืบ', e: '🕵️' } };
const arr = v => (Array.isArray(v) ? v : Object.values(v || {}));
const say = (r, text) => { r.log = [...(r.log || []), { text }].slice(-30); };
export const ntSet = s => ({ rounds: [1, 2, 3, 4].includes(+s?.rounds) ? +s.rounds : 3, talk: +s?.talk > 0 ? +s.talk : 180, wit: s?.wit || 'auto', aid: s?.aid || 'auto', need: s?.need === 'half' ? 'half' : 'one', hunt: s?.hunt === 'off' ? 'off' : 'on' });
export const hasWit = (n, wit) => n >= 5 && wit !== 'off' && (wit === 'on' || n >= 6);
export const aidCount = (n, aid) => (aid === 'off' ? 0 : n >= 11 ? 2 : n >= 8 || (aid === 'on' && n >= 6) ? 1 : 0);
export const isBad = role => role === 'killer' || role === 'aid';
export function ntFix(r) {
  r.order = arr(r.order); r.boards = arr(r.boards); r.extra = arr(r.extra); r.ready = r.ready || {}; r.votes = r.votes || {}; r.gone = r.gone || {}; r.log = arr(r.log); r.hands = r.hands || {};
  Object.values(r.hands).forEach(h => { h.r = arr(h.r); h.b = arr(h.b); });
  return r;
}

export function makeNtRound(ids, set = {}, number = 1, t0 = Date.now(), hist = [], mem = null) {
  const S = ntSet(set); const pool = ids.filter(id => id !== mem?.sci); const sci = pick(pool.length ? pool : ids);
  const rest = ids.filter(id => id !== sci); const [killer] = pickBad(rest, 1, hist);
  const others = rest.filter(id => id !== killer); const wit = hasWit(ids.length, S.wit) ? pick(others) : null;
  const aids = pickBad(others.filter(id => id !== wit), aidCount(ids.length, S.aid), hist);
  const roles = {}; ids.forEach(id => { roles[id] = id === sci ? 'sci' : id === killer ? 'killer' : id === wit ? 'wit' : aids.includes(id) ? 'aid' : 'inv'; });
  // ไพ่ไม่ซ้ำกันทั้งโต๊ะ และเลี่ยงไพ่ของเกมที่แล้วเท่าที่คลังพอ
  const deck = (L, old) => { const o = new Set(arr(old)); const all = shuffle(L.map((_, i) => i)); return [...all.filter(i => !o.has(i)), ...all.filter(i => o.has(i))]; };
  const R = deck(RED, mem?.r), B = deck(BLUE, mem?.b); const hands = {};
  ids.forEach((id, k) => { hands[id] = { r: R.slice(k * HAND, k * HAND + HAND), b: B.slice(k * HAND, k * HAND + HAND) }; });
  const boards = MAIN.map((_, k) => ({ b: k * 3 + rint(MAIN[k].v.length), m: -1, n: 1 }));
  return { number, kind: 'nt', roles, sci, killer, wit, order: [...shuffle(rest), sci], hands, boards, extra: shuffle(EXTRA.map((_, i) => 100 + i)).slice(0, S.rounds - 1),
    no: 1, rounds: S.rounds, talkMs: S.talk * 1000, need: S.need, hunt: S.hunt, phase: 'pick', at: t0, until: t0 + PICK_MS, ans: null, ready: null, votes: null, gone: null, log: [], startedAt: t0 };
}
export const ntMem = rd => ({ sci: rd.sci, r: Object.values(rd.hands).flatMap(h => h.r), b: Object.values(rd.hands).flatMap(h => h.b) });

const here = (cur, id) => !!cur.players?.[id]; const live = (cur, id) => here(cur, id) && cur.players[id].online !== false;
export const suspects = r => r.order.filter(id => id !== r.sci);          // คนที่เป็นผู้ต้องสงสัยได้
export const ntVoters = (cur, r = cur.round) => r.order.filter(id => id !== r.sci && !r.gone[id] && here(cur, id));
const solversOf = r => r.order.filter(id => r.roles[id] === 'inv' || r.roles[id] === 'wit');
const shownBoards = r => r.boards.filter(x => r.phase !== 'clue' || x.n < r.no);

const go = (r, phase, now, ms) => { r.phase = phase; r.at = now; r.until = now + ms; r.ready = {}; };
const toClue = (r, now) => go(r, 'clue', now, r.no === 1 ? CLUE_MS : CLUE2_MS);
function toTalk(r, now) { const miss = r.boards.filter(x => x.n === r.no && x.m < 0).length; go(r, 'talk', now, r.talkMs); say(r, `🔬 ผลตรวจรอบ ${r.no} ออกแล้ว${miss ? ` (ตรวจไม่ทัน ${miss} แผ่น)` : ''}`); }
function toVote(r, now) { go(r, 'vote', now, VOTE_MS); r.votes = {}; say(r, '⚖️ หมดเวลาสืบสวน ส่งคำฟ้อง'); }
function afterTalk(r, now) {
  if (r.no >= r.rounds || r.noSci) return toVote(r, now);
  r.no++; r.boards = [...r.boards, { b: r.extra[r.no - 2], m: -1, n: r.no }]; toClue(r, now);
}
function autoPick(r) { if (!r.ans) { const h = r.hands[r.killer]; r.ans = { who: r.killer, r: pick(h.r), b: pick(h.b) }; } }
export const rightAll = (r, v) => !!v && !!r.ans && v.t === r.ans.who && v.r === r.ans.r && v.b === r.ans.b;
function count(cur) {
  const r = cur.round, team = solversOf(r); const solved = team.filter(id => rightAll(r, r.votes[id])); const cast = team.filter(id => !r.gone[id] && here(cur, id));
  return { solved, need: r.need === 'half' ? Math.max(1, Math.ceil(cast.length / 2)) : 1 };
}
export const huntTargets = r => suspects(r).filter(id => id !== r.killer);
// ปิดรับคำฟ้อง: ถ้าฝั่งนักสืบถูก และยังมีทั้งพยานกับฆาตกรในห้อง ฆาตกรได้ชี้ตัวพยาน 1 ครั้ง
function closeVote(cur, now) {
  const r = cur.round, c = count(cur), wit = r.order.find(id => r.roles[id] === 'wit');
  if (r.hunt === 'off' || c.solved.length < c.need || !wit || r.gone[wit] || !here(cur, wit) || r.gone[r.killer] || !here(cur, r.killer)) return finish(cur, now);
  r.caught = c; go(r, 'hunt', now, HUNT_MS); say(r, '⛓️ ฆาตกรโดนจับ! เหลือโอกาสสุดท้าย ชี้ตัวพยานให้ถูก'); return cur;
}
function finish(cur, now, voided, target) {
  const r = cur.round; autoPick(r);
  const { solved, need } = r.caught ? { ...r.caught, solved: arr(r.caught.solved) } : count(cur);   // ล็อกผลไว้ตอนปิดรับคำฟ้อง คนออกทีหลังไม่ทำให้ผลเปลี่ยน
  const hunt = r.caught ? { t: target || null, hit: !!target && r.roles[target] === 'wit' } : null;
  const winner = voided ? 'void' : solved.length >= need && !hunt?.hit ? 'team' : 'killer';
  const points = {}, sc = { ...(cur.scores || {}) };
  Object.keys(cur.players || {}).forEach(id => { const role = r.roles[id]; let p = 0;
    if (winner === 'team' && ['sci', 'wit', 'inv'].includes(role)) p = NT_SCORE.team + (solved.includes(id) ? NT_SCORE.solve : 0);
    if (winner === 'killer' && isBad(role)) p = NT_SCORE[role];
    points[id] = p; sc[id] = (sc[id] || 0) + p; });
  r.phase = 'done'; r.at = now; cur.status = 'result'; cur.scores = sc; cur.result = { type: 'nt', winner, solved, need, points, hunt }; return cur;
}

// ---------- การกระทำ (เรียกใน transaction) ----------
const on = (cur, phase) => cur.status === 'playing' && cur.round?.kind === 'nt' && cur.round.phase === phase;
export function ntPick(cur, me, red, blue, now) {
  if (!on(cur, 'pick')) return; const r = cur.round, h = r.hands[me];
  if (r.killer !== me || !h.r.includes(red) || !h.b.includes(blue)) return;
  r.ans = { who: me, r: red, b: blue }; toClue(r, now); return cur;
}
export function ntMark(cur, me, i, opt) {
  if (!on(cur, 'clue')) return; const r = cur.round, x = r.boards[i];
  if (r.sci !== me || !x || x.n !== r.no || !(opt >= 0 && opt < boardOf(x.b).o.length)) return;
  x.m = opt; return cur;
}
export function ntSend(cur, me, now) {
  if (!on(cur, 'clue')) return; const r = cur.round;
  if (r.sci !== me || r.boards.some(x => x.n === r.no && x.m < 0)) return;
  toTalk(r, now); return cur;
}
const allReady = cur => { const v = ntVoters(cur).filter(id => live(cur, id)); return v.length > 0 && v.every(id => cur.round.ready[id]); };
const allVoted = cur => { const v = ntVoters(cur); return v.length > 0 && v.every(id => cur.round.votes[id]); };
export function ntReady(cur, me, yes, now) {
  if (!on(cur, 'talk') || !ntVoters(cur).includes(me)) return; const r = cur.round;
  if (yes) r.ready[me] = true; else delete r.ready[me];
  if (allReady(cur)) afterTalk(r, now); return cur;
}
export function ntVote(cur, me, t, red, blue, now) {
  if (!on(cur, 'vote')) return; const r = cur.round, h = r.hands[t];
  if (!ntVoters(cur).includes(me) || t === me || !suspects(r).includes(t) || !h.r.includes(red) || !h.b.includes(blue)) return;
  r.votes[me] = { t, r: red, b: blue };
  return allVoted(cur) ? closeVote(cur, now) : cur;
}
export function ntHunt(cur, me, t, now) {
  if (!on(cur, 'hunt')) return; const r = cur.round;
  if (r.killer !== me || !huntTargets(r).includes(t)) return;
  return finish(cur, now, false, t);
}
// คนออกจากห้องถาวร (หลุดชั่วคราวยังอยู่ใน players จึงไม่เข้าเงื่อนไขนี้ กลับมาเล่นต่อได้)
const leavers = cur => Object.keys(cur.round.roles).filter(id => !cur.round.gone[id] && !here(cur, id));
function drop(cur, id, now) {
  const r = cur.round; r.gone[id] = true; delete r.ready[id]; say(r, `🚪 ${id === r.sci ? 'นิติ' : 'ผู้เล่น 1 คน'}ออกจากห้อง ไพ่ยังวางอยู่บนโต๊ะ`);
  if (id === r.killer && r.phase === 'pick') { autoPick(r); toClue(r, now); }   // ไม่ประกาศว่าคนที่ออกคือฆาตกร
  if (id === r.sci && r.phase !== 'vote' && r.phase !== 'hunt' && !r.noSci) {
    const left = r.phase !== 'talk' || r.no < r.rounds; const inv = r.order.filter(x => r.roles[x] === 'inv' && live(cur, x));
    if (left && inv.length >= 2) {   // ยังต้องใช้นิติ → นักสืบคนหนึ่งมารับช่วง
      const nx = pick(inv); r.roles[id] = 'out'; r.roles[nx] = 'sci'; r.sci = nx; r.order = [...r.order.filter(x => x !== nx), nx]; delete r.ready[nx];
      if (r.phase === 'clue') r.until = Math.max(r.until, now + CLUE2_MS);
      say(r, '🔬 มีนิติคนใหม่มารับช่วงคดี');
    } else if (left) {
      r.noSci = true;
      if (!shownBoards(r).some(x => x.m >= 0)) return finish(cur, now, true);   // ยังไม่มีเบาะแสเลย เล่นต่อไม่ได้
      if (r.phase === 'clue') { r.boards = r.boards.filter(x => x.n < r.no); r.no--; toTalk(r, now); }
    }
  }
}
export const ntDue = (cur, now) => cur?.round?.kind === 'nt' && cur.status === 'playing' && (now >= cur.round.until || leavers(cur).length > 0);
export function ntTick(cur, now) {
  const r = cur.round; if (r?.kind !== 'nt' || cur.status !== 'playing') return; ntFix(r);
  const L = leavers(cur);
  if (L.length) {
    for (const id of L) if (drop(cur, id, now)) return cur;
    if (r.phase === 'hunt') return r.gone[r.killer] ? finish(cur, now) : cur;   // ฆาตกรหนีออกจากห้อง = หมดสิทธิ์ชี้
    if (!solversOf(r).some(id => here(cur, id))) return finish(cur, now);
    if (r.phase === 'vote' && allVoted(cur)) return closeVote(cur, now);
    if (r.phase === 'talk' && allReady(cur)) afterTalk(r, now);
    return cur;
  }
  if (now >= r.until) return ntForce(cur, now);
}
export function ntForce(cur, now) {
  const r = cur.round; if (r?.kind !== 'nt' || cur.status !== 'playing') return; ntFix(r);
  if (r.phase === 'pick') { autoPick(r); toClue(r, now); }
  else if (r.phase === 'clue') toTalk(r, now);
  else if (r.phase === 'talk') afterTalk(r, now);
  else if (r.phase === 'vote') return closeVote(cur, now);
  else if (r.phase === 'hunt') return finish(cur, now);
  return cur;
}
// สิ่งที่ "ฉัน" มีสิทธิ์รู้ — หน้าจอต้องอ่านความลับผ่านตัวนี้เท่านั้น
export function ntSecret(r, me) {
  const role = r.roles[me]; if (r.phase === 'hunt') return { role, ans: r.ans, killer: r.killer };   // โดนจับแล้ว คดีเปิดเผย แต่ยังไม่บอกว่าใครเป็นพยาน/ผู้สมรู้
  return { role, ans: role === 'sci' || isBad(role) ? r.ans : null, killer: ['sci', 'killer', 'aid', 'wit'].includes(role) ? r.killer : null };
}
const ntAids = r => Object.values(r.roles).filter(x => x === 'aid').length;
// จำนวนแต่ละบทบาทเป็นข้อมูลเปิดเผย (รู้ว่ามีกี่คน ไม่รู้ว่าใคร)
export const ntCast = r => ['killer', 'aid', 'wit', 'inv'].map(k => [k, Object.values(r.roles).filter(x => x === k).length]).filter(x => x[1]).map(([k, n]) => `${NT_ROLES[k].e} ${NT_ROLES[k].n} ${n}`).join(' • ');

// ---------- ชิ้นส่วนหน้าจอ ----------
const SUIT = { r: { L: RED, n: 'หลักฐาน' }, b: { L: BLUE, n: 'อาวุธ' } };
function EvCard({ k, i, big, onClick, sel, note, hit, label }) {
  const c = SUIT[k].L[i]; const T = onClick ? 'button' : 'div';
  return <T {...(onClick ? { type: 'button', onClick, 'aria-pressed': sel != null ? !!sel : undefined } : {})} title={c.n} className={`nt-card ${k}${big ? ' big' : ''}${sel ? ' sel' : ''}${note ? ' n' + note : ''}${hit ? ' hit' : ''}`}>
    <Icon s={c.s} c={c.c} size={big ? 54 : 28} /><span>{label && <small>{label}</small>}{c.n}</span>{note === 1 && <i>?</i>}{note === 2 && <i>✕</i>}</T>;
}
function Board({ x, onPick, wait, fresh }) {
  const q = boardOf(x.b); const none = !wait && x.m < 0 && !onPick;
  return <div className={'nt-board' + (fresh ? ' fresh' : '') + (wait ? ' wait' : '') + (x.b >= 100 ? ' ex' : '')}>
    <h5><span>{q.e}</span> {q.t}{none && <em>ตรวจไม่ทัน</em>}</h5>
    <div>{q.o.map((o, i) => { const s = !wait && x.m === i; return onPick ? <button key={i} type="button" className={s ? 'on' : ''} aria-pressed={s} onClick={() => onPick(i)}>{o}</button> : <span key={i} className={s ? 'on' : ''}>{o}</span>; })}</div>
  </div>;
}
const Truth = ({ ans, nameOf, av }) => <div className="nt-truth"><div className="nt-who"><Avatar id={ans.who} av={av} size={54} /><span><small>ฆาตกร</small><b>{nameOf(ans.who)}</b></span></div><EvCard k="r" i={ans.r} big label="หลักฐาน" /><EvCard k="b" i={ans.b} big label="อาวุธ" /></div>;
const readNotes = k => { try { return JSON.parse(sessionStorage.getItem(k)) || {}; } catch { return {}; } };

// ---------- หน้าจอหลัก ----------
export function NtGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow }) {
  const r = ntFix({ ...room.round, hands: JSON.parse(JSON.stringify(room.round.hands || {})), gone: { ...(room.round.gone || {}) } }); const view = { ...room, round: r }; const res = room.status === 'result' && room.result;
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'nt') return; ntFix(c.round); return f(c); }).then(x => x.committed).catch(() => false);
  const secs = ms => Math.max(0, Math.ceil(ms / 1000)); const left = secs(r.until - srvNow), total = Math.round((r.until - r.at) / 1000);
  const due = !res && ntDue(view, srvNow);
  useEffect(() => { if (due) tx(c => ntTick(c, srvNow)); }, [due, r.phase, r.no, due ? Math.floor(srvNow / 3000) : 0]);
  const my = ntSecret(r, myId); const isSci = r.sci === myId && !res, isKiller = my.role === 'killer', inGame = !!r.roles[myId] && !r.gone[myId]; const voter = ntVoters(view).includes(myId);
  const [show, setShow] = useState(false); const [red, setRed] = useState(null); const [blue, setBlue] = useState(null); const [who, setWho] = useState(null); const [edit, setEdit] = useState(false);
  const nk = `nt-${roomCode}-${r.startedAt}`; const [notes, setNotes] = useState(() => readNotes(nk));
  useEffect(() => { setNotes(readNotes(nk)); setShow(false); }, [nk]);
  useEffect(() => { setRed(null); setBlue(null); setWho(null); setEdit(false); if (r.phase === 'talk' && !res) sfx(sound, 'reveal'); if ((r.phase === 'pick' && isKiller) || (r.phase === 'clue' && isSci) || (r.phase === 'vote' && voter) || (r.phase === 'hunt' && isKiller)) sfx(sound, 'yourTurn'); }, [r.phase, r.no, isSci]);
  const note = key => { sfx(sound, 'select'); setNotes(n => { const m = { ...n, [key]: ((n[key] || 0) + 1) % 3 }; try { sessionStorage.setItem(nk, JSON.stringify(m)); } catch { /* ignore */ } return m; }); };
  const roleTag = id => { const x = NT_ROLES[r.roles[id]]; return x ? <span className={'tag ' + (isBad(r.roles[id]) ? 'bad' : 'good')}>{x.e} {x.n}</span> : <span className="tag">🔬 นิติคนก่อน</span>; };

  if (res) {
    const W = res.winner, solved = arr(res.solved), good = ['sci', 'wit', 'inv'].includes(my.role); const win = (W === 'team' && good) || (W === 'killer' && isBad(my.role));
    const line = [...r.order.filter(id => id !== r.sci && r.roles[id] !== 'out')].sort((a, b) => rightAll(r, r.votes[b]) - rightAll(r, r.votes[a]));
    return <div className="nt-game nt-result">
      <div className="nt-res-l">
        <Outcome art={W === 'void' ? 'cross' : win ? 'win' : 'lose'} tone={win ? 'good' : ''} title={res.hunt?.hit ? '🎯 ฆาตกรพลิกชนะ!' : W === 'team' ? '🕵️ ฝั่งนักสืบไขคดีได้!' : W === 'killer' ? '🔪 ฆาตกรลอยนวล!' : '📁 คดีถูกพับ'}>
          {res.hunt?.hit ? `โดนจับแล้วแต่ชี้ตัวพยานถูก: ${nameOf(res.hunt.t)}` : W === 'team' ? `ฟ้องถูกครบ 3 ข้อ ${solved.length} คน${res.need > 1 ? ` (ต้องการ ${res.need})` : ''}${res.hunt ? (res.hunt.t ? ` • ฆาตกรชี้ ${nameOf(res.hunt.t)} ว่าเป็นพยาน แต่ผิด` : ' • ฆาตกรไม่ได้ชี้ตัวพยาน') : ''}` : W === 'killer' ? (solved.length ? `ฟ้องถูกครบแค่ ${solved.length} จากที่ต้องการ ${res.need} คน` : 'ไม่มีใครฟ้องถูกครบทั้ง 3 ข้อ') : 'นิติออกจากห้องก่อนมีผลตรวจ และคนไม่พอรับช่วง รอบนี้ไม่มีใครได้แต้ม'}</Outcome>
        <NtScene mode={W === 'team' ? 'caught' : W === 'killer' ? 'escape' : 'crime'} killer={av(r.killer)} sci={av(r.sci)} />
        <SecH icon="🏅">ตารางคะแนนสะสม</SecH><Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
        {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเปิดคดีใหม่</button> : <div className="waiting">รอหัวหน้าห้องเปิดคดีใหม่…</div>}
      </div>
      <div className="nt-res-r">
        <SecH icon="📂">ความจริงของคดี</SecH><Truth ans={r.ans} nameOf={nameOf} av={av} />
        <SecH icon="⚖️">ใครฟ้องว่าอะไร</SecH>
        <div className="nt-votes">{line.map(id => { const v = r.votes[id]; const ok = (a, b) => <i className={a === b ? 'ok' : 'no'}>{a === b ? '✓' : '✕'}</i>;
          return <div key={id} className={rightAll(r, v) ? 'all' : ''}><span className="nt-vn"><Avatar id={id} av={av} size={30} /><b>{nameOf(id)}</b>{roleTag(id)}</span>
            {v ? <><span>{ok(v.t, r.ans.who)}{nameOf(v.t)}</span><span className="r">{ok(v.r, r.ans.r)}{RED[v.r].n}</span><span className="b">{ok(v.b, r.ans.b)}{BLUE[v.b].n}</span></> : <span className="none">ไม่ได้ส่งคำฟ้อง</span>}</div>; })}
          <div><span className="nt-vn"><Avatar id={r.sci} av={av} size={30} /><b>{nameOf(r.sci)}</b>{roleTag(r.sci)}</span><span className="none">ใบ้ผ่านผลตรวจ</span></div></div>
        <SecH icon="🔬">ผลตรวจทั้งหมด</SecH><ul className="nt-recap">{r.boards.map((x, i) => { const q = boardOf(x.b); return <li key={i}><small>{q.e} {q.t}</small><b>{x.m < 0 ? '—' : q.o[x.m]}</b></li>; })}</ul>
      </div>
    </div>;
  }

  const cur = r.boards.filter(x => x.n === r.no), filled = cur.filter(x => x.m >= 0).length; const V = r.votes[myId]; const waitV = ntVoters(view), liveV = waitV.filter(id => live(view, id));
  const seatN = r.order.length; const mark = i => o => { sfx(sound, 'select'); tx(c => ntMark(c, myId, i, o)); };
  const send = () => { sfx(sound, 'confirm'); tx(c => ntSend(c, myId, srvNow)); };
  const kick = `รอบเบาะแส ${r.no}/${r.rounds}`;
  const ring = <div className="nt-aside">{r.phase === 'talk' && voter && <div className="nt-ready"><button type="button" className={r.ready[myId] ? 'secondary' : 'primary'} onClick={() => { sfx(sound, 'select'); tx(c => ntReady(c, myId, !r.ready[myId], srvNow)); }}>{r.ready[myId] ? '↩️ ขอคุยต่อ' : r.no >= r.rounds || r.noSci ? '✋ พร้อมส่งคำฟ้อง' : '✋ ขอเบาะแสถัดไป'}</button><span>พร้อมแล้ว {liveV.filter(id => r.ready[id]).length}/{liveV.length} ครบแล้วไปต่อ</span></div>}<TimerRing secs={left} total={total} size={58} /></div>;
  const P = {
    pick: { art: 'dagger', me: isKiller, k: '🌙 เกิดเหตุฆาตกรรม', t: isKiller && show ? 'เลือกหลักฐานกับอาวุธของคุณ' : 'ฆาตกรกำลังลงมือเงียบ ๆ…', s: `อ่านไพ่ของทุกคนไว้ก่อน • ในวงนี้: ${ntCast(r)}` },
    clue: { art: 'magnifier', me: isSci, k: '🔬 ' + kick, t: isSci ? `เลือกผลตรวจให้ครบ (${filled}/${cur.length})` : `${nameOf(r.sci)} กำลังตรวจศพ… ${filled}/${cur.length}`, s: isSci ? 'เลือกแผ่นละ 1 ช่องที่ใกล้ความจริงที่สุด ห้ามพูดใบ้' : 'นิติพูดไม่ได้ ใบ้ได้แค่บนกระดานผลตรวจ' },
    talk: { art: 'bubble', me: false, k: '💬 สืบสวน • ' + kick, t: isSci ? 'เงียบไว้ ปล่อยให้นักสืบคิด' : 'คุยกัน! ใคร ใช้อะไร ทิ้งอะไรไว้?', s: isSci ? 'ห้ามพูด พยักหน้า หรือทำหน้าใบ้' : 'ทุกคนโกหกได้ ยกเว้นนิติ • คลิกไพ่เพื่อจด: ? สงสัย → ✕ ตัดทิ้ง' },
    vote: { art: 'gavel', me: voter && !V, k: '⚖️ คำฟ้อง', t: !voter ? 'รอทุกคนส่งคำฟ้อง' : V ? 'ปิดผนึกแล้ว รอคนอื่น' : 'ฟ้องใคร? ต้องถูกครบ 3 ข้อ', s: `ฆาตกร + หลักฐาน + อาวุธ • ${r.need === 'half' ? 'ต้องมีคนฟ้องถูกอย่างน้อยครึ่งหนึ่งของฝั่งนักสืบ' : 'ถูกครบแค่ 1 คนก็ชนะ'}` },
    hunt: { art: 'dagger', me: isKiller, k: '⛓️ โดนจับแล้ว แต่ยังไม่จบ', t: isKiller ? 'ชี้ตัวพยานให้ถูก แล้วพลิกชนะ!' : 'ฆาตกรกำลังหาว่าใครเป็นพยาน…', s: isKiller ? 'มีโอกาสเดียว ชี้ผิดหรือหมดเวลา = แพ้' : 'ทำหน้านิ่งไว้ทุกคน อย่าบอกว่าใครเป็นพยาน' },
  }[r.phase];
  const roleText = { sci: 'คุณรู้ความจริงทั้งหมด ใบ้ได้แค่บนกระดาน', killer: my.ans ? <>คดีของคุณ: <b className="tr">{RED[my.ans.r].n}</b> + <b className="tb">{BLUE[my.ans.b].n}</b></> : 'เลือกไพ่ แล้วเนียนให้รอด', aid: <>ฆาตกรคือ <b>{my.killer && nameOf(my.killer)}</b>{my.ans ? <> ใช้ <b className="tr">{RED[my.ans.r].n}</b> + <b className="tb">{BLUE[my.ans.b].n}</b></> : ' (กำลังเลือกไพ่)'} ช่วยให้รอด เขาไม่รู้ว่าคุณอยู่ข้างเดียวกัน</>, wit: <>ฆาตกรคือ <b>{my.killer && nameOf(my.killer)}</b> แต่คุณไม่รู้ว่าไพ่ใบไหน อย่าให้ฆาตกรจับได้</>, inv: 'หาฆาตกร หลักฐาน และอาวุธให้ครบ' }[my.role];

  return <div className={'nt-game' + (seatN > 8 ? ' many' : seatN > 6 ? ' mid' : '')} style={{ '--cols': seatN > 10 ? 6 : seatN > 8 ? 5 : seatN > 6 ? 4 : seatN > 4 ? 3 : 2 }}>
    <div className="nt-top">
      <Phase art={P.art} tone={P.me ? 'me' : ''} kicker={P.k} title={P.t} size={58} aside={ring}>{P.s}</Phase>
      {isSci && r.ans ? <div className="nt-role open sci"><span className="nt-re">🔬</span><div><small>คุณคือนิติ • ความจริงของคดี</small><b>{nameOf(r.ans.who)}</b><span><b className="tr">{RED[r.ans.r].n}</b> + <b className="tb">{BLUE[r.ans.b].n}</b></span></div></div>
        : inGame && <button type="button" className={'nt-role' + (show ? ' open' : '')} aria-expanded={show} onClick={() => { sfx(sound, 'flip'); setShow(s => !s); }}><span className="nt-re">{show ? NT_ROLES[my.role]?.e : '🙈'}</span><div>{show ? <><small>คุณคือ</small><b>{NT_ROLES[my.role]?.n}</b><span>{roleText}</span></> : <><b>ดูบทบาทของฉัน</b><span>เปิดดูคนเดียว กดอีกครั้งเพื่อซ่อน</span></>}</div></button>}
    </div>

    {r.phase === 'pick' && <NtScene mode="crime" slim />}
    {r.phase === 'hunt' && <div className="nt-hunt"><NtScene mode="caught" slim killer={av(r.killer)} sci={av(r.sci)} /><Truth ans={r.ans} nameOf={nameOf} av={av} /></div>}
    {r.phase !== 'pick' && r.phase !== 'hunt' && <section className="nt-boards" style={{ '--bn': r.boards.length }}>{r.boards.map((x, i) => { const now = r.phase === 'clue' && x.n === r.no; return <Board key={i} x={x} wait={now && !isSci} fresh={x.n === r.no} onPick={now && isSci ? mark(i) : null} />; })}</section>}
    {r.phase === 'clue' && isSci && <button type="button" className="primary nt-send" disabled={filled < cur.length} onClick={send}>📋 ส่งผลตรวจ ({filled}/{cur.length})</button>}
    {r.phase === 'vote' && <WhoDone ids={waitV} done={id => !!r.votes[id]} av={av} nameOf={nameOf} label="⚖️ ส่งคำฟ้องแล้ว" />}
    {r.phase === 'vote' && V && <div className="nt-myv"><span>คำฟ้องของคุณ: <b>{nameOf(V.t)}</b> • <b className="tr">{RED[V.r].n}</b> • <b className="tb">{BLUE[V.b].n}</b></span><button type="button" className="link-btn" onClick={() => { setWho(V.t); setRed(V.r); setBlue(V.b); setEdit(true); }}>แก้คำฟ้อง</button></div>}

    <section className="nt-seats">{r.order.map(id => { const h = r.hands[id], sci = id === r.sci; const known = (isSci || r.phase === 'hunt') && r.ans?.who === id;
      return <article key={id} className={'nt-seat' + (sci ? ' sci' : '') + (id === myId ? ' mine' : '') + (known ? ' known' : '')}>
        <header><Avatar id={id} av={av} size={30} /><b>{nameOf(id)}{id === myId && <em> (คุณ)</em>}</b>{sci ? <span className="tag">🔬 นิติ</span> : r.gone[id] ? <span className="tag">ออกแล้ว</span> : room.players?.[id]?.online === false ? <span className="tag">หลุด</span> : null}</header>
        {['r', 'b'].map(k => <div key={k} className="nt-col">{h[k].map(i => <EvCard key={i} k={k} i={i} note={notes[k + i]} hit={known && r.ans[k] === i} onClick={sci ? undefined : () => note(k + i)} />)}</div>)}
      </article>; })}</section>

    {/* ฆาตกรเลือกคู่ไพ่ */}
    <ActionSheet open={r.phase === 'pick' && isKiller && !r.ans} k={'k' + r.startedAt} icon="🔪" title="คุณคือฆาตกร! เลือกไพ่ของคดี" sub={`แดง 1 ใบ น้ำเงิน 1 ใบ จากไพ่ของคุณ • หมดเวลาระบบสุ่มให้${ntAids(r) ? ` • มีผู้สมรู้ร่วมคิด ${ntAids(r)} คนคอยช่วย แต่คุณไม่รู้ว่าใคร` : ''}`} secs={left} total={PICK_MS / 1000}>
      <div className="nt-pick"><h5>🔴 หลักฐาน</h5><div>{my.role === 'killer' && r.hands[myId].r.map(i => <EvCard key={i} k="r" i={i} big sel={red === i} onClick={() => { sfx(sound, 'select'); setRed(i); }} />)}</div>
        <h5>🔵 อาวุธ</h5><div>{my.role === 'killer' && r.hands[myId].b.map(i => <EvCard key={i} k="b" i={i} big sel={blue === i} onClick={() => { sfx(sound, 'select'); setBlue(i); }} />)}</div></div>
      <button type="button" className="primary wide" disabled={red == null || blue == null} onClick={() => { sfx(sound, 'confirm'); tx(c => ntPick(c, myId, red, blue, srvNow)); }}>🔪 ลงมือ</button>
    </ActionSheet>
    {/* นิติเลือกผลตรวจ */}
    <ActionSheet open={r.phase === 'clue' && isSci} k={'c' + r.no} icon="🔬" title={r.no === 1 ? 'คุณคือนิติ! ใบ้ผ่านผลตรวจ' : `ผลตรวจเพิ่ม รอบ ${r.no}`} sub="เลือกแผ่นละ 1 ช่องให้ชี้ไปที่ไพ่จริง • ย่อหน้าต่างเพื่อดูไพ่คนอื่นได้" secs={left} total={total}>
      {isSci && r.ans && <Truth ans={r.ans} nameOf={nameOf} av={av} />}
      <div className="nt-boards sheet">{r.boards.map((x, i) => x.n === r.no && <Board key={i} x={x} onPick={mark(i)} />)}</div>
      <button type="button" className="primary wide" disabled={filled < cur.length} onClick={send}>📋 ส่งผลตรวจ ({filled}/{cur.length})</button>
    </ActionSheet>
    {/* คำฟ้อง: ทุกคนยกเว้นนิติเห็นหน้าเดียวกัน ฆาตกรจึงไม่เด่น */}
    <ActionSheet open={r.phase === 'vote' && voter && (!V || edit)} k={'v' + r.startedAt + edit} icon="⚖️" title="ส่งคำฟ้องปิดผนึก" sub="เลือกคน แล้วเลือกไพ่ของเขา แดง 1 น้ำเงิน 1 • ไม่มีใครเห็นจนกว่าจะเฉลย" secs={left} total={total}>
      <PlayerGrid small ids={suspects(r).filter(id => id !== myId)} av={av} nameOf={nameOf} selected={who} onPick={t => { sfx(sound, 'select'); if (t !== who) { setRed(null); setBlue(null); } setWho(t); }} />
      {who ? <div className="nt-pick vote">{['r', 'b'].map(k => <React.Fragment key={k}><h5>{k === 'r' ? '🔴 หลักฐาน' : '🔵 อาวุธ'}</h5><div>{r.hands[who][k].map(i => <EvCard key={i} k={k} i={i} note={notes[k + i]} sel={(k === 'r' ? red : blue) === i} onClick={() => { sfx(sound, 'select'); (k === 'r' ? setRed : setBlue)(i); }} />)}</div></React.Fragment>)}</div> : <p className="hint">เลือกคนที่คุณคิดว่าเป็นฆาตกรก่อน</p>}
      <button type="button" className="primary wide" disabled={!who || red == null || blue == null} onClick={() => { sfx(sound, 'vote'); setEdit(false); tx(c => ntVote(c, myId, who, red, blue, srvNow)); }}>⚖️ ปิดผนึกคำฟ้อง</button>
      {edit && <button type="button" className="secondary wide" onClick={() => setEdit(false)}>ใช้คำฟ้องเดิม</button>}
    </ActionSheet>

    {/* ฆาตกรที่โดนจับชี้ตัวพยาน */}
    <ActionSheet open={r.phase === 'hunt' && isKiller} k={'h' + r.startedAt} icon="🎯" title="โดนจับแล้ว! ใครคือพยาน?" sub="ชี้ถูก = พลิกชนะ • ชี้ผิดหรือหมดเวลา = แพ้" secs={left} total={total}>
      <PlayerGrid small ids={huntTargets(r)} av={av} nameOf={nameOf} selected={who} onPick={t => { sfx(sound, 'select'); setWho(t); }} />
      <button type="button" className="primary wide" disabled={!who} onClick={() => { sfx(sound, 'confirm'); tx(c => ntHunt(c, myId, who, srvNow)); }}>🎯 {who ? `ชี้ ${nameOf(who)}` : 'เลือก 1 คน'}</button>
    </ActionSheet>

    <div className="nt-foot"><ul className="head-log"><li>👥 ในวงนี้: {ntCast(r)}</li>{[...r.log].reverse().slice(0, 2).map((e, i) => <li key={i}>{e.text}</li>)}</ul>
      {isHost && <HostBar><button className="secondary" onClick={() => { const at = r.at; if (confirm({ pick: 'สุ่มไพ่แทนฆาตกรเลย?', clue: 'ส่งผลตรวจเท่าที่นิติเลือกไว้เลย?', talk: 'จบช่วงคุยเลย?', vote: 'ปิดรับคำฟ้องเลย? (คนที่ยังไม่ส่งไม่นับ)', hunt: 'เฉลยเลย? (ฆาตกรหมดสิทธิ์ชี้)' }[r.phase])) tx(c => (c.round.at === at ? ntForce(c, srvNow) : undefined)); }}>{{ pick: '⏩ สุ่มแทนฆาตกร', clue: '⏩ ส่งผลตรวจเลย', talk: '⏩ จบช่วงคุย', vote: '⏩ ปิดรับคำฟ้อง', hunt: '⏩ เฉลยเลย' }[r.phase]}</button></HostBar>}</div>
  </div>;
}

// ---------- ห้องรอ ----------
export function NtLobby({ db, roomCode, room, isHost, n }) {
  const raw = room.settings?.nt || {}, S = ntSet(raw);
  const save = p => runTransaction(ref(db, `rooms/${roomCode}/settings/nt`), c => ({ ...(c || {}), ...p })).catch(() => {});
  const Sel = ({ l, k, v, o }) => <label>{l}<select value={v} disabled={!isHost} onChange={e => save({ [k]: e.target.value })}>{o.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select></label>;
  return <><NtScene mode="crime" slim /><div className="nt-lobby">
    {Sel({ l: '🔬 รอบเบาะแส', k: 'rounds', v: S.rounds, o: [[1, '1 รอบ (เร็ว)'], [2, '2 รอบ'], [3, '3 รอบ (ปกติ)'], [4, '4 รอบ (ง่ายขึ้น)']] })}
    {Sel({ l: '💬 เวลาคุยต่อรอบ', k: 'talk', v: S.talk, o: [[60, '1 นาที'], [120, '2 นาที'], [180, '3 นาที (ปกติ)'], [300, '5 นาที'], [480, '8 นาที']] })}
    {Sel({ l: `👀 พยาน (ตอนนี้: ${hasWit(n, S.wit) ? 'มี' : 'ไม่มี'})`, k: 'wit', v: S.wit, o: [['auto', 'อัตโนมัติ (6 คนขึ้นไป)'], ['on', 'มี (5 คนขึ้นไป)'], ['off', 'ไม่มี']] })}
    {Sel({ l: `🤝 ผู้สมรู้ร่วมคิด (ตอนนี้: ${aidCount(n, S.aid) || 'ไม่มี'})`, k: 'aid', v: S.aid, o: [['auto', 'อัตโนมัติ (8+ คน = 1, 11+ คน = 2)'], ['on', 'มี (เริ่มที่ 6 คน)'], ['off', 'ไม่มี']] })}
    {Sel({ l: '⚖️ นักสืบชนะเมื่อฟ้องถูกครบ', k: 'need', v: S.need, o: [['one', 'อย่างน้อย 1 คน (ปกติ)'], ['half', 'ครึ่งหนึ่งขึ้นไป (ยาก)']] })}
    {Sel({ l: '🎯 ฆาตกรชี้ตัวพยานหลังโดนจับ', k: 'hunt', v: S.hunt, o: [['on', 'มี ชี้ถูกพลิกชนะ (ปกติ)'], ['off', 'ไม่มี']] })}
  </div></>;
}
