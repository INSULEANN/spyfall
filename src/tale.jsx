// เกม นิทานอีสัส (type `tale`)
//   แบ่ง 2 ทีม (ฟ้า/ส้ม) • เรื่องหนึ่ง: ทีมหนึ่งเป็นฝั่งดี (พาตัวเอกไปถึงเป้าหมาย) อีกทีมเป็นฝั่งร้าย (สร้างปัญหา)
//   ผลัดกันตา: ร้ายพิมพ์ปัญหา → AI ตัดสิน → ดีพิมพ์ว่าตัวเอกทำอะไร → AI ตัดสิน … ในทีมผลัดกันพิมพ์ทีละคน
//   AI ปฏิเสธได้ถ้าไม่สมเหตุสมผล (พิมพ์ใหม่ได้จนหมดเวลา) • ภาพประกอบทุกตาจาก ComfyUI ในคอมหัวหน้าห้อง
//   ฝั่งดีชนะ: ผ่านครบ 5 ด่าน • ฝั่งร้ายชนะ: หัวใจตัวเอกหมด หรือหมดจำนวนตา
//   ตั้งค่าสลับบท: จบเรื่องแรกแล้วสลับฝั่งเล่นเรื่องที่ 2 หรือเรื่องเดียวจบ
// งาน AI ทั้งหมด (แต่งเรื่อง/ตัดสิน/วาดภาพ) ทำในเบราว์เซอร์ของหัวหน้าห้อง
import React, { useEffect, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw, Shuffle } from 'lucide-react';
import { play as sfx } from './sfx.js';
import { shuffle } from './rand.js';
import { Avatar, Outcome, Leaderboard, HostBar, SecH, TimerRing, ActionSheet } from './ui.jsx';
import { makePremise, judge, picPrompt, STAGES, HEARTS } from './tale/ai.js';
import { comfyOk, genPic, savePic, loadPic, seedOf } from './ai/comfy.js';
import './tale.css';

export const TALE_MIN = 2, TALE_MAX = 12;
export const TALE_SCORE = { win: 2 };
export const TALE_DEF = { secs: 60, swap: true, pairs: 10 };
export const TEAMS = { a: { n: 'ทีมฟ้า', e: '🔵', c: 'a' }, b: { n: 'ทีมส้ม', e: '🟠', c: 'b' } };
const SIDE = { good: { n: 'ฝั่งดี', e: '😇' }, bad: { n: 'ฝั่งร้าย', e: '😈' } };
const JOB_STALE = 60000, END_MS = 20000, MIN_RETRY = 30000;
const other = t => (t === 'a' ? 'b' : 'a');
const rid = () => Math.random().toString(36).slice(2, 9);

const clampSet = (s = {}) => ({
  secs: s.secs === 0 ? 0 : Math.max(30, Math.min(180, +s.secs || TALE_DEF.secs)),
  swap: s.swap !== false,
  pairs: Math.max(6, Math.min(15, +s.pairs || TALE_DEF.pairs)),
});
const fix = r => { r.team = r.team || {}; r.ptr = r.ptr || {}; r.log = r.log || []; r.pts = r.pts || {}; r.wins = r.wins || []; r.gone = r.gone || {}; return r; };

// แบ่งทีม: ใช้ที่หัวหน้าห้องจัดไว้ (settings.team) คนที่ยังไม่มีทีมเติมให้ทีมที่น้อยกว่า และห้ามมีทีมว่าง
export function balanceTeams(ids, pre = {}) {
  const t = {}; ids.forEach(id => { if (pre[id] === 'a' || pre[id] === 'b') t[id] = pre[id]; });
  shuffle(ids.filter(id => !t[id])).forEach(id => { const na = ids.filter(x => t[x] === 'a').length, nb = ids.filter(x => t[x] === 'b').length; t[id] = na <= nb ? 'a' : 'b'; });
  for (const k of ['a', 'b']) if (ids.length > 1 && !ids.some(id => t[id] === k)) { const from = shuffle(ids.filter(id => t[id] === other(k)))[0]; t[from] = k; }
  return t;
}
export const membersOf = (r, team) => Object.keys(r.team).filter(id => r.team[id] === team && !r.gone[id]);
export const sideTeam = (r, side) => (side === 'good' ? r.good : other(r.good));
export const sideOf = (r, id) => (r.team[id] === r.good ? 'good' : r.team[id] ? 'bad' : null);

export function makeTaleRound(ids, set = {}, number = 1, t0 = Date.now()) {
  const S = clampSet(set);
  const r = { number, kind: 'tale', set: S, team: balanceTeams(ids, set.team || {}), good: Math.random() < 0.5 ? 'a' : 'b', story: 1, nStories: S.swap ? 2 : 1, ptr: {}, pts: {}, wins: [], gone: {}, startedAt: t0 };
  newStory(r, t0); return r;
}
function newStory(r, now) {
  r.premise = null; r.hearts = HEARTS; r.stage = 0; r.pair = 0; r.log = []; r.pend = null; r.rej = null; r.winner = null; r.trouble = false;
  r.phase = 'gen'; r.at = now; r.until = 0; r.writer = null; r.job = { id: rid(), kind: 'gen', at: now };
}
function startTurn(r, side, now) {
  const team = sideTeam(r, side); const m = membersOf(r, team);
  if (!m.length) { endStory(r, side === 'good' ? 'bad' : 'good', now, 'gone'); return; }
  const k = (r.ptr[team] || 0) % m.length; r.writer = m[k]; r.ptr = { ...r.ptr, [team]: k + 1 };
  if (side === 'bad') r.pair = (r.pair || 0) + 1;
  r.phase = side; r.at = now; r.until = r.set.secs ? now + r.set.secs * 1000 : 0; r.pend = null; r.job = null;
}
function endStory(r, winSide, now, why) {
  const team = sideTeam(r, winSide);
  r.winner = winSide; r.why = why; r.wins = [...r.wins, { story: r.story, side: winSide, team, title: r.premise?.title || '' }];
  Object.keys(r.team).filter(id => r.team[id] === team).forEach(id => { r.pts[id] = (r.pts[id] || 0) + TALE_SCORE.win; });
  r.phase = 'end'; r.at = now; r.until = now + END_MS; r.job = null; r.pend = null;
}
// ใส่ผลของตานี้ลงเรื่อง แล้วไปตาถัดไป / จบเรื่อง
function apply(r, side, who, text, out, now) {
  const e = { side, who: who || null, text: text || null, res: out.result || null, dmg: out.dmg || 0, solved: side === 'good' ? !!out.solved : null, pic: null, picP: out.pic || null, t: now };
  if (out.auto) e.auto = out.auto;
  r.log = [...r.log, e].slice(-40);
  r.hearts = Math.max(0, r.hearts - (out.dmg || 0));
  if (side === 'bad') r.trouble = true;
  // ตาฝั่งดีจบ = เรื่องเดินต่อเสมอ (แก้ได้ = ผ่านสบาย ๆ • แก้ไม่ได้ = ผ่านไปแบบเจ็บตัว) กันเรื่องวนอยู่ที่เดิม
  if (side === 'good') { r.stage = Math.min(STAGES, r.stage + 1); r.trouble = false; }
  r.rej = null;
  if (r.stage >= STAGES) return endStory(r, 'good', now, 'goal');
  if (r.hearts <= 0) return endStory(r, 'bad', now, 'hearts');
  if (side === 'bad') return startTurn(r, 'good', now);
  if (r.pair >= r.set.pairs) return endStory(r, 'bad', now, 'turns');
  return startTurn(r, 'bad', now);
}

// ---------- การกระทำ (เรียกใน transaction) ----------
const R = cur => (cur?.round && cur.status === 'playing' && cur.round.kind === 'tale' ? fix(cur.round) : null);
export function taleSubmit(cur, me, text, now) {
  const r = R(cur); if (!r || (r.phase !== 'good' && r.phase !== 'bad') || r.writer !== me) return;
  const t = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 200); if (t.length < 2) return;
  r.pend = { side: r.phase, who: me, text: t, left: r.until ? Math.max(0, r.until - now) : 0 };
  r.phase = 'judge'; r.at = now; r.job = { id: rid(), kind: 'judge', at: now }; return cur;
}
// ผลจาก AI (หัวหน้าห้องเรียก) — jid ต้องตรงกับงานที่ค้างอยู่
export function taleGen(cur, jid, premise, now) {
  const r = R(cur); if (!r || r.phase !== 'gen' || r.job?.id !== jid) return;
  r.premise = premise; r.log = [{ side: 'sys', res: premise.intro, picP: `The hero at the start of the journey: ${premise.intro}`, pic: null, t: now }];
  startTurn(r, 'bad', now); return cur;
}
export function taleJudged(cur, jid, out, now) {
  const r = R(cur); if (!r || r.phase !== 'judge' || r.job?.id !== jid || !r.pend) return;
  const p = r.pend;
  if (!out.ok) { // ไม่ผ่าน: กลับไปให้คนเดิมพิมพ์ใหม่ เวลาเดินต่อจากที่เหลือ (อย่างน้อย 30 วิ ไม่ให้โดนตีตกแล้วหมดเวลาเสียหัวใจฟรี)
    r.rej = { side: p.side, who: p.who, text: p.text, reason: out.reason, t: now };
    r.phase = p.side; r.at = now; r.until = r.set.secs ? now + Math.max(p.left, MIN_RETRY) : 0; r.pend = null; r.job = null; return cur;
  }
  apply(r, p.side, p.who, p.text, out, now); return cur;
}
export function talePic(cur, t, key) {
  const r = R(cur) || (cur?.round?.kind === 'tale' ? fix(cur.round) : null); if (!r) return;
  const i = r.log.findIndex(e => e.t === t); if (i < 0 || r.log[i].pic) return;
  r.log = r.log.map((e, k) => (k === i ? { ...e, pic: key || 'x' } : e)); return cur;
}
// หมดเวลาพิมพ์
function timeout(r, now) {
  if (r.phase === 'bad') { // ฝั่งร้ายคิดไม่ทัน → ตัวเอกเดินทางต่อได้สบาย ๆ (ผ่านด่าน ถ้าไม่มีปัญหาค้าง)
    const free = !r.trouble;
    r.log = [...r.log, { side: 'sys', res: free ? `ฝั่งร้ายคิดไม่ทัน ${r.premise.hero} เดินทางต่อได้อย่างสบาย ๆ` : `ฝั่งร้ายคิดไม่ทัน ปัญหาเดิมยังค้างอยู่`, auto: 1, t: now }];
    if (free) { r.stage = Math.min(STAGES, r.stage + 1); if (r.stage >= STAGES) return endStory(r, 'good', now, 'goal'); }
    if (r.pair >= r.set.pairs) return endStory(r, 'bad', now, 'turns');
    return startTurn(r, 'bad', now);
  }
  if (r.phase === 'good') { // ฝั่งดีคิดไม่ทัน → ลังเลจนเสียหัวใจ 1 ดวง ปัญหายังอยู่
    return apply(r, 'good', null, null, { result: `${r.premise.hero} ลังเลนานเกินไปจนพลาดท่า บาดเจ็บก่อนจะรอดไปได้`, dmg: 1, solved: false, auto: 1 }, now);
  }
}
export function taleTick(cur, now) {
  const r = R(cur); if (!r) return;
  if ((r.phase === 'good' || r.phase === 'bad') && r.until && now >= r.until) { timeout(r, now); return cur; }
  if (r.phase === 'end' && now >= r.until) return next(cur, now);
}
function next(cur, now) {
  const r = cur.round;
  if (r.story < r.nStories) { r.story++; r.good = other(r.good); newStory(r, now); return cur; }
  const sc = { ...(cur.scores || {}) }; const pts = {};
  Object.keys(cur.players || {}).forEach(id => { pts[id] = r.pts[id] || 0; sc[id] = (sc[id] || 0) + pts[id]; });
  r.phase = 'done'; r.at = now; cur.status = 'result'; cur.scores = sc; cur.result = { type: 'tale', points: pts };
  return cur;
}
// หัวหน้าห้อง: ข้ามตา / ลองงาน AI ใหม่ / ไปเรื่องถัดไป
export function taleForce(cur, now) {
  const r = R(cur); if (!r) return;
  if (r.phase === 'good' || r.phase === 'bad') { timeout(r, now); return cur; }
  if (r.phase === 'gen' || r.phase === 'judge') { r.job = { ...(r.job || {}), id: rid(), at: now }; return cur; }
  if (r.phase === 'end') return next(cur, now);
}
// AI ล่มซ้ำ: ฝั่งที่ค้างตัดสินผ่านแบบกลาง ๆ ให้เกมเดินต่อ (หัวหน้าห้องกด)
export function taleSkipAi(cur, now) {
  const r = R(cur); if (!r) return;
  if (r.phase === 'gen') { taleGen(cur, r.job.id, fallbackPremise(), now); return cur; }
  if (r.phase === 'judge' && r.pend) { const p = r.pend; apply(r, p.side, p.who, p.text, { result: p.side === 'bad' ? p.text : `${r.premise.hero} ${p.text}`, dmg: 0, solved: p.side === 'good', auto: 2 }, now); return cur; }
}
export function kickTale(cur, id, now) {
  const r = R(cur); if (!r || cur.players?.[id] || !r.team[id] || r.gone[id]) return;
  r.gone = { ...r.gone, [id]: true };
  if ((r.phase === 'good' || r.phase === 'bad') && r.writer === id) startTurnSame(r, now);
  return cur;
}
function startTurnSame(r, now) { const side = r.phase; if (side === 'bad') r.pair--; startTurn(r, side, now); }
function fallbackPremise() {
  return { title: 'ต้นตามหาพ่อ', hero: 'ต้น', who: 'เด็กชายชาวนา', goal: 'เดินทางเข้าป่าไปตามหาพ่อที่หายไป', stages: ['ชายป่า', 'ลำธารเชี่ยว', 'ถ้ำมืด', 'หุบเขาหมอก', 'กระท่อมพราน'], intro: 'พ่อของต้นเข้าป่าไปหาของป่าแล้วไม่กลับมา ต้นจึงออกตามหา', has: 'มีดพร้า, ข้าวห่อ, เชือก', look: 'a young Thai farm boy in a simple blue shirt and straw hat', setting: 'a lush tropical forest with hills and streams' };
}

// ---------- หน้าจอ ----------
function Pic({ db, room, k, cls = '' }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let on = true; setSrc(null); if (k && k !== 'x') loadPic(db, room, k).then(u => { if (on) setSrc(u); }); return () => { on = false; }; }, [k]);
  if (k === 'x') return null;
  return <div className={'tl-pic ' + cls}>{src ? <img src={src} alt="" /> : <span className="tl-pic-wait">🎨</span>}</div>;
}
const Hearts = ({ n }) => <span className="tl-hearts" title={`หัวใจ ${n}/${HEARTS}`}>{Array.from({ length: HEARTS }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>{i < n ? '❤️' : '🖤'}</i>)}</span>;

export function TaleGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow }) {
  const r = fix({ ...room.round }); const res = room.status === 'result' && room.result;
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'tale') return; fix(c.round); return f(c); }).then(x => x.committed).catch(() => false);
  const secs = ms => Math.max(0, Math.ceil(ms / 1000));
  const P = r.premise; const mySide = sideOf(r, myId); const myTeam = r.team[myId];
  const due = !res && r.until && srvNow >= r.until && (r.phase === 'good' || r.phase === 'bad' || r.phase === 'end');
  useEffect(() => { if (due) tx(c => taleTick(c, srvNow)); }, [due, r.at, r.phase]);

  // ---- หัวหน้าห้อง: ทำงาน AI (แต่งเรื่อง / ตัดสิน) ----
  const live = useRef(r); live.current = r; const ran = useRef(''); const tries = useRef({});
  const jobKey = r.job ? `${r.job.id}` : '';
  const stale = r.job && srvNow - r.job.at > JOB_STALE;
  useEffect(() => {
    if (!isHost || res || !r.job || ran.current === jobKey) return;
    ran.current = jobKey; const jid = r.job.id;
    (async () => {
      try {
        if (r.phase === 'gen') { const p = await makePremise(); await tx(c => taleGen(c, jid, p, Date.now())); }
        else if (r.phase === 'judge' && r.pend) { const x = live.current; const out = await judge(x, x.pend.side, x.pend.text); await tx(c => taleJudged(c, jid, out, Date.now())); }
      } catch (e) {
        console.warn('tale ai', e); setAiErr(String(e.message || e));
        // ลองใหม่เองสูงสุด 2 ครั้งต่อตา (ออกงานใหม่) แล้วค่อยให้หัวหน้าห้องกดเอง
        const tk = `${live.current.phase}|${live.current.at}`; tries.current[tk] = (tries.current[tk] || 0) + 1;
        if (tries.current[tk] <= 2) setTimeout(() => tx(c => (c.round.job?.id === jid ? taleForce(c, Date.now()) : undefined)), 2500);
      }
    })();
  }, [isHost, jobKey]);
  const [aiErr, setAiErr] = useState(''); useEffect(() => setAiErr(''), [jobKey]);

  // ---- หัวหน้าห้อง: วาดภาพประกอบทีละตา ----
  const picBusy = useRef(false); const picTried = useRef(new Set());
  const needPic = r.log.filter(e => e.picP && !e.pic).map(e => e.t).join(',');
  useEffect(() => {
    if (!isHost || picBusy.current || !needPic || !P) return;
    picBusy.current = true;
    (async () => {
      let e;
      while ((e = live.current.log.find(x => x.picP && !x.pic && !picTried.current.has(`${live.current.story}|${x.t}`)))) {
        const x = live.current; picTried.current.add(`${x.story}|${e.t}`); let key = null;
        try { if (await comfyOk()) { const url = await genPic(picPrompt(x.premise, e.picP), { seed: seedOf(`${roomCode}|${x.number}|${x.story}`) + x.log.indexOf(e) * 7919, w: 960, h: 640, out: 720 }); if (url) key = await savePic(db, roomCode, `t${x.number}_${x.story}_${e.t}`, url); } } catch (err) { console.warn('tale pic', err); }
        const t = e.t; await tx(c => talePic(c, t, key));
      }
      picBusy.current = false;
    })();
  }, [isHost, needPic]);

  // ---- เสียง ----
  const turnMine = (r.phase === 'good' || r.phase === 'bad') && r.writer === myId;
  useEffect(() => { if (turnMine) sfx(sound, 'yourTurn'); }, [turnMine, r.at]);
  useEffect(() => { if (r.rej) sfx(sound, 'nope'); }, [r.rej?.t]);
  useEffect(() => { const e = r.log[r.log.length - 1]; if (e?.dmg) sfx(sound, 'wrong'); else if (e?.solved) sfx(sound, 'reveal'); }, [r.log.length]);

  // ---- กล่องพิมพ์ ----
  const [text, setText] = useState(''); useEffect(() => { if (r.phase !== 'judge' && !(r.rej && r.rej.who === myId)) setText(''); }, [r.at]); // ไม่ผ่าน = เก็บข้อความเดิมไว้แก้
  const send = () => { if (text.trim().length < 2) return; sfx(sound, 'confirm'); tx(c => taleSubmit(c, myId, text, Date.now())); };
  const logRef = useRef(null); useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [r.log.length, r.phase]);

  if (res) {
    const tot = t => Object.keys(r.team).filter(id => r.team[id] === t).reduce((s, id) => s + (r.pts[id] || 0), 0);
    const ta = tot('a'), tb = tot('b'); const W = ta === tb ? null : ta > tb ? 'a' : 'b';
    return <div className="tl-game">
      <Outcome art={W && myTeam === W ? 'win' : W ? 'lose' : 'medal'} tone={W && myTeam === W ? 'good' : ''} title={W ? `🏆 ${TEAMS[W].e} ${TEAMS[W].n} ชนะ!` : '🤝 เสมอกัน!'}>
        {r.wins.map(w => <div key={w.story}>เรื่องที่ {w.story} “{w.title}”: {SIDE[w.side].e} {SIDE[w.side].n} ({TEAMS[w.team].n}) ชนะ</div>)}
      </Outcome>
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH><Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นรอบใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มรอบใหม่…</div>}
    </div>;
  }

  const goodT = r.good, badT = other(r.good);
  const teamBox = (t, side) => <div className={`tl-team ${side} t-${t}` + (r.phase === side ? ' now' : '')}>
    <div className="tl-team-h"><b>{SIDE[side].e} {SIDE[side].n}</b><small>{TEAMS[t].e} {TEAMS[t].n}{myTeam === t ? ' (ทีมคุณ)' : ''}</small></div>
    <div className="tl-mem">{membersOf(r, t).map(id => <span key={id} className={id === r.writer && r.phase === side ? 'w' : ''} title={nameOf(id)}><Avatar id={id} av={av} size={30} /><small>{nameOf(id)}</small>{id === r.writer && r.phase === side && <i>✍️</i>}</span>)}</div>
    <small className="tl-team-job">{side === 'good' ? `พา${P?.hero || 'ตัวเอก'}ไปให้ถึงเป้าหมาย` : `สร้างปัญหาให้${P?.hero || 'ตัวเอก'}`}</small>
  </div>;
  const lastPic = [...r.log].reverse().find(e => e.pic && e.pic !== 'x');
  const waitingPic = r.log.length && r.log[r.log.length - 1].picP && !r.log[r.log.length - 1].pic;

  return <div className="tl-game">
    <div className="round-top"><span className="eyebrow">เรื่องที่ {r.story}/{r.nStories}</span><span className="cat-tag">📖 นิทานอีสัส</span></div>
    {mySide && <div className={'tl-mine ' + mySide}>คุณอยู่ <b>{TEAMS[myTeam].e} {TEAMS[myTeam].n}</b> — เรื่องนี้เป็น <b>{SIDE[mySide].e} {SIDE[mySide].n}</b>: {mySide === 'good' ? 'แก้ปัญหาพาตัวเอกไปให้ถึงเป้าหมาย' : 'สร้างปัญหาให้ตัวเอกไปไม่ถึง (แต่ต้องสมเหตุสมผล!)'}</div>}

    {!P ? <section className="tl-wait"><div className="tl-book">📖</div><h2>AI กำลังแต่งนิทาน…</h2><p className="hint">{SIDE.good.e} {TEAMS[goodT].n} เป็นฝั่งดี • {SIDE.bad.e} {TEAMS[badT].n} เป็นฝั่งร้าย</p>{aiErr && isHost && <div className="warn">⚠️ AI ไม่ตอบ: {aiErr}</div>}</section> : <>
      <section className="tl-head">
        <div className="tl-title"><small>📖 {P.title}</small><h2>{P.hero} <span>— {P.who}</span></h2><p>🎯 {P.goal}</p>{P.has && <small>🎒 ติดตัว: {P.has}</small>}</div>
        <div className="tl-stat"><Hearts n={r.hearts} /><small>ตาที่ {Math.min(r.pair, r.set.pairs)}/{r.set.pairs}</small></div>
        <ol className="tl-stages">{P.stages.map((s, i) => <li key={i} className={i < r.stage ? 'done' : i === r.stage ? 'now' : ''}><b>{i < r.stage ? '✓' : i + 1}</b><span>{s}</span></li>)}</ol>
      </section>
      <div className="tl-main">
        <div className="tl-scene">{lastPic ? <Pic db={db} room={roomCode} k={lastPic.pic} cls="hero" /> : <div className="tl-pic hero"><span className="tl-pic-wait">🎨</span></div>}
          {waitingPic ? <small className="tl-painting">🖌️ กำลังวาดภาพตานี้…</small> : null}</div>
        <div className="tl-log" ref={logRef}>{r.log.map((e, i) => <Entry key={e.t + '_' + i} e={e} nameOf={nameOf} av={av} hero={P.hero} />)}
          {r.phase === 'judge' && r.pend && <div className={'tl-e pend ' + r.pend.side}><div className="tl-e-h"><Avatar id={r.pend.who} av={av} size={22} /><b>{nameOf(r.pend.who)}</b><span>{SIDE[r.pend.side].e}</span></div><p className="tl-say">“{r.pend.text}”</p><p className="tl-judging">🤖 AI กำลังตัดสิน…</p></div>}
        </div>
      </div>
    </>}

    {r.rej && (r.phase === 'good' || r.phase === 'bad') && <div className="tl-rej"><b>❌ AI ไม่รับ</b> {nameOf(r.rej.who)}: “{r.rej.text}”<small>เหตุผล: {r.rej.reason}</small></div>}

    {P && (r.phase === 'good' || r.phase === 'bad') && <section className={'tl-turn ' + r.phase + (turnMine ? ' me' : '')}>
      <Avatar id={r.writer} av={av} size={44} />
      <div><small>{SIDE[r.phase].e} ตา{SIDE[r.phase].n} ({TEAMS[sideTeam(r, r.phase)].n})</small>
        <b>{turnMine ? 'ตาคุณพิมพ์!' : `${nameOf(r.writer)} กำลังพิมพ์…`}</b>
        <small>{r.phase === 'bad' ? `สร้างปัญหาให้${P.hero}` : r.trouble ? `ให้${P.hero}แก้ปัญหานี้` : `ให้${P.hero}เดินทางต่อ`}{myTeam === sideTeam(r, r.phase) && !turnMine ? ' • ช่วยเพื่อนคิดในห้องเสียงได้' : ''}</small></div>
      {r.until ? <TimerRing secs={secs(r.until - srvNow)} total={r.set.secs} size={56} label="วิ" /> : <span className="tl-nolimit">⏳ ไม่จำกัด</span>}
    </section>}

    {r.phase === 'end' && P && <section className={'tl-end ' + r.winner}>
      <h2>{r.winner === 'good' ? `🎉 ${P.hero}ทำสำเร็จ!` : `💀 ${P.hero}ไปไม่ถึงเป้าหมาย`}</h2>
      <p>{r.why === 'goal' ? `ผ่านครบ ${STAGES} ด่าน` : r.why === 'hearts' ? 'หัวใจหมด' : r.why === 'turns' ? 'หมดจำนวนตาแล้ว' : 'อีกทีมไม่เหลือคน'} — {SIDE[r.winner].e} {SIDE[r.winner].n} ({TEAMS[sideTeam(r, r.winner)].n}) ได้คนละ +{TALE_SCORE.win}</p>
      <small>{r.story < r.nStories ? `เรื่องต่อไปสลับบท: ${TEAMS[other(r.good)].n} เป็นฝั่งดี — เริ่มใน ${secs(r.until - srvNow)} วิ` : `สรุปผลใน ${secs(r.until - srvNow)} วิ`}</small>
    </section>}

    <ActionSheet open={!!P && turnMine} k={'t' + r.at} icon={SIDE[r.phase]?.e || '✍️'} title={r.phase === 'bad' ? `สร้างปัญหาให้${P?.hero}` : r.trouble ? `${P?.hero}จะทำอะไร?` : `${P?.hero}เดินทางต่อยังไง?`}
      sub={r.phase === 'bad' ? 'ปัญหาต้องเข้ากับเรื่องและสถานที่ตอนนี้ ห้ามทำให้ตายทันที ห้ามภัยเวอร์เกินเรื่อง' : 'เล่าว่าตัวเอกทำอะไร ต้องทำได้จริง ห้ามเสกของ — AI จะตัดสินผลเอง'} secs={r.until ? secs(r.until - srvNow) : undefined} total={r.set.secs || undefined}>
      {r.rej?.who === myId && <div className="tl-rej in"><b>❌ AI ไม่รับ:</b> {r.rej.reason}<small>แก้แล้วส่งใหม่ได้</small></div>}
      {r.log.length > 0 && <p className="tl-ctx">ล่าสุด: {r.log[r.log.length - 1].res}</p>}
      <textarea className="tl-input" autoFocus rows={3} maxLength={200} value={text} placeholder={r.phase === 'bad' ? `เช่น ${P?.hero}เจอเสือตัวใหญ่ขวางทาง` : `เช่น ${P?.hero}จิ้มตาเสือแล้ววิ่งหนี`}
        onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
      <button className="primary wide" disabled={text.trim().length < 2} onClick={send}>📨 ส่งให้ AI ตัดสิน</button>
    </ActionSheet>

    <div className="tl-teams">{teamBox(goodT, 'good')}{teamBox(badT, 'bad')}</div>

    {isHost && <HostBar>
      {(r.phase === 'good' || r.phase === 'bad') && <button className="secondary" onClick={() => { if (confirm('ข้ามตานี้? (นับว่าหมดเวลา)')) tx(c => taleForce(c, Date.now())); }}>⏩ ข้ามตานี้</button>}
      {(r.phase === 'gen' || r.phase === 'judge') && <button className="secondary" onClick={() => tx(c => taleForce(c, Date.now()))}>🔁 ให้ AI ลองใหม่</button>}
      {(r.phase === 'gen' || r.phase === 'judge') && (aiErr || stale) && <button className="secondary" onClick={() => { if (confirm('AI ไม่ตอบ — ให้ผ่านตานี้ไปแบบไม่ตัดสิน?')) tx(c => taleSkipAi(c, Date.now())); }}>⏭️ ไม่รอ AI</button>}
      {r.phase === 'end' && <button className="secondary" onClick={() => tx(c => taleForce(c, Date.now()))}>⏩ ไปต่อเลย</button>}
      {Object.keys(r.team).filter(id => !room.players?.[id] && !r.gone[id]).map(id => <button key={id} className="secondary" onClick={() => tx(c => kickTale(c, id, Date.now()))}>🚪 ตัด {nameOf(id)} ออก</button>)}
    </HostBar>}
  </div>;
}

function Entry({ e, nameOf, av, hero }) {
  if (e.side === 'sys') return <div className={'tl-e sys' + (e.auto ? ' auto' : '')}><p>{e.auto ? '⏰ ' : '📖 '}{e.res}</p></div>;
  return <div className={'tl-e ' + e.side + (e.auto ? ' auto' : '')}>
    <div className="tl-e-h">{e.who ? <><Avatar id={e.who} av={av} size={22} /><b>{nameOf(e.who)}</b></> : <b>⏰ หมดเวลา</b>}<span>{SIDE[e.side].e} {SIDE[e.side].n}</span></div>
    {e.text && <p className="tl-say">“{e.text}”</p>}
    {e.res && <p className="tl-res">{e.res}</p>}
    <div className="tl-chips">{e.dmg > 0 && <span className="bad">💔 −{e.dmg}</span>}{e.solved && <span className="good">✅ ผ่านด่าน</span>}{e.side === 'good' && e.solved === false && <span>🩹 รอดมาแบบเจ็บตัว</span>}{e.auto === 2 && <span>⚠️ ไม่ผ่าน AI</span>}</div>
  </div>;
}

// ---------- ห้องรอ: จัดทีม / เวลา / สลับบท ----------
export function TaleLobby({ db, roomCode, room, isHost, sound, players, av, nameOf }) {
  const s = clampSet(room.settings?.tale || {}); const pre = room.settings?.tale?.team || {};
  const ids = players.map(p => p.id); const team = balanceTeams(ids, pre);
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/tale`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  const reshuffle = () => { sfx(sound, 'shuffle'); const sh = shuffle(ids); const t = {}; sh.forEach((id, i) => { t[id] = i % 2 ? 'b' : 'a'; }); save({ team: t }); };
  const move = id => { if (!isHost) return; sfx(sound, 'select'); save({ team: { ...team, [id]: other(team[id]) } }); };
  useEffect(() => { if (isHost && ids.some(id => !pre[id])) save({ team }); }, [isHost, ids.join(',')]);
  const UNL = 185; const secV = s.secs || UNL;
  return <div className="tl-lobby">
    <div className="tl-lteams">{['a', 'b'].map(t => <div key={t} className={'tl-lteam t-' + t}><b>{TEAMS[t].e} {TEAMS[t].n} ({ids.filter(id => team[id] === t).length})</b>
      <div>{ids.filter(id => team[id] === t).map(id => <button key={id} type="button" disabled={!isHost} onClick={() => move(id)} title={isHost ? 'แตะเพื่อย้ายทีม' : ''}><Avatar id={id} av={av} size={28} /><span>{nameOf(id)}</span>{isHost && <i>⇄</i>}</button>)}</div></div>)}</div>
    {isHost && <button type="button" className="secondary" onClick={reshuffle}><Shuffle size={15} /> สุ่มทีมใหม่</button>}
    {isHost && <small className="hint">แตะชื่อเพื่อย้ายไปอีกทีม • ฝั่งดี/ร้ายจะสุ่มตอนเริ่ม</small>}
    <Slider label="⏱️ เวลาพิมพ์ต่อตา" val={secV} min={30} max={UNL} step={5} fmt={v => (v >= UNL ? 'ไม่จำกัด' : `${v} วินาที`)} dis={!isHost} on={v => save({ secs: v >= UNL ? 0 : v })} />
    <Slider label="🔁 จำนวนตาสูงสุดต่อเรื่อง" val={s.pairs} min={6} max={15} step={1} fmt={v => `${v} ตา (ฝั่งร้าย+ฝั่งดี = 1 ตา) • ครบแล้วยังไม่ถึงเป้าหมาย = ฝั่งร้ายชนะ`} dis={!isHost} on={v => save({ pairs: v })} />
    <label>🔄 เมื่อจบเรื่อง</label>
    <div className="tl-mode">
      <button type="button" className={s.swap ? 'on' : ''} disabled={!isHost} onClick={() => { sfx(sound, 'select'); save({ swap: true }); }}><b>🔄 สลับบท เล่นเรื่องที่ 2</b><small>ทีมที่เป็นฝั่งร้ายมาเป็นฝั่งดี ได้เล่นครบทั้งสองบท</small></button>
      <button type="button" className={!s.swap ? 'on' : ''} disabled={!isHost} onClick={() => { sfx(sound, 'select'); save({ swap: false }); }}><b>🏁 เรื่องเดียวจบเกม</b><small>จบเรื่องแล้วสรุปผลเลย</small></button>
    </div>
  </div>;
}
function Slider({ label, val, min, max, step, fmt, dis, on }) {
  const [v, setV] = useState(val); useEffect(() => setV(val), [val]);
  return <div className="tl-slider"><label>{label}: <b>{fmt(v)}</b></label>
    <input type="range" min={min} max={max} step={step} value={v} disabled={dis} onChange={e => setV(+e.target.value)} onPointerUp={() => on(v)} onKeyUp={() => on(v)} /></div>;
}
