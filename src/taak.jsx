// เกม ตากผ้าเรียงใจ (type 'tk') — เกมร่วมมือ แนวเดียวกับ ito
//   ทุกคนได้ผ้าคนละผืน มีเลขลับ 1–100 เห็นเฉพาะของตัวเอง → คนเลือกโจทย์ (เวียนกัน) เลือก 1 จาก 2 โจทย์
//   → คิดคำที่ "แรง" เท่าเลขตัวเอง แล้วแขวนผ้าคว่ำเลขบนราว เรียงน้อยไปมาก ทุกคนย้ายผ้าของใครก็ได้ → กดพร้อมครบ → พลิกเลขทีละผืน
// ลำดับช่วง: pick → play → reveal → (รอบต่อไป) … → จบเกม
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import './taak.css';
import { play as sfx } from './sfx.js';
import { shuffle, rint } from './rand.js';
import { Avatar, Phase, WhoDone, Outcome, Leaderboard, HostBar, SecH, TimerRing, ActionSheet } from './ui.jsx';
import { PAIRS, parse } from './taak/topics.js';
import { ClothArt, LineBackdrop, PATTERNS } from './taak/cloth.jsx';
import { TK_MIN, TK_MAX } from './limits.js';
export { TK_MIN, TK_MAX };

export const TK_SCORE = { perfect: 2, near: 1 };   // near = ผิดแค่ผืนเดียว (ต้องมีผ้า 5 ผืนขึ้นไป)
export const TK_ROUNDS = 3, TK_SECS = 300;
export const PICK_MS = 45000, FLIP_MS = 1100, FLIP_LEAD = 1500, REVEAL_REST = 40000;
export const WORD_MAX = 30;
const say = (r, text) => { r.log = [...(r.log || []), { text, t: Date.now() }].slice(-20); };
const arr = a => Object.values(a || []).filter(x => x != null);
export const tkFix = r => { r.order = arr(r.order); r.line = arr(r.line); r.used = arr(r.used); r.hist = arr(r.hist); r.log = arr(r.log); ['nums', 'words', 'pat', 'ready'].forEach(k => { r[k] = r[k] || {}; }); return r; };

// ---------- ตัวช่วย ----------
// จำนวนผ้าที่ "เรียงถูก" = ลำดับเพิ่มขึ้นที่ยาวที่สุด (ที่เหลือคือผ้าที่ต้องย้าย) — คืนตำแหน่งที่ถูก
export function goodIdx(nums) {
  const n = nums.length, len = Array(n).fill(1), prev = Array(n).fill(-1); let end = -1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) if (nums[j] < nums[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; } if (end < 0 || len[i] > len[end]) end = i; }
  const s = new Set(); while (end >= 0) { s.add(end); end = prev[end]; } return s;
}
// คำใบ้ห้ามบอกเลขตรง ๆ: ห้ามเป็นตัวเลขล้วน และห้ามมีเลขของตัวเองอยู่ในคำ (รวมเลขไทย)
export function wordBad(w, num) {
  const t = String(w || '').replace(/[๐-๙]/g, c => '๐๑๒๓๔๕๖๗๘๙'.indexOf(c)); if (!t.trim()) return false;
  return /^[\d\s.,%/-]+$/.test(t) || (t.match(/\d+/g) || []).some(x => +x === num);
}
const here = (cur, id) => !!cur.players?.[id] && cur.players[id].online !== false;
export const tkWait = cur => cur.round.order.filter(id => here(cur, id));   // คนที่ต้องรอ (ไม่รอคนหลุด)
const allReady = cur => { const w = tkWait(cur), r = cur.round; return w.length > 0 && w.every(id => r.line.includes(id) && r.ready[id]); };
function deal(r, now) {
  const deck = shuffle(Array.from({ length: 100 }, (_, i) => i + 1)); r.nums = {}; r.order.forEach((id, i) => { r.nums[id] = deck[i]; });
  let pool = PAIRS.map((_, i) => i).filter(i => !r.used.includes(i)); if (!pool.length) { r.used = r.used.slice(-10); pool = PAIRS.map((_, i) => i).filter(i => !r.used.includes(i)); }
  r.pair = pool[rint(pool.length)]; r.used = [...r.used, r.pair]; r.topic = null; r.words = {}; r.line = []; r.ready = {}; r.mv = null; r.res = null;
  r.phase = 'pick'; r.at = now; r.until = now + PICK_MS;
}
export function makeTkRound(ids, set = {}, number = 1, t0 = Date.now(), mem = {}) {
  const k = Math.max(0, ids.indexOf(mem?.next)), order = [...ids.slice(k), ...ids.slice(0, k)];
  const pats = shuffle(PATTERNS.map((_, i) => i)); const pat = {}; ids.forEach((id, i) => { pat[id] = pats[i % pats.length]; });
  const rounds = set.rounds === 'all' ? ids.length : Math.max(1, Math.min(12, +set.rounds || TK_ROUNDS)); const sec = set.sec === 0 ? 0 : Math.max(30, +set.sec || TK_SECS);
  const r = { number, kind: 'tk', order, pat, rounds, no: 1, chooser: order[0], playMs: sec * 1000, used: arr(mem?.used), hist: [], pts: 0, log: [], startedAt: t0 };
  deal(r, t0); return r;
}
const nextOf = (r, id) => r.order[(r.order.indexOf(id) + 1) % r.order.length] || null;
// จำไว้ในห้อง (เกมหน้าเวียนคนเลือกต่อ และไม่เจอโจทย์เดิม)
const remember = cur => { const r = cur.round; cur.tkMem = { next: nextOf(r, r.chooser), used: r.used }; };
function setTopic(r, i, now) { r.topic = i; r.phase = 'play'; r.at = now; r.until = r.playMs ? now + r.playMs : 0; say(r, `📋 โจทย์คือ “${parse(PAIRS[r.pair][i]).t}”`); }
function toReveal(cur, now) {
  const r = cur.round; const line = r.line, nums = line.map(id => r.nums[id]); const good = goodIdx(nums);
  const miss = r.order.filter(id => !line.includes(id) && here(cur, id));   // อยู่แต่ไม่ได้แขวน = นับว่าพลาด (คนหลุดไม่นับ)
  const total = line.length + miss.length, ok = good.size; const pts = total >= 2 && ok === total ? TK_SCORE.perfect : total >= 5 && ok === total - 1 ? TK_SCORE.near : 0;
  r.res = { ok, total, pts, good: line.filter((_, i) => good.has(i)), miss }; r.pts = (r.pts || 0) + pts;
  r.hist = [...r.hist, { ...parse(PAIRS[r.pair][r.topic]), ok, total, pts, line: line.map(id => ({ id, n: r.nums[id], w: r.words[id] || '' })) }];
  r.phase = 'reveal'; r.at = now; r.until = now + FLIP_LEAD + line.length * FLIP_MS + REVEAL_REST; return cur;
}
function finish(cur, now) {
  const r = cur.round; remember(cur); const pts = {}, sc = { ...(cur.scores || {}) };
  Object.keys(cur.players || {}).forEach(id => { pts[id] = r.order.includes(id) ? r.pts || 0 : 0; sc[id] = (sc[id] || 0) + pts[id]; });
  r.phase = 'done'; r.at = now; cur.status = 'result'; cur.scores = sc; cur.result = { type: 'tk', points: pts, pts: r.pts || 0, max: r.hist.length * TK_SCORE.perfect }; return cur;
}
function nextRound(cur, now) {
  const r = cur.round; if (r.no >= r.rounds) return finish(cur, now);
  remember(cur); r.no++; r.chooser = nextOf(r, r.chooser); deal(r, now); return cur;
}
const live = (cur, ph) => cur.status === 'playing' && cur.round?.kind === 'tk' && (!ph || cur.round.phase === ph);

// ---------- การกระทำ (เรียกใน transaction) ----------
export function tkPick(cur, me, i, now) { const r = cur.round; if (!live(cur, 'pick') || me !== r.chooser || (i !== 0 && i !== 1)) return; setTopic(r, i, now); return cur; }
export function tkWord(cur, me, w) {
  const r = cur.round; if (!live(cur, 'play') || !r.order.includes(me)) return; const t = String(w || '').trim().slice(0, WORD_MAX);
  if (wordBad(t, r.nums[me]) || (r.words[me] || '') === t) return; r.words[me] = t || null; return cur;
}
// วางผ้า id ระหว่าง after กับ before (อ้างอิงผ้าข้าง ๆ ไม่ใช่เลขตำแหน่ง → สองคนย้ายพร้อมกันก็ไม่เพี้ยน)
export function tkMove(cur, me, id, after, before, now) {
  const r = cur.round; if (!live(cur, 'play') || !r.order.includes(me) || !r.order.includes(id)) return;
  const was = r.line.indexOf(id); if (was < 0 && id !== me) return;   // แขวนครั้งแรกต้องเป็นเจ้าของผ้าเอง
  const L = r.line.filter(x => x !== id); let k = before && L.includes(before) ? L.indexOf(before) : after && L.includes(after) ? L.indexOf(after) + 1 : after ? L.length : before ? 0 : L.length;
  if (was === k) return; L.splice(k, 0, id); r.line = L; r.ready = {}; r.mv = { id, by: me, at: now, n: (r.mv?.n || 0) + 1, first: was < 0 };
  return cur;
}
export function tkReady(cur, me, on, now) {
  const r = cur.round; if (!live(cur, 'play') || !r.order.includes(me)) return; if (on && !r.line.includes(me)) return;
  r.ready[me] = on || null; return allReady(cur) ? toReveal(cur, now) : cur;
}
// เวลาหมด / คนออก / ทุกคนที่เหลือพร้อมแล้ว → เดินเกมต่อเอง (ทุกเครื่องเรียก)
export function tkDue(cur, now) {
  const r = cur.round; if (!live(cur)) return false;
  return r.order.some(id => !cur.players?.[id]) || (r.phase === 'play' ? (!!r.until && now >= r.until) || allReady(cur) : now >= r.until);
}
export function tkTick(cur, now) {
  if (cur.round?.kind !== 'tk') return; tkFix(cur.round); if (!tkDue(cur, now)) return; const r = cur.round;
  const gone = r.order.filter(id => !cur.players?.[id]);
  if (gone.length) {
    let ch = r.chooser; const all = [...r.order], d = r.phase === 'pick' ? 1 : -1;   // คนเลือกออกไป: ช่วงเลือก → คนถัดไปเลือกแทน • ช่วงอื่น → ถอยไปคนก่อนหน้า ให้รอบหน้าไม่ข้ามใคร
    while (gone.includes(ch)) { const nx = all[(all.indexOf(ch) + d + all.length) % all.length]; if (nx === r.chooser) break; ch = nx; }
    r.order = r.order.filter(id => !gone.includes(id)); if (r.phase !== 'reveal') r.line = r.line.filter(id => !gone.includes(id)); gone.forEach(id => { delete r.ready[id]; say(r, `🚪 {${id}} ออกจากเกม`); });
    if (r.order.length < 2) return finish(cur, now);
    r.chooser = ch; if (!tkDue(cur, now)) return cur;
  }
  return tkForce(cur, now);
}
export function tkForce(cur, now) {
  if (!live(cur)) return; const r = tkFix(cur.round);
  if (r.phase === 'pick') { setTopic(r, rint(2), now); return cur; }
  if (r.phase === 'play') return toReveal(cur, now);
  if (r.phase === 'reveal') return nextRound(cur, now);
}
export function tkMore(cur, now) { const r = cur.round; if (!live(cur, 'play') || !r.until) return; r.until = Math.max(r.until, now) + 60000; return cur; }

// ---------- ผ้า 1 ผืน ----------
// pat = null → ลายเดียวกันหมด (ตอนยังไม่แขวน) • open = พลิกให้เห็นเลข
export function Cloth({ pat = null, num, open, word, name, cls = '', children, ...rest }) {
  const P = pat == null ? null : PATTERNS[pat];
  return <div className={'tk-cloth ' + cls + (open ? ' open' : '')} style={P ? { '--k1': P.c1, '--k2': P.c2 } : undefined} {...rest}>
    <div className="tk-flip"><div className="tk-face tk-back"><ClothArt pat={pat} /></div>
      <div className="tk-face tk-front">{num != null && <b>{num}</b>}</div></div>
    <i className="tk-pin l" /><i className="tk-pin r" />
    {(word != null || name) && <div className="tk-tag">{word ? <b>{word}</b> : <b className="none">ยังไม่ติดคำ</b>}{name && <small>{name}</small>}</div>}
    {children}
  </div>;
}

// ---------- หน้าจอ ----------
export function TkGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow }) {
  const r = tkFix({ ...room.round }); const res = room.status === 'result' && room.result; const view = { ...room, round: r };
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'tk') return; tkFix(c.round); return f(c); }).then(x => x.committed).catch(() => false);
  const secs = ms => Math.max(0, Math.ceil(ms / 1000));
  const due = !res && tkDue(view, srvNow);
  useEffect(() => { if (due) tx(c => tkTick(c, srvNow)); }, [due, r.at, r.phase, due ? Math.floor(srvNow / 3000) : 0]);
  const playing = r.phase === 'play', mine = r.order.includes(myId), hung = r.line.includes(myId), chooser = r.phase === 'pick' && r.chooser === myId;
  const key = r.number + '-' + r.no; const T = r.topic != null ? parse(PAIRS[r.pair]?.[r.topic] || '') : null;
  const [draft, setDraft] = useState(''); const [hide, setHide] = useState(false); const [sel, setSel] = useState(null); const [drag, setDrag] = useState(null);
  const box = useRef(null), els = useRef({}), press = useRef(null), pos = useRef({}), lineRef = useRef(r.line); lineRef.current = r.line;
  useEffect(() => { setDraft(r.words[myId] || ''); setSel(null); setDrag(null); press.current = null; }, [key, r.phase]);
  useEffect(() => { if (chooser) sfx(sound, 'yourTurn'); }, [chooser, key]);
  useEffect(() => { if (r.mv && playing) sfx(sound, r.mv.first ? 'card' : 'select'); }, [r.mv?.n]);
  const bad = wordBad(draft, r.nums[myId]); const saved = (r.words[myId] || '') === draft.trim();
  const saveWord = () => { if (!bad && !saved) { sfx(sound, 'confirm'); tx(c => tkWord(c, myId, draft)); } };
  // ผ้าเลื่อนไปที่ใหม่แบบลื่น ๆ (ทุกจอเห็นเหมือนกัน)
  const lineKey = r.line.join();
  useLayoutEffect(() => { const nx = {}; r.line.forEach(id => { const e = els.current[id]; if (!e) return; nx[id] = e.offsetLeft; const o = pos.current[id]; if (o != null && Math.abs(o - e.offsetLeft) > 2) e.animate?.([{ transform: `translateX(${o - e.offsetLeft}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.2,.5,1)' }); }); pos.current = nx; }, [lineKey, r.phase]);
  const put = (id, k) => { const L = lineRef.current; setSel(null);
    const w = id === myId && !L.includes(id) && !bad ? draft : null;
    tx(c => { const o = tkMove(c, myId, id, L[k - 1] || null, L[k] || null, srvNow); if (o && w) tkWord(o, myId, w); return o; }); };
  const gapAt = (x, y) => { const b = box.current?.getBoundingClientRect(); if (!b || y < b.top - 70 || y > b.bottom + 50 || x < b.left - 60 || x > b.right + 60) return null;
    const L = lineRef.current; for (let i = 0; i < L.length; i++) { const e = els.current[L[i]]?.getBoundingClientRect(); if (e && x < e.left + e.width / 2) return i; } return L.length; };
  // ลาก = ย้าย • คลิกเฉย ๆ = เลือก แล้วคลิกช่องที่จะไป • คีย์บอร์ด: Tab เลือกผ้า ← → เลื่อน
  const grab = id => playing && mine && (id === myId || r.line.includes(id)) ? {
    onPointerDown: e => { if (e.button) return; e.preventDefault(); e.currentTarget.focus?.(); e.currentTarget.setPointerCapture?.(e.pointerId); const b = e.currentTarget.getBoundingClientRect(); press.current = { id, x: e.clientX, y: e.clientY, dx: e.clientX - b.left, dy: e.clientY - b.top, w: b.width, on: false }; },
    onPointerMove: e => { const p = press.current; if (!p || p.id !== id) return; if (!p.on && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 6) return; p.on = true; setSel(null); setDrag({ id, x: e.clientX - p.dx, y: e.clientY - p.dy, w: p.w, gap: gapAt(e.clientX, e.clientY) }); },
    onPointerUp: e => { const p = press.current; press.current = null; setDrag(null); if (!p) return; if (!p.on) { sfx(sound, 'click'); setSel(s => (s === id ? null : id)); return; } const k = gapAt(e.clientX, e.clientY); if (k != null) put(id, k); },
    onPointerCancel: () => { press.current = null; setDrag(null); },
    onKeyDown: e => { const i = r.line.indexOf(id); if (e.key === 'Escape') setSel(null); else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i < 0) put(id, r.line.length); else setSel(s => (s === id ? null : id)); } else if (i >= 0 && e.key === 'ArrowLeft') { e.preventDefault(); if (i > 0) put(id, i - 1); } else if (i >= 0 && e.key === 'ArrowRight') { e.preventDefault(); if (i < r.line.length - 1) put(id, i + 2); } },
    tabIndex: 0, role: 'button', 'aria-label': `ผ้าของ ${nameOf(id)}` } : {};
  // พลิกเลขทีละผืน
  const flips = r.phase === 'reveal' || res ? (res ? 99 : Math.floor((srvNow - r.at - FLIP_LEAD) / FLIP_MS) + 1) : 0; const shown = Math.max(0, Math.min(r.line.length, flips)); const done = r.phase === 'reveal' && shown >= r.line.length && srvNow - r.at > FLIP_LEAD + r.line.length * FLIP_MS;
  useEffect(() => { if (r.phase !== 'reveal' || !shown) return; const n = r.line.map(id => r.nums[id]); sfx(sound, shown > 1 && n[shown - 1] < Math.max(...n.slice(0, shown - 1)) ? 'wrong' : 'reveal'); }, [shown, r.phase]);
  useEffect(() => { if (done) sfx(sound, r.res?.ok === r.res?.total ? 'win' : r.res?.pts ? 'stageOk' : 'lose'); }, [done]);

  if (res) {
    const all = res.max > 0 && res.pts === res.max;
    return <div className="tk-game">
      <Outcome art={res.pts ? 'win' : 'lose'} tone={res.pts ? 'good' : ''} title={all ? '🌞 ใจตรงกันทั้งราว!' : res.pts ? `🧺 ได้ ${res.pts} จาก ${res.max} แต้ม` : '🌧️ ฝนตกใส่ราวผ้า…'}>{all ? 'เรียงถูกครบทุกรอบ แก๊งนี้อ่านใจกันออก' : res.pts ? 'ทุกคนในวงได้แต้มเท่ากัน' : 'รอบนี้ยังไม่ได้แต้ม ลองจูนกันใหม่อีกที'}</Outcome>
      <SecH icon="🧺">ราวผ้าทุกรอบ</SecH>
      <div className="tk-hist">{r.hist.map((h, i) => <div key={i} className="tk-h"><div className="tk-h-t"><b>{i + 1}. {h.t}</b><span className={h.pts ? 'ok' : ''}>เรียงถูก {h.ok}/{h.total} • +{h.pts}</span></div>
        <div className="tk-h-l">{arr(h.line).map(c => <span key={c.id}><b>{c.n}</b>{c.w || '—'}<small>{nameOf(c.id)}</small></span>)}</div></div>)}</div>
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH><Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มเกมใหม่…</div>}
    </div>;
  }

  const wait = tkWait(view), notHung = r.order.filter(id => !r.line.includes(id)); const R = r.res;
  const roundTxt = `ราวที่ ${r.no}/${r.rounds}`, ptsTxt = `🧺 สะสม ${(r.pts || 0) - (r.phase === 'reveal' && !done ? r.res?.pts || 0 : 0)} แต้ม`;
  const clothOf = (id, i) => { const isOpen = r.phase === 'reveal' && i < shown, off = done && R && !arr(R.good).includes(id);
    return <Cloth key={id} pat={r.pat[id]} num={isOpen ? r.nums[id] : null} open={isOpen} word={r.words[id] || ''} name={id === myId ? 'คุณ' : nameOf(id)}
      cls={(id === myId ? 'mine ' : '') + (sel === id ? 'sel ' : '') + (drag?.id === id ? 'ghosted ' : '') + (off ? 'off ' : done ? 'good ' : '') + (playing && r.mv?.id === id && srvNow - r.mv.at < 1800 ? 'moved ' : '') + (playing && mine ? 'grab' : '')} {...grab(id)} />; };
  return <div className="tk-game">
    {!T && <div className="round-top"><span className="eyebrow">{roundTxt}</span><span className="cat-tag">{ptsTxt}</span></div>}

    {r.phase === 'pick' && <>
      <Phase art="think" tone={chooser ? 'me' : ''} kicker="📋 เลือกโจทย์" title={chooser ? 'คุณเป็นคนเลือกโจทย์รอบนี้' : `${nameOf(r.chooser)} กำลังเลือกโจทย์…`} aside={<TimerRing secs={secs(r.until - srvNow)} total={PICK_MS / 1000} label="วิ" />}>ทุกคนได้เลขลับแล้ว (ดูด้านล่าง) ห้ามบอกใคร! • ไม่เลือกในเวลา ระบบสุ่มให้</Phase>
      <ActionSheet open={chooser} k={'p' + key} icon="📋" title="เลือก 1 โจทย์" sub={`เลขของคุณคือ ${r.nums[myId]} — เลือกโจทย์ที่น่าจะสนุก`} secs={secs(r.until - srvNow)} total={PICK_MS / 1000}>
        <div className="tk-pick">{PAIRS[r.pair].map((p, i) => { const q = parse(p); return <button key={i} type="button" onClick={() => { sfx(sound, 'confirm'); tx(c => tkPick(c, myId, i, srvNow)); }}><b>{q.t}</b><span><em>1</em> {q.lo}</span><span><em>100</em> {q.hi}</span></button>; })}</div>
      </ActionSheet>
    </>}

    {T && <div className="tk-topic"><div><small>{roundTxt} • โจทย์</small><h2>{T.t}</h2></div><span className="cat-tag">{ptsTxt}</span>{playing ? (r.until ? <TimerRing secs={secs(r.until - srvNow)} total={(r.until - r.at) / 1000} size={56} /> : <span className="ct-free">⏳<small>ไม่จับเวลา</small></span>) : null}</div>}

    {r.phase !== 'pick' && <section className={'tk-line' + (drag ? ' dragging' : '')} ref={box}>
      <LineBackdrop />
      <div className="tk-ends"><span><b>1</b> {T?.lo}</span><span>{T?.hi} <b>100</b></span></div>
      <div className="tk-rope" style={{ '--n': Math.max(5, r.line.length) }}>
        {r.line.length === 0 && <p className="tk-empty">{playing ? 'ราวยังว่าง — ลากผ้าของคุณมาแขวน หรือกด “แขวนผ้า”' : 'ไม่มีใครแขวนผ้าเลย…'}</p>}
        {r.line.map((id, i) => <div key={id} className="tk-slot" ref={e => { if (e) els.current[id] = e; else delete els.current[id]; }}>
          {sel && sel !== id && r.line[i - 1] !== sel && <button type="button" className="tk-gap" onClick={() => put(sel, i)} aria-label="ย้ายมาตรงนี้">＋</button>}
          {drag?.gap === i && <i className="tk-mark" />}
          {clothOf(id, i)}
          {i === r.line.length - 1 && drag?.gap === r.line.length && <i className="tk-mark end" />}
          {i === r.line.length - 1 && sel && sel !== id && <button type="button" className="tk-gap end" onClick={() => put(sel, r.line.length)} aria-label="ย้ายมาท้ายราว">＋</button>}
        </div>)}
      </div>
      <p className="tk-note">{playing ? (r.mv ? <>{r.mv.by === myId ? 'คุณ' : nameOf(r.mv.by)} {r.mv.first ? 'แขวนผ้าแล้ว' : <>ย้ายผ้าของ <b>{r.mv.id === r.mv.by ? 'ตัวเอง' : r.mv.id === myId ? 'คุณ' : nameOf(r.mv.id)}</b></>}</> : 'ย้ายผ้าของใครก็ได้ • ลากด้วยเมาส์ หรือคลิกผ้าแล้วคลิกช่อง ＋ • คีย์บอร์ด ← →') : done ? (R.ok === R.total ? 'เรียงถูกทุกผืน!' : 'ผ้าที่มีกรอบแดง = ผืนที่อยู่ผิดที่') : 'พลิกดูเลขทีละผืน จากน้อยไปมาก…'}</p>
    </section>}

    {done && R && <section className={'tk-verdict ' + (R.pts ? 'ok' : 'no')}><div><b>{R.ok === R.total ? '🌞 เรียงถูกทุกผืน!' : `เรียงถูก ${R.ok} จาก ${R.total} ผืน`}</b><span>{R.pts ? `ทุกคนได้ +${R.pts} แต้ม` : 'รอบนี้ไม่ได้แต้ม'}{arr(R.miss).length > 0 && ` • ไม่ได้แขวน: ${arr(R.miss).map(id => `${nameOf(id)} (${r.nums[id]})`).join(', ')}`}</span></div>
      {isHost ? <button className="primary" onClick={() => tx(c => { const x = c.round; if (x.phase !== 'reveal' || x.no !== r.no) return; return tkForce(c, srvNow); })}>{r.no >= r.rounds ? '🏁 ดูสรุปเกม' : '🧺 ราวต่อไป'}</button> : <small>รอหัวหน้าห้องไปต่อ ({secs(r.until - srvNow)} วิ)</small>}</section>}

    {r.phase !== 'reveal' && <div className="tk-bottom">
      {mine && <section className="tk-hand">
        <div className="tk-mycard">{hung ? <Cloth pat={r.pat[myId]} num={hide ? '?' : r.nums[myId]} open cls="inhand" />
          : <Cloth key={key} num={hide ? '?' : r.nums[myId]} open cls={'inhand deal' + (playing ? ' grab' : '') + (sel === myId ? ' sel' : '') + (drag?.id === myId ? ' ghosted' : '')} {...grab(myId)} />}</div>
        <div className="tk-mine"><small>เลขลับของคุณ • เห็นคนเดียว <button type="button" className="link-btn" onClick={() => setHide(h => !h)}>{hide ? 'แสดงเลข' : 'ซ่อนเลข'}</button></small>
          {playing ? <>
            <p>ถ้า <b>1 = {T.lo}</b> และ <b>100 = {T.hi}</b><br />อะไรคือ “{T.t}” ระดับ <b className="tk-n">{hide ? '?' : r.nums[myId]}</b></p>
            <div className="tk-word"><input value={draft} maxLength={WORD_MAX} placeholder="พิมพ์คำของคุณ (ติดไว้บนผ้า)" onChange={e => setDraft(e.target.value)} onBlur={saveWord} onKeyDown={e => { if (e.key === 'Enter') saveWord(); }} /><button type="button" className="secondary" disabled={bad || saved} onClick={saveWord}>{saved && draft.trim() ? '✓ ติดแล้ว' : '🏷️ ติดคำ'}</button></div>
            {bad && <div className="wc-err">⚠️ ห้ามบอกเลข! ใช้คำอื่นแทน</div>}
            {!hung ? <button type="button" className="primary wide" onClick={() => put(myId, r.line.length)}>🧺 แขวนผ้า (แล้วค่อยย้ายได้)</button>
              : <button type="button" className={'wide ' + (r.ready[myId] ? 'secondary' : 'primary')} onClick={() => { sfx(sound, 'select'); tx(c => tkReady(c, myId, !r.ready[myId], srvNow)); }}>{r.ready[myId] ? '↩️ ยังไม่พร้อม' : '✅ พร้อมพลิกเลข'}</button>}
          </> : <p>รอโจทย์ก่อน แล้วค่อยคิดคำที่ “แรง” เท่าเลขนี้<br />ใกล้ 1 = อ่อนสุด • ใกล้ 100 = แรงสุด</p>}</div>
      </section>}
      {playing && <section className="tk-side">
        <WhoDone ids={wait} done={id => !!r.ready[id]} av={av} nameOf={nameOf} label="✅ พร้อมพลิกเลข" />
        <small className="hint">พร้อมครบทุกคน = พลิกเลขทันที • ถ้ามีใครย้ายผ้า ทุกคนต้องกดพร้อมใหม่</small>
        {notHung.length > 0 && <div className="tk-wait"><small>ยังไม่แขวน (ผ้าหน้าตาเหมือนกันหมด)</small><div>{notHung.map(id => <span key={id}><Cloth cls="mini" /><b>{nameOf(id)}</b>{!here(room, id) && <em>📴 หลุด</em>}</span>)}</div></div>}
      </section>}
    </div>}

    {drag && <div className="tk-fly" style={{ left: drag.x, top: drag.y, width: drag.w }}><Cloth pat={r.line.includes(drag.id) || drag.gap != null ? r.pat[drag.id] : null} word={r.words[drag.id] || (drag.id === myId ? draft : '')} name={drag.id === myId ? 'คุณ' : nameOf(drag.id)} /></div>}
    {isHost && r.phase !== 'reveal' && <HostBar>
      {playing && r.until > 0 && <button className="secondary" onClick={() => tx(c => tkMore(c, srvNow))}>⏱️ เพิ่ม 1 นาที</button>}
      <button className="secondary" onClick={() => { if (confirm(playing ? 'พลิกเลขเลย? (คนที่ยังไม่แขวนนับว่าพลาด)' : 'สุ่มโจทย์ให้เลย?')) tx(c => (c.round.phase === r.phase && c.round.no === r.no ? tkForce(c, srvNow) : undefined)); }}>{playing ? '⏩ พลิกเลขเลย' : '🎲 สุ่มโจทย์ให้'}</button>
    </HostBar>}
  </div>;
}

// ---------- ห้องรอ ----------
export function TkLobby({ db, roomCode, room, isHost, n }) {
  const set = room.settings?.tk || {};
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/tk`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  return <div className="uc-lobby">
    <label>🧺 เล่นกี่ราว (รอบ) {isHost ? '' : '(หัวหน้าห้องตั้ง)'}</label>
    <select value={set.rounds ?? TK_ROUNDS} disabled={!isHost} onChange={e => save({ rounds: e.target.value === 'all' ? 'all' : +e.target.value })}><option value={1}>1 รอบ</option><option value={3}>3 รอบ</option><option value={5}>5 รอบ</option><option value="all">ครบทุกคนได้เลือกโจทย์ ({n} รอบ)</option></select>
    <label>⏱️ เวลาคิดคำและเรียงผ้าต่อรอบ</label>
    <select value={set.sec ?? TK_SECS} disabled={!isHost} onChange={e => save({ sec: +e.target.value })}><option value={120}>2 นาที</option><option value={180}>3 นาที</option><option value={300}>5 นาที</option><option value={480}>8 นาที</option><option value={0}>ไม่จับเวลา (กดพร้อมครบแล้วพลิก)</option></select>
    <label>🧵 ลายผ้าประจำตัว {PATTERNS.length} ลาย (สุ่มให้คนละลาย ไม่ซ้ำ)</label>
    <div className="tk-pats">{PATTERNS.map((p, i) => <span key={i}><Cloth pat={i} cls="mini" /><small>{p.n}</small></span>)}</div>
  </div>;
}
