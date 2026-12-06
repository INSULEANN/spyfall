// นิทานลูกเต๋า — เกมผจญภัยทอยเต๋า มี AI เป็นผู้เล่าเรื่อง (GM)
// ลำดับ: เลือกอาชีพ → GM เปิดเรื่อง → [ทุกคนเลือกแอ็กชัน → โค้ดทอยเต๋า/ศัตรูสวน → GM เล่า] วน 3 ฉาก (ฉาก 3 = บอส) → บทส่งท้าย
// งาน AI ทำบนเครื่องเดียวต่อครั้ง (ล็อกด้วย round.job) ใครหลุด เครื่องอื่นรับช่วงต่อเมื่องานค้างเกิน JOB_STALE
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ref, runTransaction, get } from 'firebase/database';
import { RotateCcw, Send, SkipForward } from 'lucide-react';
import { play as sfx } from './sfx.js';
import { Avatar, WhoDone, Outcome, SecH, TimerRing, ActionSheet, Leaderboard } from './ui.jsx';
import { CLASSES, CLASS_IDS, ITEMS, MONSTERS, SEEDS, PERSONAS, SCENES, QUICK, STATS, MIN, MAX, art } from './rpg/data.js';
import { fixR, alive, liveEnemies, enemyName, AI_PHASES, JOB_STALE, rpgPick, rpgCname, rpgReady, rpgAct, rpgUnact, rpgTick, rpgForce, rpgClaim, rpgCommitMech, rpgCommitGm, fallbackGm, makeRpgRound, kickRpg } from './rpg/engine.js';
import { parseActions, narrate, summarize, RPG_API } from './rpg/ai.js';
import { makePic, clearPics, loadPic } from './rpg/livepic.js';
import { babble, rpgSfx, playDiceLog, startAmbient, stopAmbient } from './rpg/sound.js';
import './rpg.css';

export { makeRpgRound, kickRpg, MIN as RPG_MIN, MAX as RPG_MAX };
const monImg = m => art('m_' + m);

// ---------- ไอคอน SVG ----------
const ICON = {
  STR: <svg viewBox="0 0 24 24" fill="none" stroke="#ff9b6a" strokeWidth="2.2" strokeLinecap="round"><path d="M14.5 3.5h6v6l-9.5 9.5-6-6z" /><path d="M5 13l6 6M3 21l3-3" /></svg>,
  DEX: <svg viewBox="0 0 24 24" fill="none" stroke="#7fe0c0" strokeWidth="2.2" strokeLinecap="round"><path d="M20 4C11 4 5 10 4 20c4-6 9-9 16-10" /><path d="M8 14h6" /></svg>,
  INT: <svg viewBox="0 0 24 24" fill="none" stroke="#9db8ff" strokeWidth="2.2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
  CHA: <svg viewBox="0 0 24 24" fill="#ffd36b"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" /></svg>,
  HP: <svg viewBox="0 0 24 24" fill="#ff6b81"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z" /></svg>,
  AC: <svg viewBox="0 0 24 24" fill="#b9c3d6"><path d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" /></svg>,
};
const Ico = ({ k }) => <i className="rpg-ico">{ICON[k]}</i>;
const DIE_COL = { CRIT: ['#f0b54a', '#5c3a00'], FUMBLE: ['#ff5a5a', '#4a0b0b'], SUCCESS: ['#6fd38f', '#123d22'], PARTIAL: ['#e3c35a', '#3d3210'], FAIL: ['#8a7fa6', '#262033'] };
const RES_TH = { CRIT: 'สำเร็จสุดๆ!', FUMBLE: 'พังสุดๆ!', SUCCESS: 'สำเร็จ', PARTIAL: 'สำเร็จแต่…', FAIL: 'พลาด' };
function D20({ n, res }) {
  const [c, bg] = DIE_COL[res] || DIE_COL.FAIL;
  return <svg className="rpg-d20" viewBox="0 0 100 100">
    <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill={bg} stroke={c} strokeWidth="4" />
    <polygon points="50,22 76,66 24,66" fill="none" stroke={c} strokeWidth="2" opacity=".7" />
    <path d="M50,3 50,22 M93,27 76,66 M93,73 76,66 M50,97 76,66 M50,97 24,66 M7,73 24,66 M7,27 24,66 M7,27 50,22 M93,27 50,22" stroke={c} strokeWidth="1.5" opacity=".45" />
    <text x="50" y="59" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff">{n}</text>
  </svg>;
}
const Bar = ({ v, max, cls = '' }) => { const p = max > 0 ? Math.max(0, Math.min(100, Math.round(100 * v / max))) : 0; return <div className={'rpg-bar ' + cls + (p <= 33 ? ' low' : '')}><i style={{ width: p + '%' }} /></div>; };
const qLabel = q => QUICK.find(x => x.k === q);

// ข้อความ {id} ในบันทึก → ชื่อผู้เล่น
const fillNames = (t, nameOf) => String(t || '').replace(/\{([^}]+)\}/g, (_, id) => nameOf(id));

// ---------- ล็อบบี้ ----------
// ธีมทั้งหน้าเว็บตามเรื่องที่เลือก (สี ปุ่ม ฟอนต์ พื้นหลัง) — ดู [data-rpg] ใน rpg.css
function useRpgTheme(seed) {
  useEffect(() => { const h = document.documentElement; if (seed && SEEDS[seed]) h.dataset.rpg = seed; else delete h.dataset.rpg; }, [seed]);
  useEffect(() => () => { delete document.documentElement.dataset.rpg; }, []);
}

export function RpgLobby({ db, roomCode, room, isHost, sound }) {
  const set = room.settings?.rpg || {};
  useRpgTheme(set.seed);
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/rpg`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  const pick = (k, v) => { sfx(sound, 'select'); save({ [k]: v }); };
  return <div className="rpg-lobby">
    <label>📖 เรื่องที่จะผจญภัย {isHost ? '' : '(หัวหน้าห้องเลือก)'}</label>
    <div className="rpg-pickrow">
      <button type="button" className={'rpg-pk' + (!set.seed ? ' on' : '')} disabled={!isHost} onClick={() => pick('seed', null)}><span className="rpg-pk-q">🎲</span><b>สุ่มเรื่อง</b></button>
      {Object.entries(SEEDS).map(([k, s]) => <button key={k} type="button" className={'rpg-pk' + (set.seed === k ? ' on' : '')} disabled={!isHost} onClick={() => pick('seed', k)}><img src={art(s.img)} alt="" loading="lazy" /><b>{s.n}</b></button>)}
    </div>
    <p className="rpg-desc">{set.seed && SEEDS[set.seed] ? <><b>📖 {SEEDS[set.seed].n}</b>{SEEDS[set.seed].th}</> : <><b>🎲 สุ่มเรื่อง</b>ระบบจะสุ่ม 1 ใน {Object.keys(SEEDS).length} เรื่องตอนเริ่มเกม ลุ้นกันว่าจะได้ไปผจญภัยที่ไหน</>}</p>
    <label>⏱️ เวลาคิดแอ็กชันต่อรอบ</label>
    <select value={set.act || 90} disabled={!isHost} onChange={e => save({ act: +e.target.value })}>
      {[60, 90, 120, 180].map(s => <option key={s} value={s}>{s} วินาที</option>)}
      <option value={-1}>ไม่จำกัด (รอจนทุกคนส่ง)</option>
    </select>
    {!RPG_API && <div className="warn">⚠️ ยังไม่ได้ตั้งเซิร์ฟเวอร์ AI — GM จะเล่าแบบสั้น ๆ แทน</div>}
  </div>;
}

// ---------- เกม ----------
export function RpgGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, msg, onBack, srvNow }) {
  const r = fixR(JSON.parse(JSON.stringify(room.round || {}))); const res = room.status === 'result' && room.result;
  const userName = nameOf; nameOf = id => r.cname[id] || userName(id); // ใช้ชื่อตัวละครแทนชื่อผู้ใช้ทั้งเกม (รวมที่ส่งให้ AI)
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), c => { if (!c?.round || c.round.kind !== 'rpg') return; fixR(c.round); return f(c); }).then(x => x.committed).catch(() => false);
  const nowRef = useRef(srvNow); nowRef.current = srvNow;
  useRpgTheme(r.seed);
  const nameRef = useRef(nameOf); nameRef.current = nameOf;
  const hostRef = useRef(isHost); hostRef.current = isHost;
  const me = r.chars[myId]; const myAlive = me && me.hp > 0 && !r.gone[myId];
  const secs = ms => Math.max(0, Math.ceil(ms / 1000));

  // หมดเวลา → ไปต่อ (ทุกเครื่องเรียกได้ ใช้ transaction กันซ้ำ)
  const due = !res && (r.phase === 'create' || r.phase === 'act') && r.until && srvNow >= r.until;
  useEffect(() => { if (due) tx(c => rpgTick(c, nowRef.current)); }, [due, r.at, r.phase]);
  useEffect(() => { if (r.phase === 'act' && myAlive) sfx(sound, 'yourTurn'); }, [r.phase === 'act', r.turn]);

  // ---------- งาน AI ----------
  const running = useRef(false);
  const aiPhase = !res && AI_PHASES.includes(r.phase);
  const stale = !r.job || srvNow - r.job.at > JOB_STALE;
  const tick5 = Math.floor(srvNow / 5000);
  useEffect(() => {
    if (!aiPhase || !stale || running.current) return;
    const t = setTimeout(async () => {
      if (running.current) return;
      const jid = myId + '-' + Date.now().toString(36);
      const ok = await tx(c => rpgClaim(c, myId, jid, nowRef.current)); if (!ok) return;
      running.current = true;
      try { await runJob(jid); } catch (e) { console.warn('rpg job', e); } finally { running.current = false; }
    }, isHost ? 200 : 2500 + Math.random() * 2500);
    return () => clearTimeout(t);
  }, [aiPhase, stale, r.phase, r.job?.id, tick5]);

  async function runJob(jid) {
    const snap = async () => fixR((await get(ref(db, `rooms/${roomCode}/round`))).val() || {});
    const nm = id => nameRef.current(id);
    let rr = await snap(); if (rr.job?.id !== jid) return;
    if (rr.phase === 'resolve') {
      const parsed = await parseActions(rr, nm);
      const ok = await tx(c => rpgCommitMech(c, jid, parsed, nowRef.current, Math.random, nm)); if (!ok) return;
      rr = await snap();
    }
    if (!['intro', 'narrate', 'ending'].includes(rr.phase) || rr.job?.id !== jid) return;
    const sumP = rr.phase === 'narrate' ? summarize(rr) : Promise.resolve(null);
    let out;
    try { out = await narrate(rr, nm); } catch (e) { out = { gm: fallbackGm(rr), meta: { provider: 'fallback', error: String(e.message || e) } }; }
    // ภาพสด (เฉพาะเจ้าของห้อง: ComfyUI อยู่คอมเขา) • รอภาพเสร็จแล้วค่อยปล่อยคำเล่าพร้อมกัน
    const picP = (async () => {
      if (!hostRef.current || !out.gm?.pic) return null;
      if (rr.phase === 'intro') await clearPics(db, roomCode);
      const mons = [...liveEnemies(rr).map(u => rr.enemies[u].m), ...(Array.isArray(out.gm.spawn) ? out.gm.spawn : [])];
      if (rr.scene >= SCENES && rr.phase !== 'ending') mons.push(S0(rr).boss);
      return makePic(db, roomCode, rr, out.gm.pic, mons);
    })();
    const pic = await picP;
    const summary = await sumP;
    const idOfName = s => { const t = String(s || '').trim(); const ids = Object.keys(rr.chars); return ids.find(id => nm(id) === t) || ids.find(id => t && (t.includes(nm(id)) || nm(id).includes(t))) || null; };
    await tx(c => rpgCommitGm(c, jid, out.gm, { ...out.meta, summary, pic }, nowRef.current, idOfName));
  }

  // ---------- เลื่อนบันทึกลงล่างสุด ----------
  const logRef = useRef(null); const lastT = r.log.length ? r.log[r.log.length - 1].t : 0;
  useEffect(() => { const el = logRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }, [lastT, r.phase]);
  // เสียงเหตุการณ์ใหม่ล่าสุดในบันทึก (เฉพาะของใหม่ ไม่เล่นย้อนตอนเปิดหน้า)
  const heard = useRef(lastT);
  const [pop, setPop] = useState(null); // ป๊อปอัพเต็มจอตอนทอยเต๋า (เฉพาะผลใหม่)
  useEffect(() => {
    const fresh = r.log.filter(e => e.t > heard.current); heard.current = lastT; if (!fresh.length) return;
    fresh.forEach(L => {
      if (L.k === 'dice') { playDiceLog(sound, L); setPop(L); }
      else if (L.k === 'spawn') rpgSfx(sound, L.boss ? 'bossRoar' : 'roar');
      else if (L.k === 'scene') rpgSfx(sound, 'scene');
      else if (L.k === 'gm') { rpgSfx(sound, 'page'); if (L.loot) setTimeout(() => rpgSfx(sound, 'loot'), 600); if (L.hurt) setTimeout(() => rpgSfx(sound, 'hurt'), 400); }
    });
  }, [lastT]);
  // เสียงบรรยากาศประจำฉาก (ปิดได้ เก็บค่าไว้ในเครื่อง)
  const [ambOn, setAmbOn] = useState(() => { try { return localStorage.getItem('rpg-amb') !== '0'; } catch { return true; } });
  const bossNow = r.scene >= SCENES && !!r.bossUp && !res;
  // เสียงพึมพำตอนคำเล่าขึ้นทีละคำ (เปิด/ปิดได้ เก็บในเครื่อง)
  const [talkOn, setTalkOn] = useState(() => { try { return localStorage.getItem('rpg-talk') !== '0'; } catch { return true; } });
  const toggleTalk = () => setTalkOn(v => { try { localStorage.setItem('rpg-talk', v ? '0' : '1'); } catch { /* */ } return !v; });
  babbleOn = !!sound && talkOn;
  useState(() => { r.log.forEach(e => { if (e.k === 'gm') typedSet.add(e.t); }); }); // คำเล่าที่มีอยู่ตอนเปิดหน้า ไม่ต้องพิมพ์ซ้ำ
  useEffect(() => { if (sound && ambOn && !res) startAmbient(r.seed, { boss: bossNow }); else stopAmbient(); }, [sound, ambOn, !!res, r.seed, bossNow]);
  useEffect(() => () => stopAmbient(), []);
  const toggleAmb = () => setAmbOn(v => { try { localStorage.setItem('rpg-amb', v ? '0' : '1'); } catch { /* */ } return !v; });

  useEffect(() => { if (res) sfx(sound, res.win ? 'win' : 'lose'); }, [!!res]);
  const S = SEEDS[r.seed] || SEEDS.temple; const P = PERSONAS[r.persona] || PERSONAS.fun;
  picRoom = { db, roomCode }; // ให้ GmEntry โหลดภาพสดของห้องนี้

  // ---------- หน้าเลือกอาชีพ ----------
  if (r.phase === 'create') {
    const ids = r.ids.filter(id => !r.gone[id]); const myPick = r.picks[myId];
    return <div className="rpg">
      <Hero S={S} P={P} r={r} amb={sound ? ambOn : null} onAmb={toggleAmb} talk={talkOn} onTalk={toggleTalk} />
      <div className="rpg-create-h"><div><b>เลือกอาชีพของคุณ</b><small>เลือกแล้วกด “พร้อม” — ครบทุกคนเริ่มผจญภัยเลย</small></div><TimerRing secs={secs(r.until - srvNow)} total={60} size={58} /></div>
      {r.ids.includes(myId) && <CharName key={myId} init={r.cname[myId] || ''} cls={myPick} onSave={n => tx(c => rpgCname(c, myId, n))} />}
      <div className="rpg-classes">{CLASS_IDS.map(k => { const C = CLASSES[k]; const who = ids.filter(id => r.picks[id] === k);
        return <button key={k} type="button" className={'rpg-class' + (myPick === k ? ' on' : '')} disabled={!r.ids.includes(myId)} onClick={() => { sfx(sound, 'select'); tx(c => rpgPick(c, myId, k)); }}>
          <img src={art(C.img)} alt="" />
          <div className="rpg-class-b"><b>{C.n}</b><small>{C.blurb}</small>
            <div className="rpg-stats"><span><Ico k="HP" />{C.hp}</span><span><Ico k="AC" />{C.ac}</span>{Object.keys(STATS).map(s => <span key={s}><Ico k={s} />{C[s] >= 0 ? '+' : ''}{C[s]}</span>)}</div>
            <em>✨ {C.skill.n}: {C.skill.d}</em>
            {who.length > 0 && <div className="rpg-who">{who.map(id => <Avatar key={id} id={id} av={av} size={24} />)}</div>}
          </div>
        </button>; })}</div>
      <WhoDone ids={ids} done={id => r.ready[id]} av={av} nameOf={nameOf} label="พร้อมแล้ว" />
      {r.ids.includes(myId) && <button className={'primary wide' + (r.ready[myId] ? ' ghost' : '')} onClick={() => { sfx(sound, 'confirm'); tx(c => rpgReady(c, myId, !r.ready[myId], nowRef.current)); }}>{r.ready[myId] ? '✋ ยกเลิกพร้อม' : `✅ พร้อม (${CLASSES[myPick]?.n || ''})`}</button>}
      {isHost && <button className="link-btn" onClick={() => tx(c => rpgForce(c, nowRef.current))}><SkipForward size={14} /> เริ่มเลย ไม่รอ</button>}
    </div>;
  }

  // ---------- ผลจบเกม ----------
  const lastGm = [...r.log].reverse().find(e => e.k === 'gm');
  if (res) {
    return <div className="rpg">
      <Hero S={S} P={P} r={r} amb={sound ? ambOn : null} onAmb={toggleAmb} talk={talkOn} onTalk={toggleTalk} />
      <Outcome art={res.win ? 'win' : 'lose'} tone={res.win ? 'good' : ''} title={res.win ? '🏆 ภารกิจสำเร็จ!' : '💀 ปาร์ตี้พ่ายแพ้…'}>{res.win ? `ปราบ ${MONSTERS[S.boss].n} ได้ใน ${r.turn} รอบ` : `ไปถึงฉาก ${r.scene}/${SCENES} ใน ${r.turn} รอบ`}</Outcome>
      {lastGm && <GmEntry e={lastGm} P={P} nameOf={nameOf} />}
      <SecH icon="🛡️">ปาร์ตี้</SecH>
      <Party r={r} av={av} nameOf={nameOf} myId={myId} />
      <SecH icon="🏅">คะแนนสะสม {res.win ? '(ชนะได้คนละ +3)' : ''}</SecH><Leaderboard players={players} scores={scores} points={res.points || {}} myId={myId} av={av} />
      <details className="rpg-full"><summary>📜 อ่านเรื่องย้อนหลัง</summary><Log r={r} P={P} nameOf={nameOf} /></details>
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วผจญภัยใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มการผจญภัยใหม่…</div>}
    </div>;
  }

  // ---------- ระหว่างเล่น ----------
  const acting = r.phase === 'act'; const myAct = r.acts[myId];
  const thinking = AI_PHASES.includes(r.phase);
  return <div className="rpg">
    <Hero S={S} P={P} r={r} amb={sound ? ambOn : null} onAmb={toggleAmb} talk={talkOn} onTalk={toggleTalk} />
    <Foes r={r} />
    {pop && <RollPop key={pop.t} e={pop} nameOf={nameOf} onClose={() => setPop(null)} />}
    <div className="rpg-log" ref={logRef}><Log r={r} P={P} nameOf={nameOf} typeLast={!(acting && myAlive && !myAct)} />
      {thinking && <div className="rpg-think"><img src={art(P.img)} alt="" /><span>{r.phase === 'resolve' ? '🎲 กำลังทอยเต๋า…' : r.phase === 'ending' ? '📜 กำลังเขียนบทส่งท้าย…' : `${P.n} กำลังเล่าเรื่อง`}<i>•</i><i>•</i><i>•</i></span>
        {r.job && srvNow - r.job.at > 20000 && <small>ช้ากว่าปกติ… {srvNow - r.job.at > JOB_STALE ? 'กำลังให้เครื่องอื่นรับช่วงต่อ' : 'รอ AI ตอบอยู่'}</small>}</div>}
    </div>
    {acting && <div className="rpg-actbar">
      <WhoDone ids={alive(r)} done={id => r.acts[id]} av={av} nameOf={nameOf} label="ตัดสินใจแล้ว" />
      {r.until ? <TimerRing secs={secs(r.until - srvNow)} total={r.actMs / 1000} size={52} /> : <span className="rpg-nolimit">⏳ ไม่จำกัดเวลา</span>}
    </div>}
    {acting && myAlive && myAct && <div className="rpg-sent">✅ ส่งแล้ว: {qLabel(myAct.q)?.e || '✍️'} {myAct.text || qLabel(myAct.q)?.n} <button className="link-btn" onClick={() => tx(c => rpgUnact(c, myId))}>เปลี่ยนใจ</button></div>}
    {acting && !myAlive && me && <div className="rpg-sent down">😵 คุณสลบอยู่ — รอเพื่อนใช้ยาหรือแสงรักษาช่วย</div>}
    <SecH icon="🛡️">ปาร์ตี้</SecH>
    <Party r={r} av={av} nameOf={nameOf} myId={myId} />
    {isHost && r.ids.filter(id => !room.players?.[id] && !r.gone[id]).map(id => <button key={id} className="secondary" onClick={() => tx(c => kickRpg(c, id, nowRef.current))}>🚪 ตัด {nameOf(id)} ออก (หลุดไปแล้ว)</button>)}
    {isHost && (acting || (thinking && r.job && srvNow - r.job.at > 25000)) && <button className="link-btn" onClick={() => tx(c => rpgForce(c, nowRef.current))}><SkipForward size={14} /> {acting ? 'ไม่รอแล้ว ไปต่อเลย' : 'AI ค้าง — ลองใหม่'}</button>}
    <ActionSheet full open={acting && myAlive && !myAct} k={r.turn} icon="🎲" title={`รอบ ${r.turn + 1} — จะทำอะไร?`} sub={`${CLASSES[me?.cls]?.n || ''} • HP ${me?.hp}/${me?.max}`} secs={r.until ? secs(r.until - srvNow) : null} total={r.until ? r.actMs / 1000 : 0}>
      <ActPanel r={r} myId={myId} last={lastGm} sound={sound} onSend={a => { sfx(sound, 'confirm'); tx(c => rpgAct(c, myId, a, nowRef.current)); }} />
    </ActionSheet>
  </div>;
}

const S0 = r => SEEDS[r.seed] || SEEDS.temple;
// ช่องตั้งชื่อตัวละคร + ปุ่มสุ่มชื่อตามอาชีพ (บันทึกเมื่อพิมพ์หยุด/ออกจากช่อง)
const NAME_IDEAS = {
  warrior: ['ขุนศึกเหล็กไหล', 'พยัคฆ์ดาบคู่', 'ยอดขุนพลมังกร', 'นายทองดีฟันขาว'],
  rogue: ['เงาจันทร์', 'ไอ้เสือแมวดำ', 'นางนกต่อ', 'มือไวไร้เงา'],
  mage: ['ฤๅษีเพลิงกาฬ', 'นางมณีเมขลา', 'จอมเวทคาถาดำ', 'อาจารย์ไฟพยัคฆ์'],
  cleric: ['หลวงพี่แสงทอง', 'แม่หมอมณีจันทร์', 'พราหมณ์จันทร์เพ็ญ', 'ผู้เฒ่าใบบุญ'],
};
function CharName({ init, cls, onSave }) {
  const [v, setV] = useState(init); const saved = useRef(init);
  const save = n => { if (n !== saved.current) { saved.current = n; onSave(n); } };
  useEffect(() => { const t = setTimeout(() => save(v.trim()), 700); return () => clearTimeout(t); }, [v]);
  const roll = () => { const list = NAME_IDEAS[cls] || Object.values(NAME_IDEAS).flat(); const n = list[Math.floor(Math.random() * list.length)]; setV(n); save(n); };
  return <div className="rpg-cname"><label>🎭 ชื่อตัวละครของคุณ <small>(GM จะเรียกชื่อนี้ในเรื่อง)</small></label>
    <div><input value={v} maxLength={20} placeholder="เช่น ขุนศึกเหล็กไหล" onChange={e => setV(e.target.value)} onBlur={() => save(v.trim())} />
      <button type="button" className="secondary" onClick={roll} title="สุ่มชื่อ">🎲</button></div></div>;
}
// ภาพสดของคำเล่าแต่ละตอน (rpgpic/{ห้อง}/{key}) — ห้องปัจจุบันตั้งไว้ใน RpgGame
let picRoom = null;
// โหลดภาพ: ready = พร้อมเริ่มพิมพ์คำเล่า (มีภาพแล้ว / ไม่มีภาพ / รอเกิน 4 วิ)
function usePic(k) {
  const [url, setUrl] = useState(null); const [late, setLate] = useState(false);
  useEffect(() => {
    let on = true; setUrl(null); setLate(false); if (!k) return;
    const t = setTimeout(() => on && setLate(true), 4000);
    if (picRoom) loadPic(picRoom.db, picRoom.roomCode, k).then(u => { if (on) u ? setUrl(u) : setLate(true); }); else setLate(true);
    return () => { on = false; clearTimeout(t); };
  }, [k]);
  return { url, ready: !k || !!url || late };
}
const PicImg = ({ url }) => url ? <img src={url} alt="" style={{ display: 'block', width: '100%', aspectRatio: '3 / 2', objectFit: 'cover', borderRadius: 12, margin: '0 0 10px' }} /> : null;

function Hero({ S, P, r, amb, onAmb, talk, onTalk }) {
  return <div className="rpg-hero" style={{ backgroundImage: `url(${art(S.img)})` }}>
    <div className="rpg-hero-t"><b>{S.n}</b>
      <span className="rpg-pips">{Array.from({ length: SCENES }, (_, i) => <i key={i} className={i + 1 < r.scene || (r.win && i + 1 === r.scene) ? 'done' : i + 1 === r.scene && r.phase !== 'create' ? 'now' : ''}>{i + 1 === SCENES ? '👑' : i + 1}</i>)}</span>
      {amb != null && <button type="button" className="rpg-amb" onClick={onAmb}>{amb ? '🔊 เสียงบรรยากาศ: เปิด' : '🔇 เสียงบรรยากาศ: ปิด'}</button>}
      {amb == null && <small className="rpg-mute">🔇 เสียงเว็บปิดอยู่ — เปิดที่ปุ่มลำโพงมุมขวาบน</small>}
      {onTalk && <button type="button" className="rpg-amb" onClick={onTalk}>{talk ? '🗣️ เสียงพึมพำ: เปิด' : '🔇 เสียงพึมพำ: ปิด'}</button>}
      {r.phase !== 'create' && <small>รอบ {r.turn} • ฉาก {r.scene}/{SCENES}{r.scene === SCENES ? ' — บอส!' : ''}</small>}</div>
    <div className="rpg-gm"><img src={art(P.img)} alt="" /><small>{P.n}</small></div>
  </div>;
}

function Foes({ r }) {
  const L = liveEnemies(r); if (!L.length) return null;
  return <div className="rpg-foes">{L.map(u => { const e = r.enemies[u]; const M = MONSTERS[e.m];
    return <div key={u} className={'rpg-foe' + (M.boss ? ' boss' : '')}><img src={monImg(e.m)} alt="" /><b>{M.boss ? '👑 ' : ''}{enemyName(r, u)}</b><Bar v={e.hp} max={e.max} cls="foe" /><small>{e.hp}/{e.max} • <Ico k="AC" />{M.ac}</small></div>; })}</div>;
}

function Party({ r, av, nameOf, myId }) {
  return <div className="rpg-party">{Object.keys(r.chars).filter(id => !r.gone[id]).map(id => { const c = r.chars[id]; const C = CLASSES[c.cls];
    const items = Object.entries(c.items || {}).filter(([, n]) => n > 0);
    return <div key={id} className={'rpg-pc' + (c.hp <= 0 ? ' down' : '') + (id === myId ? ' me' : '') + (r.acts[id] ? ' acted' : '')}>
      <div className="rpg-pc-img"><img src={art(C.img)} alt="" /><span className="rpg-pc-av"><Avatar id={id} av={av} size={26} /></span>{c.hp <= 0 && <em>สลบ</em>}{r.phase === 'act' && r.acts[id] && <i className="rpg-ok">✓</i>}</div>
      <div className="rpg-pc-b"><b>{nameOf(id)}</b><small>{C.n}</small>
        <Bar v={c.hp} max={c.max} /><small><Ico k="HP" />{c.hp}/{c.max} <Ico k="AC" />{c.ac}</small>
        <div className="rpg-items">{items.map(([k, n]) => <span key={k} title={ITEMS[k].n}>{ITEMS[k].e}{n > 1 ? '×' + n : ''}</span>)}<span className={'rpg-cd' + (c.cd > 0 ? ' wait' : '')} title={C.skill.d}>✨{c.cd > 0 ? c.cd : ''}</span></div>
      </div>
    </div>; })}</div>;
}

// ---------- คำเล่าขึ้นทีละคำ (ซ้าย→ขวา) + เสียงพึมพำ ----------
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
const typedSet = new Set();   // e.t ของคำเล่าที่แสดงครบแล้ว (ไม่พิมพ์ซ้ำ)
let babbleOn = false;          // ตั้งจาก RpgGame: เปิดเสียง + ปุ่มเสียงพึมพำเปิด
// mode: 'wait' = ยังไม่โชว์ • 'play' = ไล่ทีละคำ • 'show' = โชว์ครบ  → คืนจำนวนตัวอักษรที่โชว์
function useReveal(text, mode, voice, onDone) {
  const [n, setN] = useState(mode === 'show' ? text.length : 0);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (mode === 'show') { setN(text.length); return; }
    setN(0); if (mode !== 'play') return;
    const toks = SEG ? [...SEG.segment(text)].map(s => [s.segment, s.isWordLike]) : text.split(/(\s+)/).filter(Boolean).map(s => [s, /\S/.test(s)]);
    let i = 0, pos = 0, tm;
    const step = () => {
      if (i >= toks.length) { done.current?.(); return; }
      const [s, word] = toks[i++]; pos += s.length; setN(pos);
      if (word && babbleOn) babble(voice);
      const d = /\n/.test(s) ? 600 : /^\s+$/.test(s) ? 150 : /[!?…."”]/.test(s) ? 280 : 60 + Math.min(90, s.length * 10);
      tm = setTimeout(step, d);
    };
    tm = setTimeout(step, 150);
    return () => clearTimeout(tm);
  }, [text, mode]);
  return n;
}
// คำเล่า + ภาพ + คำพูด NPC: รอภาพโหลดก่อน แล้วค่อยไล่ข้อความทีละคำ จากนั้นไล่คำพูด NPC ทีละคน
function Narr({ e, typing, onDone }) {
  const { url, ready } = usePic(e.pic);
  const fresh = !!typing && !typedSet.has(e.t);
  const [skip, setSkip] = useState(false);
  const [step, setStep] = useState(0); // 0 = คำเล่า, 1.. = NPC คนที่ step
  const flat = paras(e.text).join('\n'); const npc = e.npc || [];
  const play = fresh && !skip;
  const finish = () => { typedSet.add(e.t); onDone?.(); };
  const n = useReveal(flat, !play ? 'show' : !ready ? 'wait' : step === 0 ? 'play' : 'show', 'gm', () => npc.length ? setStep(1) : finish());
  const all = !play || step > npc.length;
  return <div onClick={() => { if (!all) { setSkip(true); finish(); } }}>
    <PicImg url={url} />
    {play && !ready && <small className="rpg-skip">🎨 กำลังโหลดภาพ…</small>}
    <Paras text={e.text} n={n} caret={play && ready && step === 0} />
    {npc.map((x, i) => (!play || i + 1 <= step) && <NpcLine key={i} x={x} mode={!play || i + 1 < step ? 'show' : 'play'} onDone={() => { setStep(i + 2); if (i + 1 === npc.length) finish(); }} />)}
    {!all && ready && <small className="rpg-skip">แตะเพื่ออ่านทั้งหมด</small>}
  </div>;
}
function NpcLine({ x, mode, onDone }) {
  const n = useReveal(x.line || '', mode, 'npc', onDone);
  return <div className="rpg-npc"><b>🗣️ {x.name}</b><span>“{(x.line || '').slice(0, n)}{n < (x.line || '').length ? '▍' : '”'}</span></div>;
}
// แบ่งคำเล่าเป็นย่อหน้าสั้น ๆ: ใช้บรรทัดว่างที่ AI ใส่มา ถ้าไม่มีก็ตัดตามช่องว่าง (~110 ตัวอักษร/ย่อหน้า)
function paras(text) {
  const t = String(text || '').trim(); if (!t) return [];
  if (/\n/.test(t)) return t.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const out = []; let cur = '';
  for (const w of t.split(/ +/)) { cur = cur ? cur + ' ' + w : w; if (cur.length >= 110) { out.push(cur); cur = ''; } }
  if (cur) { if (out.length && cur.length < 40) out[out.length - 1] += ' ' + cur; else out.push(cur); }
  return out;
}
// n = จำนวนตัวอักษรที่พิมพ์ออกมาแล้ว (เอฟเฟกต์พิมพ์ทีละนิด)
function Paras({ text, n = Infinity, caret }) {
  let left = n;
  const ps = paras(text).map((p, i) => { const s = p.slice(0, Math.max(0, left)); left -= p.length + 1; return s ? <p key={i}>{s}</p> : null; }).filter(Boolean);
  if (caret) ps.push(<span key="c" className="rpg-caret">▍</span>);
  return <div className="rpg-paras">{ps}</div>;
}
function GmEntry({ e, P, nameOf, typing }) {
  const [done, setDone] = useState(!typing || typedSet.has(e.t));
  return <div className="rpg-e gm"><img className="rpg-e-gm" src={art(P.img)} alt="" />
    <div><Narr e={e} typing={typing} onDone={() => setDone(true)} />
      {done && (e.hurt || []).map((h, i) => <span key={'h' + i} className="rpg-chip bad">💔 {nameOf(h.id)} −{h.amt} {h.reason && `(${h.reason})`}</span>)}
      {done && (e.loot || []).map((l, i) => <span key={'l' + i} className="rpg-chip good">🎁 {nameOf(l.id)} ได้ {ITEMS[l.item].e} {ITEMS[l.item].n}</span>)}
      {e.by && <small className="rpg-meta">{e.by === 'fallback' ? '⚠️ AI ไม่ตอบ — เล่าแทนอัตโนมัติ' : `${e.by} · ${e.model || ''}`}</small>}
    </div></div>;
}
// ป๊อปอัพเต็มจอ: เต๋าหมุน (เลขสุ่มวิ่ง) แล้วค่อยหยุดที่เลขจริง + ผล • แตะเพื่อปิด
const ROLLED = d => d.kind === 'attack' || d.kind === 'skill' || d.kind === 'check';
function RollPop({ e, nameOf, onClose }) {
  const list = e.list || []; const dice = list.filter(ROLLED); const other = list.filter(d => !ROLLED(d) && d.kind !== 'none');
  const SPIN = 1100, STEP = 450; const landAt = i => SPIN + i * STEP;
  const [t, setT] = useState(0);
  useEffect(() => { const t0 = Date.now(); const iv = setInterval(() => setT(Date.now() - t0), 70); return () => clearInterval(iv); }, []);
  const end = landAt(Math.max(0, dice.length - 1)) + 2200 + other.length * 400 + (e.foes || []).length * 500;
  useEffect(() => { const k = setTimeout(onClose, end); return () => clearTimeout(k); }, []);
  if (!dice.length && !other.length && !(e.foes || []).length) return null;
  const allIn = t >= landAt(Math.max(0, dice.length - 1));
  return <div className="rpg-pop" onClick={onClose}>
    <div className={'rpg-pop-dice' + (dice.length > 2 ? ' many' : '')}>{dice.map((d, i) => {
      const landed = t >= landAt(i); const fake = 1 + Math.floor(Math.random() * 20);
      return <div key={i} className={'rpg-pop-die' + (landed ? ' landed ' + d.res : ' spin')}>
        <b className="who">{nameOf(d.id)} {d.skill ? `✨${d.skill}` : d.kind === 'attack' ? '⚔️' : ''}</b>
        <D20 n={landed ? d.nat : fake} res={landed ? d.res : 'FAIL'} />
        {landed ? <>
          <div className="res">{RES_TH[d.res]}</div>
          <small><Ico k={d.stat} />{STATS[d.stat]} {d.nat}{d.mod >= 0 ? '+' : ''}{d.mod} = <b>{d.tot}</b> vs {d.kind === 'check' ? 'ยาก ' : 'เกราะ '}{d.dc}</small>
          {d.tname && <small>→ {d.tname}{d.dmg ? <> • <b className="dmg">−{d.dmg}</b></> : ''}{d.dead ? ' 💀 ล้ม!' : ''}</small>}
        </> : <div className="res">กำลังทอย…</div>}
      </div>;
    })}</div>
    {allIn && (other.length > 0 || (e.foes || []).length > 0) && <div className="rpg-pop-rest">
      <DiceEntry e={{ list: other, foes: e.foes }} nameOf={nameOf} />
    </div>}
    <small className="rpg-pop-tap">แตะเพื่อปิด</small>
  </div>;
}
function DiceEntry({ e, nameOf }) {
  return <div className="rpg-e dice">
    <div className="rpg-dice">{(e.list || []).map((d, i) => {
      if (d.kind === 'attack' || d.kind === 'skill' || d.kind === 'check') return <div key={i} className={'rpg-die ' + d.res} style={{ animationDelay: i * 0.12 + 's' }}>
        <D20 n={d.nat} res={d.res} />
        <div><b>{nameOf(d.id)} {d.skill ? `✨${d.skill}` : d.kind === 'attack' ? '⚔️' : ''}</b> {RES_TH[d.res]}
          <small><Ico k={d.stat} />{STATS[d.stat]} {d.nat}{d.mod >= 0 ? '+' : ''}{d.mod} = {d.tot} vs {d.kind === 'check' ? 'ยาก ' : 'เกราะ '}{d.dc}</small>
          {d.tname && <small>→ {d.tname}{d.dmg ? <> • <b className="dmg">−{d.dmg}</b></> : ''}{d.dead ? ' 💀 ล้ม!' : ''}{d.splash ? ` • 🔥${d.splash.tname} −${d.splash.dmg}${d.splash.dead ? ' 💀' : ''}` : ''}</small>}
        </div></div>;
      const txt = d.kind === 'heal' ? `💚 ${nameOf(d.id)} ${d.skill ? 'แสงรักษา' : '🧪 ยา'} → ${nameOf(d.to)} +${d.amt}` : d.kind === 'defend' ? `🛡️ ${nameOf(d.id)} ตั้งการ์ดป้องกัน` : d.kind === 'bomb' ? `💣 ${nameOf(d.id)} ปาระเบิดใส่ ${d.tname} −${d.dmg}${d.dead ? ' 💀' : ''}` : d.kind === 'charm' ? `📿 ${nameOf(d.id)} ผูกตะกรุด เกราะ +2` : d.kind === 'none' ? (d.open ? `🎯 ${nameOf(d.id)} เปิดตัวให้ศัตรูฟัน (โดนแน่!)` : `💭 ${nameOf(d.id)} ไม่ทอย (แค่สวมบทบาท)`) : `🎒 ${nameOf(d.id)} ค้นกระเป๋า แต่ไม่มีของ`;
      return <div key={i} className="rpg-die plain" style={{ animationDelay: i * 0.12 + 's' }}>{txt}</div>;
    })}</div>
    {(e.foes || []).length > 0 && <div className="rpg-foehits">{e.foes.map((f, i) => <span key={i} className={f.hit ? 'hit' : ''}>👹 {f.name} → {nameOf(f.to)}: {f.hit ? <b>−{f.dmg}{f.down ? ' 😵 สลบ!' : ''}</b> : 'พลาด'}</span>)}</div>}
  </div>;
}
function Log({ r, P, nameOf, typeLast }) {
  const lastGmIdx = r.log.map(e => e.k).lastIndexOf('gm');
  return <>{r.log.map((e, i) => {
    const key = e.t + '-' + i;
    if (e.k === 'gm') return <GmEntry key={key} e={e} P={P} nameOf={nameOf} typing={typeLast && i === lastGmIdx} />;
    if (e.k === 'dice') return <DiceEntry key={key} e={e} nameOf={nameOf} />;
    if (e.k === 'acts') return <div key={key} className="rpg-e acts">{(e.list || []).map(a => <span key={a.id}><b>{nameOf(a.id)}</b> {qLabel(a.q)?.e || '✍️'} {a.text || qLabel(a.q)?.n}</span>)}</div>;
    if (e.k === 'spawn') return <div key={key} className={'rpg-e spawn' + (e.boss ? ' boss' : '')}>{e.boss ? '👑 บอสปรากฏตัว!' : '⚠️ ศัตรูโผล่มา!'} <span>{(e.list || []).map(u => r.enemies[u] ? enemyName(r, u) : '').filter(Boolean).join(', ') || '—'}</span></div>;
    if (e.k === 'scene') return <div key={key} className="rpg-e scene"><span>ฉาก {e.n}{e.n === SCENES ? ' — ศึกสุดท้าย' : ''}</span>{e.rest?.length ? <small>🔥 พักรอบกองไฟ: ทุกคนฟื้นพลัง</small> : null}</div>;
    return <div key={key} className="rpg-e sys">{fillNames(e.text, nameOf)}</div>;
  })}</>;
}

function ActPanel({ r, myId, last, sound, onSend }) {
  const c = r.chars[myId]; const C = CLASSES[c.cls]; const L = liveEnemies(r);
  const [mode, setMode] = useState(null); const [text, setText] = useState('');
  const items = Object.entries(c.items || {}).filter(([, n]) => n > 0);
  const quick = q => {
    if ((q === 'attack' || (q === 'skill' && c.cls !== 'cleric')) && L.length > 1) return setMode(q);
    if (q === 'item' && items.length) return setMode('item');
    onSend({ q, target: L[0] || null, item: items[0]?.[0] || null });
  };
  return <div className="rpg-act">
    {(last?.text || last?.npc?.length) && <div className="rpg-act-last"><Narr key={last.t} e={last} typing /></div>}
    <div className="rpg-act-side">{L.length > 0 && <Foes r={r} />}
    {mode === 'attack' || mode === 'skill' ? <><b className="rpg-act-h">{mode === 'skill' ? `✨ ${C.skill.n} ใส่ตัวไหน?` : '⚔️ โจมตีตัวไหน?'}</b>
      <div className="rpg-targets">{L.map(u => { const e = r.enemies[u]; return <button key={u} type="button" onClick={() => onSend({ q: mode, target: u })}><img src={monImg(e.m)} alt="" /><span>{enemyName(r, u)}<small>{e.hp}/{e.max}</small></span></button>; })}</div>
      <button className="link-btn" onClick={() => setMode(null)}>← กลับ</button></>
    : mode === 'item' ? <><b className="rpg-act-h">🎒 ใช้อะไร?</b>
      <div className="rpg-targets">{items.map(([k, n]) => <button key={k} type="button" onClick={() => onSend({ q: 'item', item: k, target: L[0] || null })}><span className="rpg-big">{ITEMS[k].e}</span><span>{ITEMS[k].n} ×{n}<small>{ITEMS[k].d}</small></span></button>)}</div>
      <button className="link-btn" onClick={() => setMode(null)}>← กลับ</button></>
    : <>
      {r.options?.length > 0 && <div className="rpg-opts">{r.options.map((o, i) => <button key={i} type="button" onClick={() => setText(o)}>💡 {o}</button>)}</div>}
      <div className="rpg-quick">{QUICK.map(q => { const dis = (q.k === 'attack' && !L.length) || (q.k === 'item' && !items.length) || (q.k === 'skill' && c.cd > 0);
        return <button key={q.k} type="button" disabled={dis} onClick={() => { sfx(sound, 'select'); quick(q.k); }}><img src={art(q.k === 'skill' ? 'a_sk_' + c.cls : 'a_' + q.k)} alt="" loading="lazy" /><b>{q.k === 'skill' ? C.skill.n : q.n}{q.k === 'skill' && c.cd > 0 && <small>อีก {c.cd} รอบ</small>}</b></button>; })}</div>
      <form className="rpg-free" onSubmit={e => { e.preventDefault(); if (text.trim()) onSend({ q: 'free', text: text.trim(), target: L[0] || null }); }}>
        <input value={text} maxLength={160} onChange={e => setText(e.target.value)} placeholder="หรือพิมพ์เองว่าจะทำอะไร เช่น ปีนต้นไม้ดูทาง" />
        <button className="primary" disabled={!text.trim()}><Send size={16} /></button>
      </form>
    </>}</div>
  </div>;
}
