// เกม วาดตามสั่ง (type `dr`)
//   1) ทุกคนได้คำคนละคำ วาดโครงร่างพร้อมกันภายในเวลา
//   2) คอมหัวหน้าห้องส่งภาพร่างให้ ComfyUI แต่งเป็นภาพสวย — prompt บอกแค่สไตล์ภาพ AI ต้องเดาเองว่าเป็นรูปอะไร (ยึดโครงร่างเดิม)
//   3) เปิดภาพทีละภาพ ทุกคน (ยกเว้นคนวาด) เลือกคำตอบจากตัวเลือก: คำจริง + คำหลอกจากคลัง 500 คำ
//   คะแนน: ทายถูก +2 (ทายก่อนเปิดภาพร่าง +1) • คนวาดได้ +1 ต่อคนที่ทายถูก
import React, { useEffect, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import { play as sfx } from './sfx.js';
import { shuffle, rint } from './rand.js';
import { Avatar, WhoDone, Outcome, Leaderboard, HostBar, SecH, TimerRing } from './ui.jsx';
import { DR_CATS, DR_WORDS, DR_CAT_OF } from './draw/words.js';
import { DrawPad } from './draw/pad.jsx';
import { comfyOk, genFromSketch, savePic, loadPic, seedOf } from './ai/comfy.js';
import './draw.css';

export const DR_MIN = 2, DR_MAX = 10;
export const DR_SCORE = { guess: 2, early: 1, draw: 1 };
const GRACE = 6000, AI_MS = 150000, REVEAL_MS = 8000;
export const DR_DEF = { secs: 60, rounds: 2, decoys: 5, show: 'ai', gsec: 25 };
// สไตล์ภาพ (prompt บอกแค่สไตล์ ห้ามบอกเนื้อหา) • ผู้ใช้ขอให้เป็นภาพสมจริงอย่างเดียว
export const DR_STYLES = [['photorealistic photograph', 'สมจริง']];
// ให้ AI เดาว่าภาพร่างคืออะไร แล้วสร้างภาพใหม่ทั้งภาพ + ฉากหลังที่เข้ากับของ (ไม่ใช่แค่ลงสีตามเส้น) ยึดแค่ท่าทาง/ตำแหน่งคร่าวๆ
// บทเรียน: Klein 4B เอาคำตัวอย่างใน prompt ไปวาดตรงๆ (ห้ามยกตัวอย่างฉาก) และคำว่า natural lighting / realistic background ทำให้ออกป่าแทบทุกภาพ
const stylePrompt = i => `A real ${DR_STYLES[i % DR_STYLES.length][0]} of the thing drawn in this sketch. Recognize the object, then show it as a real photo inside a full scene that matches that object, with a background chosen to fit it. Do not just color in the sketch lines; keep only the rough pose and layout.`;

const clampSet = (s = {}) => ({
  secs: s.secs === 0 ? 0 : Math.max(15, Math.min(180, +s.secs || DR_DEF.secs)),
  rounds: Math.max(1, Math.min(5, +s.rounds || DR_DEF.rounds)),
  decoys: Math.max(2, Math.min(11, +s.decoys || DR_DEF.decoys)),
  show: s.show === 'both' || s.show === 'end' ? s.show : 'ai',
  gsec: Math.max(10, Math.min(60, +s.gsec || DR_DEF.gsec)),
});
const fix = r => { r.ids = r.ids || []; r.words = r.words || {}; r.sk = r.sk || {}; r.ai = r.ai || {}; r.sty = r.sty || {}; r.ch = r.ch || {}; r.order = r.order || []; r.ans = r.ans || {}; r.pts = r.pts || {}; r.hist = r.hist || []; r.used = r.used || []; r.gone = r.gone || {}; return r; };
const aiOk = (r, id) => !!r.ai[id] && r.ai[id] !== 'x';
export const ownerOf = r => r.order[r.pi];
const guessers = (cur, r) => r.ids.filter(id => id !== ownerOf(r) && !r.gone[id] && cur.players?.[id]);

// คำตอบ + คำหลอก (ครึ่งหนึ่งมาจากหมวดเดียวกัน) สลับตำแหน่ง
export function makeChoices(word, n) {
  const ci = DR_CAT_OF[word]; const same = shuffle(DR_CATS[ci].w.filter(w => w !== word)); const other = shuffle(DR_WORDS.filter(x => x.c !== ci).map(x => x.w));
  const k = Math.ceil(n / 2); const out = [...same.slice(0, k), ...other.slice(0, n - Math.min(k, same.length))].slice(0, n);
  return shuffle([word, ...out]);
}
function newDraw(r, now) {
  const used = new Set(r.used); const pool = shuffle(DR_WORDS.filter(x => !used.has(x.w)).map(x => x.w));
  r.words = {}; r.sty = {}; r.ch = {};
  r.ids.forEach((id, i) => { const w = pool[i] || DR_WORDS[rint(DR_WORDS.length)].w; r.words[id] = w; r.sty[id] = rint(DR_STYLES.length); r.ch[id] = makeChoices(w, r.set.decoys); });
  r.used = [...r.used, ...Object.values(r.words)].slice(-480);
  r.phase = 'draw'; r.at = now; r.until = r.set.secs ? now + r.set.secs * 1000 : 0;
  r.sk = {}; r.ai = {}; r.order = []; r.pi = 0; r.ans = {}; r.last = null;
}
export function makeDrRound(ids, set = {}, number = 1, t0 = Date.now()) {
  const r = { number, kind: 'dr', ids: [...ids], set: clampSet(set), rnd: 1, used: [], pts: {}, hist: [], gone: {}, startedAt: t0 };
  newDraw(r, t0 + 1500); return r;
}

function toAi(r, now) {
  r.ids.forEach(id => { if (!r.sk[id]) r.sk[id] = '-'; });
  r.phase = 'ai'; r.at = now; r.until = now + AI_MS;
  if (aiDone(r)) toGuess(r, now);
}
const aiDone = r => r.ids.every(id => r.sk[id] === '-' || r.ai[id]);
function toGuess(r, now) {
  r.order = shuffle(r.ids.filter(id => r.sk[id] && r.sk[id] !== '-' && !r.gone[id]));
  if (!r.order.length) { r.phase = 'skip'; r.at = now; r.until = now + 4000; return; } // ไม่มีใครวาดเลย
  startPic(r, 0, now);
}
function startPic(r, i, now) { r.phase = 'guess'; r.pi = i; r.at = now; r.until = now + r.set.gsec * 1000; r.ans = {}; }
function reveal(cur, now) {
  const r = cur.round; const o = ownerOf(r); const w = r.words[o];
  const ok = Object.keys(r.ans).filter(id => r.ans[id].w === w); const gain = {};
  ok.forEach(id => { gain[id] = DR_SCORE.guess + (r.ans[id].e ? DR_SCORE.early : 0); });
  if (ok.length) gain[o] = ok.length * DR_SCORE.draw;
  Object.entries(gain).forEach(([id, p]) => { r.pts[id] = (r.pts[id] || 0) + p; });
  r.hist = [...r.hist, { rnd: r.rnd, id: o, w, sk: r.sk[o], ai: aiOk(r, o) ? r.ai[o] : null, st: r.sty[o], ok, n: Object.keys(r.ans).length }];
  r.last = { ok, gain, ans: r.ans };
  r.phase = 'reveal'; r.at = now; r.until = now + REVEAL_MS; return cur;
}
function next(cur, now) {
  const r = cur.round;
  if (r.phase === 'reveal' && r.pi + 1 < r.order.length) { startPic(r, r.pi + 1, now); return cur; }
  if (r.rnd < r.set.rounds) { r.rnd++; newDraw(r, now); return cur; }
  const sc = { ...(cur.scores || {}) }; const pts = {};
  Object.keys(cur.players || {}).forEach(id => { pts[id] = r.pts[id] || 0; sc[id] = (sc[id] || 0) + pts[id]; });
  r.phase = 'done'; r.at = now; cur.status = 'result'; cur.scores = sc; cur.result = { type: 'dr', points: pts };
  return cur;
}
const allSent = (cur, r) => r.ids.filter(id => !r.gone[id] && cur.players?.[id]).every(id => r.sk[id]);

// ---------- การกระทำ (เรียกใน transaction) ----------
export function drSubmit(cur, me, key, now) {
  const r = cur.round && fix(cur.round); if (!r) return; if (cur.status !== 'playing' || r.phase !== 'draw' || !r.ids.includes(me) || r.sk[me]) return;
  r.sk[me] = key || '-'; if (allSent(cur, r)) toAi(r, now); return cur;
}
export function drAi(cur, id, key, now) {
  const r = cur.round && fix(cur.round); if (!r) return; if (cur.status !== 'playing' || (r.phase !== 'draw' && r.phase !== 'ai') || !r.sk[id] || r.sk[id] === '-' || r.ai[id]) return;
  r.ai[id] = key || 'x'; if (r.phase === 'ai' && aiDone(r)) toGuess(r, now); return cur;
}
export function drGuess(cur, me, w, now) {
  const r = cur.round && fix(cur.round); if (!r) return; if (cur.status !== 'playing' || r.phase !== 'guess') return; const o = ownerOf(r);
  if (me === o || !r.ids.includes(me) || r.gone[me] || r.ans[me] || !(r.ch[o] || []).includes(w)) return;
  const early = r.set.show === 'ai' && aiOk(r, o) && now < r.at + r.set.gsec * 500;
  r.ans[me] = { w, e: early || null };
  if (guessers(cur, r).every(id => r.ans[id])) return reveal(cur, now);
  return cur;
}
export function drTick(cur, now) {
  const r = cur.round; if (!r || r.kind !== 'dr' || cur.status !== 'playing') return; fix(r);
  if (r.phase === 'draw' && r.until && now >= r.until + GRACE) { toAi(r, now); return cur; }
  if (r.phase === 'ai' && now >= r.until) { r.ids.forEach(id => { if (r.sk[id] !== '-' && !r.ai[id]) r.ai[id] = 'x'; }); toGuess(r, now); return cur; }
  if (r.phase === 'guess' && now >= r.until) return reveal(cur, now);
  if ((r.phase === 'reveal' || r.phase === 'skip') && now >= r.until) return next(cur, now);
}
export function drForce(cur, now) {
  const r = cur.round && fix(cur.round); if (!r) return; if (cur.status !== 'playing' || r?.kind !== 'dr') return;
  if (r.phase === 'draw') { toAi(r, now); return cur; }
  if (r.phase === 'ai') { r.ids.forEach(id => { if (r.sk[id] !== '-' && !r.ai[id]) r.ai[id] = 'x'; }); toGuess(r, now); return cur; }
  if (r.phase === 'guess') return reveal(cur, now);
  return next(cur, now);
}
export function kickDr(cur, id, now) {
  const r = cur.round && fix(cur.round); if (!r) return; if (cur.status !== 'playing' || cur.players?.[id] || !r.ids.includes(id) || r.gone[id]) return;
  r.gone = { ...r.gone, [id]: true };
  if (r.phase === 'draw' && allSent(cur, r)) toAi(r, now);
  else if (r.phase === 'guess') { if (ownerOf(r) === id) return reveal(cur, now); if (guessers(cur, r).every(x => r.ans[x])) return reveal(cur, now); }
  return cur;
}

// ---------- ภาพจาก Firebase ----------
function Pic({ db, room, k, cls = '', alt = '' }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let on = true; setSrc(null); if (k && k !== '-' && k !== 'x') loadPic(db, room, k).then(u => { if (on) setSrc(u); }); return () => { on = false; }; }, [k]);
  return <div className={'dr-pic ' + cls}>{src ? <img src={src} alt={alt} /> : <span className="dr-pic-wait">🎨</span>}</div>;
}

// ---------- หน้าจอ ----------
export function DrGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, onBack, srvNow }) {
  const r = fix({ ...room.round }); const res = room.status === 'result' && room.result;
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'dr') return; fix(c.round); return f(c); }).then(x => x.committed).catch(() => false);
  const secs = ms => Math.max(0, Math.ceil(ms / 1000));
  const due = !res && r.until && srvNow >= r.until + (r.phase === 'draw' ? GRACE : 0);
  useEffect(() => { if (due) tx(c => drTick(c, srvNow)); }, [due, r.at, r.phase]);

  // ---- ส่งภาพของฉัน (กดเอง หรือหมดเวลาแล้วส่งให้อัตโนมัติ) ----
  const pad = useRef(null); const [sending, setSending] = useState(false); const sentFor = useRef('');
  // gk = รหัสเกมนี้ (มีเวลาเริ่มเกม) กันชื่อภาพซ้ำกับเกมก่อนในห้องเดิม ไม่งั้นเครื่องที่จำภาพเก่าไว้จะโชว์ภาพเก่า
  const gk = `${r.number}${Math.round(r.startedAt || 0).toString(36)}`; const tag = `${gk}.${r.rnd}`; const mine = r.ids.includes(myId) && !r.gone[myId];
  async function submit() {
    if (sentFor.current === tag || !pad.current) return; sentFor.current = tag; setSending(true);
    try {
      const blank = pad.current.blank(); let key = '-';
      if (!blank) { key = `s${gk}_${r.rnd}_${myId}`; await savePic(db, roomCode, key, pad.current.data()); }
      sfx(sound, 'confirm'); await tx(c => drSubmit(c, myId, key, Date.now()));
    } catch (e) { console.warn('dr submit', e); sentFor.current = ''; } finally { setSending(false); }
  }
  useEffect(() => { if (r.phase === 'draw' && mine && !r.sk[myId] && r.until && srvNow >= r.until) submit(); }, [r.phase === 'draw' && r.until && srvNow >= r.until]);

  // ---- คอมหัวหน้าห้อง: ส่งภาพร่างให้ ComfyUI ทีละภาพ (เริ่มทันทีที่มีคนส่ง ไม่ต้องรอหมดเวลา) ----
  const live = useRef(r); live.current = r; const busy = useRef(false); const done = useRef(new Set());
  useEffect(() => {
    if (!isHost || res || (r.phase !== 'draw' && r.phase !== 'ai') || busy.current) return;
    const todo = () => { const x = live.current; return x.ids.find(id => x.sk[id] && x.sk[id] !== '-' && !x.ai[id] && !done.current.has(`${tag}|${id}`)); };
    if (!todo()) return;
    busy.current = true;
    (async () => {
      let id;
      while ((id = todo())) {
        done.current.add(`${tag}|${id}`); const x = live.current; let key = null;
        try {
          if (await comfyOk()) {
            const url = await loadPic(db, roomCode, x.sk[id]);
            const out = url && await genFromSketch(stylePrompt(x.sty[id]), url, { seed: seedOf(`${roomCode}|${tag}|${id}`), name: `dr_${roomCode}_${x.ids.indexOf(id)}.png` });
            if (out) key = await savePic(db, roomCode, `a${gk}_${x.rnd}_${id}`, out);
          }
        } catch (e) { console.warn('dr ai', e); }
        await tx(c => drAi(c, id, key, Date.now()));
      }
      busy.current = false;
    })();
  }, [isHost, r.phase, JSON.stringify(r.sk), JSON.stringify(r.ai)]);

  // โหลดภาพรอบนี้ล่วงหน้าตอนเริ่มทาย
  useEffect(() => { if (r.phase === 'guess') r.order.forEach(id => { loadPic(db, roomCode, r.sk[id]); if (aiOk(r, id)) loadPic(db, roomCode, r.ai[id]); }); }, [r.phase === 'guess' && tag]);
  useEffect(() => { if (r.phase === 'guess') sfx(sound, 'reveal'); }, [r.phase, r.pi]);

  if (res) {
    const top = [...r.ids].sort((a, b) => (r.pts[b] || 0) - (r.pts[a] || 0)); const win = top[0];
    return <div className="dr-game">
      <Outcome art={win === myId ? 'win' : 'medal'} tone={win === myId ? 'good' : ''} title={`🏆 ${nameOf(win)} ได้คะแนนสูงสุด!`}>{r.pts[win] || 0} คะแนนจาก {r.set.rounds} รอบ</Outcome>
      <SecH icon="🖼️">แกลเลอรีภาพทั้งเกม</SecH>
      <div className="dr-gallery">{r.hist.map((h, i) => <div key={i} className="dr-gcard">
        <Pic db={db} room={roomCode} k={h.ai || h.sk} cls="big" />
        <Pic db={db} room={roomCode} k={h.sk} cls="mini" />
        <div className="dr-gcap"><Avatar id={h.id} av={av} size={24} /><b>{h.w}</b><small>{nameOf(h.id)} • ทายถูก {(h.ok || []).length}/{h.n || 0}</small></div>
      </div>)}</div>
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH><Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นรอบใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มรอบใหม่…</div>}
    </div>;
  }

  const head = <div className="round-top"><span className="eyebrow">รอบที่ {r.rnd}/{r.set.rounds}</span><span className="cat-tag">🎨 วาดตามสั่ง</span></div>;
  const live_ids = r.ids.filter(id => !r.gone[id]);

  // ---- วาด ----
  if (r.phase === 'draw') {
    const sent = !!r.sk[myId];
    return <div className="dr-game">
      {head}
      {mine && !sent && <>
        <div className="dr-task">
          <div><small>วาดภาพนี้ (ห้ามเขียนตัวหนังสือ!)</small><b>{r.words[myId]}</b><span className="dr-catchip">{DR_CATS[DR_CAT_OF[r.words[myId]]]?.e} {DR_CATS[DR_CAT_OF[r.words[myId]]]?.n}</span></div>
          {r.until ? <TimerRing secs={secs(r.until - srvNow)} total={r.set.secs} size={64} label="วิ" /> : <span className="dr-nolimit">⏳ ไม่จำกัดเวลา</span>}
        </div>
        <DrawPad ref={pad} key={tag} disabled={sending} />
        <button className="primary wide" disabled={sending} onClick={submit}>{sending ? '⏳ กำลังส่ง…' : '✅ วาดเสร็จแล้ว ส่งภาพ'}</button>
        <p className="hint">วาดแค่โครงร่างก็พอ เดี๋ยว AI แต่งให้สวย — แต่ AI ไม่รู้คำของคุณนะ ต้องดูจากภาพเอาเอง 😉</p>
      </>}
      {(!mine || sent) && <section className="dr-wait">
        <h2>{mine ? '✅ ส่งภาพแล้ว รอเพื่อนวาดให้เสร็จ…' : 'รอผู้เล่นวาดภาพ…'}</h2>
        {r.until ? <TimerRing secs={secs(r.until - srvNow)} total={r.set.secs} size={64} label="วิ" /> : null}
        {mine && r.sk[myId] !== '-' && <Pic db={db} room={roomCode} k={r.sk[myId]} cls="mid" />}
        <AiRow r={r} av={av} nameOf={nameOf} />
      </section>}
      <WhoDone ids={live_ids.filter(id => room.players?.[id])} done={id => !!r.sk[id]} av={av} nameOf={nameOf} label="✏️ ส่งภาพแล้ว" />
      {isHost && <HostTools r={r} room={room} tx={tx} nameOf={nameOf} srvNow={srvNow} />}
    </div>;
  }

  // ---- AI กำลังแต่งภาพ ----
  if (r.phase === 'ai' || r.phase === 'skip') return <div className="dr-game">
    {head}
    <section className="dr-wait">
      {r.phase === 'skip' ? <h2>😶 รอบนี้ไม่มีใครวาดเลย ข้ามไปก่อนนะ</h2> : <><div className="dr-brush">🖌️</div><h2>AI กำลังแต่งภาพ…</h2>
        <p className="hint">AI ไม่รู้ว่าแต่ละคนได้คำอะไร มันเดาจากโครงร่างล้วน ๆ</p></>}
      <AiRow r={r} av={av} nameOf={nameOf} />
    </section>
    {isHost && <HostTools r={r} room={room} tx={tx} nameOf={nameOf} srvNow={srvNow} />}
  </div>;

  // ---- ทาย / เฉลย ----
  const o = ownerOf(r); const word = r.words[o]; const half = r.at + r.set.gsec * 500;
  const hasAi = aiOk(r, o); const showSk = !hasAi || r.set.show === 'both' || r.phase === 'reveal' || (r.set.show === 'ai' && srvNow >= half);
  const myAns = r.ans[myId]; const isOwner = o === myId; const canGuess = r.phase === 'guess' && mine && !isOwner && !myAns;
  const L = r.last || {};
  return <div className="dr-game">
    {head}
    <div className="dr-stage-h"><span>ภาพที่ {r.pi + 1}/{r.order.length}</span>
      {r.phase === 'guess' ? <TimerRing secs={secs(r.until - srvNow)} total={r.set.gsec} size={54} label="วิ" /> : <b className="dr-ans-word">✨ {word}</b>}</div>
    <div className={'dr-stage' + (showSk && hasAi ? ' two' : '')}>
      {hasAi && <div className="dr-frame"><Pic db={db} room={roomCode} k={r.ai[o]} cls="big" /><small>🤖 AI แต่งแบบ{DR_STYLES[r.sty[o] % DR_STYLES.length][1]}</small></div>}
      {showSk ? <div className="dr-frame sk"><Pic db={db} room={roomCode} k={r.sk[o]} cls={hasAi ? 'big' : 'big solo'} /><small>✏️ ภาพร่างต้นฉบับ</small></div>
        : <div className="dr-frame lock"><div><b>🔒 ภาพร่าง</b>{r.set.show === 'end' ? <small>เปิดตอนเฉลย</small>
          : <><small>เปิดใน {secs(half - srvNow)} วิ</small><small>ทายก่อนเปิดได้ +{DR_SCORE.early} โบนัส</small></>}</div></div>}
    </div>
    {r.phase === 'reveal' && <div className="dr-reveal">
      <div className="dr-owner"><Avatar id={o} av={av} size={40} /><div><small>ภาพนี้วาดโดย</small><b>{nameOf(o)}</b></div>{L.gain?.[o] ? <span className="dr-plus">+{L.gain[o]}</span> : null}</div>
      <div className="dr-res">{r.ids.filter(id => id !== o && L.ans?.[id]).map(id => { const a = L.ans[id]; const ok = a.w === word;
        return <span key={id} className={ok ? 'ok' : 'no'}><Avatar id={id} av={av} size={22} />{nameOf(id)}: {a.w}{ok ? ` ✅ +${L.gain[id]}${a.e ? ' ⚡' : ''}` : ' ❌'}</span>; })}
        {!Object.keys(L.ans || {}).length && <small>ไม่มีใครทายเลย 😅</small>}</div>
    </div>}
    {r.phase === 'guess' && <>
      {isOwner ? <div className="dr-mine">🎨 ภาพของคุณเอง! (คำคือ “{word}”) รอเพื่อนทาย — ทายถูกคนละ +{DR_SCORE.draw} ให้คุณ</div>
        : <div className="dr-q">{myAns ? <b>ตอบแล้ว: {myAns.w}{myAns.e ? ' ⚡' : ''}</b> : <b>ภาพนี้คืออะไร?</b>}</div>}
      <div className={'dr-choices' + ((r.ch[o] || []).length > 8 ? ' many' : '')}>{(r.ch[o] || []).map(w => <button key={w} type="button" disabled={!canGuess} className={myAns?.w === w ? 'on' : ''}
        onClick={() => { sfx(sound, 'select'); tx(c => drGuess(c, myId, w, Date.now())); }}>{w}</button>)}</div>
      <WhoDone ids={r.ids.filter(id => id !== o && !r.gone[id] && room.players?.[id])} done={id => !!r.ans[id]} av={av} nameOf={nameOf} label="🤔 ตอบแล้ว" />
    </>}
    <ScoreStrip r={r} av={av} nameOf={nameOf} />
    {isHost && <HostTools r={r} room={room} tx={tx} nameOf={nameOf} srvNow={srvNow} />}
  </div>;
}

function AiRow({ r, av, nameOf }) {
  const ids = r.ids.filter(id => !r.gone[id]);
  return <div className="dr-airow">{ids.map(id => { const s = r.sk[id]; const st = !s ? '✏️' : s === '-' ? '😶' : !r.ai[id] ? '🖌️' : r.ai[id] === 'x' ? '✏️' : '✨';
    return <span key={id} className={'dr-ai-chip' + (s && s !== '-' && !r.ai[id] ? ' busy' : '')} title={nameOf(id)}><Avatar id={id} av={av} size={30} /><b>{st}</b></span>; })}</div>;
}
function ScoreStrip({ r, av, nameOf }) {
  const ids = [...r.ids].sort((a, b) => (r.pts[b] || 0) - (r.pts[a] || 0));
  return <div className="dr-scores">{ids.map(id => <span key={id}><Avatar id={id} av={av} size={22} />{nameOf(id)} <b>{r.pts[id] || 0}</b></span>)}</div>;
}
function HostTools({ r, room, tx, nameOf, srvNow }) {
  const label = { draw: '⏩ หมดเวลาวาดเลย', ai: '⏩ ไม่รอ AI แล้ว', guess: '⏩ เฉลยเลย', reveal: '⏩ ภาพต่อไป', skip: '⏩ ต่อไป' }[r.phase];
  return <HostBar>
    {label && <button className="secondary" onClick={() => tx(c => drForce(c, srvNow))}>{label}</button>}
    {r.ids.filter(id => !room.players?.[id] && !r.gone[id]).map(id => <button key={id} className="secondary" onClick={() => tx(c => kickDr(c, id, srvNow))}>🚪 ตัด {nameOf(id)} ออก</button>)}
  </HostBar>;
}

// ---------- ห้องรอ ----------
export function DrLobby({ db, roomCode, room, isHost, sound }) {
  const s = clampSet(room.settings?.dr || {});
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/dr`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  const [comfy, setComfy] = useState(null);
  useEffect(() => { if (!isHost) return; let on = true; const chk = () => comfyOk().then(v => { if (on) setComfy(v); }); chk(); const t = setInterval(chk, 31000); return () => { on = false; clearInterval(t); }; }, [isHost]);
  const UNL = 185; const secV = s.secs || UNL;
  return <div className="dr-lobby">
    {isHost && <div className={'dr-comfy ' + (comfy ? 'ok' : comfy === false ? 'no' : '')}>{comfy == null ? '⏳ กำลังหา ComfyUI…' : comfy ? '🟢 ComfyUI พร้อม — AI แต่งภาพได้' : '🔴 ไม่พบ ComfyUI ในคอมนี้ — เปิด C:\\AI\\start_comfy_rpg.bat ก่อน (ถ้าไม่เปิด เกมจะใช้ภาพร่างอย่างเดียว)'}</div>}
    <Slider label="⏱️ เวลาวาด" val={secV} min={15} max={UNL} step={5} show={v => v >= UNL ? 'ไม่จำกัด' : `${v} วินาที`} dis={!isHost} on={v => save({ secs: v >= UNL ? 0 : v })} />
    <Slider label="🔁 จำนวนรอบ" val={s.rounds} min={1} max={5} step={1} show={v => `${v} รอบ (วาดคนละ ${v} ภาพ)`} dis={!isHost} on={v => save({ rounds: v })} />
    <Slider label="🎭 จำนวนคำหลอก" val={s.decoys} min={2} max={11} step={1} show={v => `${v} คำ (ตัวเลือก ${v + 1} ช่อง)`} dis={!isHost} on={v => save({ decoys: v })} />
    <Slider label="🤔 เวลาทายต่อภาพ" val={s.gsec} min={10} max={60} step={5} show={v => `${v} วินาที`} dis={!isHost} on={v => save({ gsec: v })} />
    <label>🖼️ ตอนทายให้เห็น</label>
    <div className="dr-mode">
      <button type="button" className={s.show === 'ai' ? 'on' : ''} disabled={!isHost} onClick={() => { sfx(sound, 'select'); save({ show: 'ai' }); }}><b>🤖 ภาพ AI ก่อน</b><small>ภาพร่างเปิดตอนเวลาผ่านไปครึ่งหนึ่ง • ทายก่อนเปิดได้โบนัส +{DR_SCORE.early}</small></button>
      <button type="button" className={s.show === 'both' ? 'on' : ''} disabled={!isHost} onClick={() => { sfx(sound, 'select'); save({ show: 'both' }); }}><b>🖼️ เห็นทั้งสองภาพ</b><small>ภาพ AI กับภาพร่างคู่กันตั้งแต่แรก ทายง่ายกว่า</small></button>
      <button type="button" className={s.show === 'end' ? 'on' : ''} disabled={!isHost} onClick={() => { sfx(sound, 'select'); save({ show: 'end' }); }}><b>🙈 เฉลยภาพร่างตอนจบ</b><small>ทายจากภาพ AI อย่างเดียว ภาพร่างเปิดตอนเฉลย ยากสุด</small></button>
    </div>
  </div>;
}
function Slider({ label, val, min, max, step, show, dis, on }) {
  const [v, setV] = useState(val); useEffect(() => setV(val), [val]);
  return <div className="dr-slider"><label>{label}: <b>{show(v)}</b></label>
    <input type="range" min={min} max={max} step={step} value={v} disabled={dis} onChange={e => setV(+e.target.value)} onPointerUp={() => on(v)} onKeyUp={() => on(v)} /></div>;
}
