// นิทานลูกเต๋า — เกมผจญภัยทอยเต๋า มี AI เป็นผู้เล่าเรื่อง (GM)
// ลำดับ: เลือกอาชีพ → GM เปิดเรื่อง → [ทุกคนเลือกแอ็กชัน → โค้ดทอยเต๋า/ศัตรูสวน → GM เล่า] วน 3 ฉาก (ฉาก 3 = บอส) → บทส่งท้าย
// งาน AI ทำบนเครื่องเดียวต่อครั้ง (ล็อกด้วย round.job) ใครหลุด เครื่องอื่นรับช่วงต่อเมื่องานค้างเกิน JOB_STALE
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ref, runTransaction, get } from 'firebase/database';
import { RotateCcw, Send, SkipForward } from 'lucide-react';
import { play as sfx } from './sfx.js';
import { Avatar, WhoDone, Outcome, SecH, TimerRing, ActionSheet, Leaderboard } from './ui.jsx';
import { CLASSES, CLASS_IDS, ITEMS, MONSTERS, SEEDS, SEED_INFO, PERSONAS, SCENES, QUICK, STATS, MIN, MAX, art, RACES, RACE_IDS, BACKGROUNDS, BG_IDS, BG_BONUS, STAT_MIN, STAT_MAX, BUILD_TXT, CREATE_MS } from './rpg/data.js';
import { fixR, alive, liveEnemies, enemyName, AI_PHASES, JOB_STALE, rpgPick, rpgCname, rpgBuild, rpgPort, finalStats, validStats, raceStat, rpgReady, rpgAct, rpgUnact, rpgTick, rpgForce, rpgClaim, rpgCommitMech, rpgCommitGm, fallbackGm, makeRpgRound, kickRpg, rpgAsk, canAsk, askLeft, ASK_MAX, ASK_N } from './rpg/engine.js';
import { parseActions, narrate, summarize, translateLooks, verifyClues, askGm, RPG_API } from './rpg/ai.js';
import { makePic, makePortrait, clearPics, loadPic } from './rpg/livepic.js';
import { STORY, CLUE_FX, LINKS, MAP_XY, relOf, storyOf, doomStage, DOOM_AT, DANGER, GREY_TH } from './rpg/story.js';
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
function D20({ n, res, tref }) {
  const [c, bg] = DIE_COL[res] || DIE_COL.FAIL;
  return <svg className="rpg-d20" viewBox="0 0 100 100">
    <polygon points="50,3 93,27 93,73 50,97 7,73 7,27" fill={bg} stroke={c} strokeWidth="4" />
    <polygon points="50,22 76,66 24,66" fill="none" stroke={c} strokeWidth="2" opacity=".7" />
    <path d="M50,3 50,22 M93,27 76,66 M93,73 76,66 M50,97 76,66 M50,97 24,66 M7,73 24,66 M7,27 24,66 M7,27 50,22 M93,27 50,22" stroke={c} strokeWidth="1.5" opacity=".45" />
    <text ref={tref} x="50" y="59" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff">{n}</text>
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
  const [peek, setPeek] = useState(null); // ดูรายละเอียดแมพอื่น (ไม่เปลี่ยนที่หัวห้องเลือก)
  const show = peek || set.seed || null;
  useRpgTheme(show);
  const save = patch => runTransaction(ref(db, `rooms/${roomCode}/settings/rpg`), c => ({ ...(c || {}), ...patch })).catch(() => {});
  const pick = k => { sfx(sound, 'select'); setPeek(null); if (isHost) save({ seed: k }); else setPeek(k); };
  return <div className="rpg-lobby2">
    <div className="rpg-maps">
      <div className="rpg-maps-h"><b>🗺️ เลือกแมพผจญภัย</b><small>{isHost ? 'แตะเพื่อเลือก' : 'หัวหน้าห้องเป็นคนเลือก • แตะเพื่อดูรายละเอียด'}</small></div>
      <div className="rpg-mapgrid">
        <button type="button" className={'rpg-map rand' + (!set.seed ? ' on' : '') + (show === null ? ' peek' : '')} onClick={() => pick(null)}>
          <span className="rpg-map-q">🎲</span><b>สุ่มแมพ</b><small>ลุ้นกันตอนเริ่ม</small></button>
        {Object.entries(SEEDS).map(([k, S]) => { const I = SEED_INFO[k] || {};
          return <button key={k} type="button" className={'rpg-map' + (set.seed === k ? ' on' : '') + (show === k ? ' peek' : '')} onClick={() => pick(k)}>
            <img src={art(S.img)} alt="" loading="lazy" />{set.seed === k && <i className="rpg-map-pin">✓ เลือกแล้ว</i>}
            <b>{S.n}</b><small>{I.tag}</small></button>; })}
      </div>
    </div>
    <div className="rpg-mapinfo">
      {show && SEEDS[show] ? <MapInfo k={show} chosen={set.seed === show} /> : <div className="rpg-mi rand"><div className="rpg-mi-b"><h3>🎲 สุ่มแมพ</h3>
        <p>ระบบจะสุ่ม 1 ใน {Object.keys(SEEDS).length} แมพตอนเริ่มเกม ไม่มีใครรู้ว่าจะได้ไปไหน</p>
        <div className="rpg-mi-thumbs">{Object.values(SEEDS).map(S => <img key={S.img} src={art(S.img)} alt="" title={S.n} loading="lazy" />)}</div></div></div>}
      {peek && peek !== set.seed && <small className="rpg-mi-note">👀 กำลังดูอยู่เฉย ๆ — แมพที่เลือกคือ {set.seed ? SEEDS[set.seed]?.n : 'สุ่มแมพ'}</small>}
      <div className="rpg-mi-set"><label>⏱️ เวลาคิดแอ็กชันต่อรอบ</label>
        <select value={set.act || 90} disabled={!isHost} onChange={e => save({ act: +e.target.value })}>
          {[60, 90, 120, 180].map(s => <option key={s} value={s}>{s} วินาที</option>)}
          <option value={-1}>ไม่จำกัด (รอจนทุกคนส่ง)</option>
        </select></div>
      {!RPG_API && <div className="warn">⚠️ ยังไม่ได้ตั้งเซิร์ฟเวอร์ AI — GM จะเล่าแบบสั้น ๆ แทน</div>}
    </div>
  </div>;
}
const DIFF = ['', 'ง่าย', 'ปานกลาง', 'ยาก'];
function MapInfo({ k, chosen }) {
  const S = SEEDS[k]; const I = SEED_INFO[k] || {}; const B = MONSTERS[S.boss];
  return <div className="rpg-mi" key={k}>
    <div className="rpg-mi-cover" style={{ backgroundImage: `url(${art(S.img)})` }}><div><h3>{S.n}</h3><span>{I.tag}</span>
      {I.diff ? <span className={'rpg-diff d' + I.diff}>{'★'.repeat(I.diff)}{'☆'.repeat(3 - I.diff)} {DIFF[I.diff]}</span> : null}{chosen && <span className="rpg-diff on">✓ แมพที่เลือก</span>}</div></div>
    <div className="rpg-mi-b">
      <section><h4>📖 เนื้อเรื่อง</h4><p>{I.hook}</p></section>
      <section><h4>🎯 ภารกิจ</h4><p>{I.goal}</p></section>
      {STORY[k] && <section><h4>👥 คนที่อาจได้พบ</h4><div className="rpg-mi-npcs">{Object.values(STORY[k].npcs).map(n => <span key={n.n}><b>{n.n}</b> — {n.pub}</span>)}</div></section>}
      <section><h4>🗺️ แผนที่</h4><p>ไม่มีใครรู้เส้นทาง — ต้องเดินสำรวจ คุยกับผู้คน และหาเบาะแสเอง • บอสคุยได้: ทำให้ใจอ่อนหรือด่าจนหมดใจสู้ก็ได้ • ตอนจบมีหลายแบบ ขึ้นกับสิ่งที่พวกคุณค้นพบ</p></section>
      <section><h4>👹 ศัตรูที่อาจเจอ</h4><div className="rpg-mi-foes">{S.pool.map(m => <span key={m}><img src={monImg(m)} alt="" loading="lazy" />{MONSTERS[m].n}</span>)}
        <span className="boss"><img src={monImg(S.boss)} alt="" loading="lazy" />👑 {B.n}</span></div></section>
    </div>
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
    const looksP = rr.phase === 'intro' ? translateLooks(rr) : Promise.resolve(null); // รูปลักษณ์ที่พิมพ์เอง → อังกฤษ (ให้ภาพสด)
    let out;
    try { out = await narrate(rr, nm); } catch (e) { out = { gm: fallbackGm(rr), meta: { provider: 'fallback', error: String(e.message || e) } }; }
    // ภาพสด (เฉพาะเจ้าของห้อง: ComfyUI อยู่คอมเขา) • รอภาพเสร็จแล้วค่อยปล่อยคำเล่าพร้อมกัน
    const picP = (async () => {
      const looks = await looksP; if (looks) rr.lookEn = { ...rr.lookEn, ...looks };
      if (!hostRef.current || !out.gm?.pic) return null;
      if (rr.phase === 'intro') await clearPics(db, roomCode);
      const mons = [...liveEnemies(rr).map(u => rr.enemies[u].m), ...(Array.isArray(out.gm.spawn) ? out.gm.spawn : [])];
      if (rr.scene >= SCENES && rr.phase !== 'ending') mons.push(S0(rr).boss);
      const mv = String(out.gm.move || '').trim(); const node = rr.phase === 'narrate' && !liveEnemies(rr).length && LINKS[rr.node]?.includes(mv) ? mv : rr.node; // เดินทางรอบนี้ = ภาพที่ปลายทาง
      return makePic(db, roomCode, rr, out.gm.pic, mons, node);
    })();
    // ตรวจเบาะแส + ความสัมพันธ์ +1 ที่ GM เสนอ (AI ผู้ช่วยครั้งเดียว) • −1 ผ่านเลย
    if (out.gm && rr.phase === 'narrate' && ((Array.isArray(out.gm.clues) && out.gm.clues.length) || (Array.isArray(out.gm.npcs) && out.gm.npcs.some(x => +x?.change > 0)))) {
      const v = await verifyClues(rr, out.gm.clues, out.gm.npcs); out.gm.clues = v.clues; out.gm.npcs = v.npcs;
    }
    const pic = await picP;
    const summary = await sumP;
    const idOfName = s => { const t = String(s || '').trim(); const ids = Object.keys(rr.chars); return ids.find(id => nm(id) === t) || ids.find(id => t && (t.includes(nm(id)) || nm(id).includes(t))) || null; };
    const looks = await looksP;
    await tx(c => rpgCommitGm(c, jid, out.gm, { ...out.meta, summary, pic, looks }, nowRef.current, idOfName));
  }

  // ---------- ภาพหน้าตัวละคร (เจ้าของห้องเจนด้วย ComfyUI หลังคำเล่าเปิดเรื่องขึ้นแล้ว) ----------
  const portTried = useRef(new Set());
  const needPort = isHost && !res && r.turn >= 0 && ['act', 'resolve', 'narrate'].includes(r.phase) ? Object.keys(r.chars).filter(id => !r.gone[id] && !r.port[id] && !portTried.current.has(r.number + id)) : [];
  useEffect(() => {
    if (!needPort.length) return;
    needPort.forEach(id => portTried.current.add(r.number + id));
    (async () => { for (const id of needPort) {
      const rr = fixR((await get(ref(db, `rooms/${roomCode}/round`))).val() || {}); if (!rr.chars?.[id]) continue;
      const key = await makePortrait(db, roomCode, rr, id, Object.keys(rr.chars).indexOf(id)); if (key) await tx(c => rpgPort(c, id, key));
    } })();
  }, [needPort.join()]);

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
      <div className="rpg-create-h"><div><b>สร้างตัวละครของคุณ</b><small>เลือกอาชีพ เผ่า ภูมิหลัง จัดแต้ม แล้วเล่าว่าเป็นคนแบบไหน — เสร็จกด “พร้อม”</small></div><TimerRing secs={secs(r.until - srvNow)} total={CREATE_MS / 1000} size={58} /></div>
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
      {r.ids.includes(myId) && <Builder key={myId + (myPick || '')} cls={myPick} b={r.build[myId] || {}} onSave={patch => tx(c => rpgBuild(c, myId, patch))} sound={sound} />}
      <PartyPreview r={r} ids={ids} av={av} nameOf={nameOf} />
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
      <Outcome art={res.win ? 'win' : 'lose'} tone={res.win ? 'good' : ''} title={res.ending?.th ? `${res.win ? '🏆' : '💀'} ฉากจบ: ${res.ending.th}` : res.win ? '🏆 ภารกิจสำเร็จ!' : '💀 ปาร์ตี้พ่ายแพ้…'}>{res.win ? `ปราบ ${MONSTERS[S.boss].n} ได้ใน ${r.turn} รอบ` : `ไปถึงฉาก ${r.scene}/${SCENES} ใน ${r.turn} รอบ`}</Outcome>
      {lastGm && <GmEntry e={lastGm} P={P} nameOf={nameOf} />}
      <SecH icon="🛡️">ปาร์ตี้</SecH>
      <Party r={r} av={av} nameOf={nameOf} myId={myId} />
      {res.ending?.grey && <div className="rpg-grey">🌫️ {GREY_TH}</div>}
      {res.ending?.npcs?.some(x => x.met) && <div className="rpg-rels"><b>👥 ชะตากรรมของผู้คน</b><div className="rpg-npcs">{res.ending.npcs.filter(x => x.met).map(x => <NpcCard key={x.id} seed={r.seed} id={x.id} n={storyOf(r)?.npcs?.[x.id]} v={x.v} dead={x.dead} />)}</div></div>}
      <MiniMap r={r} myId={myId} />
      <StoryPanel r={r} />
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
    <div className="rpg-board"><div className="rpg-log" ref={logRef}><Log r={r} P={P} nameOf={nameOf} typeLast={!(acting && myAlive && !myAct)} />
      {thinking && <div className="rpg-think"><img src={art(P.img)} alt="" /><span>{r.phase === 'resolve' ? '🎲 กำลังทอยเต๋า…' : r.phase === 'ending' ? '📜 กำลังเขียนบทส่งท้าย…' : `${P.n} กำลังเล่าเรื่อง`}<i>•</i><i>•</i><i>•</i></span>
        {r.job && srvNow - r.job.at > 20000 && <small>ช้ากว่าปกติ… {srvNow - r.job.at > JOB_STALE ? 'กำลังให้เครื่องอื่นรับช่วงต่อ' : 'รอ AI ตอบอยู่'}</small>}</div>}
    </div><MiniMap r={r} myId={myId} /></div>
    {acting && <div className="rpg-actbar">
      <WhoDone ids={alive(r)} done={id => r.acts[id]} av={av} nameOf={nameOf} label="ตัดสินใจแล้ว" />
      {r.until ? <TimerRing secs={secs(r.until - srvNow)} total={r.actMs / 1000} size={52} /> : <span className="rpg-nolimit">⏳ ไม่จำกัดเวลา</span>}
    </div>}
    {acting && myAlive && myAct && <div className="rpg-sent">✅ ส่งแล้ว: {qLabel(myAct.q)?.e || '✍️'} {myAct.text || qLabel(myAct.q)?.n} <button className="link-btn" onClick={() => tx(c => rpgUnact(c, myId))}>เปลี่ยนใจ</button></div>}
    {acting && !myAlive && me && <div className="rpg-sent down">💀 ตัวละครของคุณตายแล้ว — รอเพื่อนใช้ยาฟื้นพลังหรือแสงรักษาชุบชีวิต</div>}
    <SecH icon="🛡️">ปาร์ตี้</SecH>
    <Party r={r} av={av} nameOf={nameOf} myId={myId} />
    <StoryPanel r={r} />
    {isHost && r.ids.filter(id => !room.players?.[id] && !r.gone[id]).map(id => <button key={id} className="secondary" onClick={() => tx(c => kickRpg(c, id, nowRef.current))}>🚪 ตัด {nameOf(id)} ออก (หลุดไปแล้ว)</button>)}
    {isHost && (acting || (thinking && r.job && srvNow - r.job.at > 25000)) && <button className="link-btn" onClick={() => tx(c => rpgForce(c, nowRef.current))}><SkipForward size={14} /> {acting ? 'ไม่รอแล้ว ไปต่อเลย' : 'AI ค้าง — ลองใหม่'}</button>}
    <ActionSheet full open={acting && myAlive && !myAct} k={r.turn} icon="🎲" title={`รอบ ${r.turn + 1} — จะทำอะไร?`} sub={`${CLASSES[me?.cls]?.n || ''} • HP ${me?.hp}/${me?.max}`} secs={r.until ? secs(r.until - srvNow) : null} total={r.until ? r.actMs / 1000 : 0}>
      <ActPanel r={r} myId={myId} last={lastGm} sound={sound} nameOf={nameOf} onAsk={async q => { const out = await askGm(r, nameOf, myId, q); await tx(c => rpgAsk(c, myId, q, out, nowRef.current)); }} onSend={a => { sfx(sound, 'confirm'); tx(c => rpgAct(c, myId, a, nowRef.current)); }} />
    </ActionSheet>
  </div>;
}

const S0 = r => SEEDS[r.seed] || SEEDS.temple;
// ---------- ปรับแต่งตัวละคร: เผ่า ภูมิหลัง แต้มสเตต ท่าไม้ตาย รูปลักษณ์ นิสัย ----------
const SK = Object.keys(STATS);
function Builder({ cls, b, onSave, sound }) {
  const [draft, setDraft] = useState(null);
  const C = CLASSES[cls]; if (!C) return null;
  const base = validStats(cls, b.stats) ? b.stats : Object.fromEntries(SK.map(k => [k, C[k]]));
  const fin = finalStats(cls, { ...b, stats: base }); const rs = raceStat(b.race, base);
  const cur = draft || base; const curFree = SK.reduce((t, k) => t + C[k], 0) - SK.reduce((t, k) => t + cur[k], 0);
  const bumpD = (k, d) => { const st = { ...cur, [k]: cur[k] + d }; if (st[k] < STAT_MIN || st[k] > STAT_MAX) return; sfx(sound, 'select');
    if (SK.reduce((t, x) => t + C[x], 0) === SK.reduce((t, x) => t + st[x], 0)) { setDraft(null); onSave({ stats: st }); } else setDraft(st); };
  return <div className="rpg-build">
    <div className="rpg-bsec"><label>🧬 เผ่าพันธุ์ <small>{b.race ? RACES[b.race].d : 'ไม่เลือก = สุ่มให้ตอนเริ่ม'}</small></label>
      <div className="rpg-chips">{RACE_IDS.map(k => <button key={k} type="button" className={b.race === k ? 'on' : ''} onClick={() => { sfx(sound, 'select'); onSave({ race: b.race === k ? null : k }); }}>{RACES[k].e} {RACES[k].n}</button>)}</div></div>
    <div className="rpg-bsec"><label>📖 ภูมิหลัง <small>{b.bg ? `ถนัด: ${BACKGROUNDS[b.bg].good} (ทอยเรื่องนี้ +${BG_BONUS}) • ได้ ${ITEMS[BACKGROUNDS[b.bg].item].e} ${ITEMS[BACKGROUNDS[b.bg].item].n}` : 'ไม่เลือก = สุ่มให้ตอนเริ่ม'}</small></label>
      <div className="rpg-chips">{BG_IDS.map(k => <button key={k} type="button" className={b.bg === k ? 'on' : ''} onClick={() => { sfx(sound, 'select'); onSave({ bg: b.bg === k ? null : k }); }}>{BACKGROUNDS[k].e} {BACKGROUNDS[k].n}</button>)}</div></div>
    <div className="rpg-bsec"><label>🎚️ จัดแต้มสเตต <small>ย้ายแต้มได้ (−1 ถึง +3) • เผ่าบวก +1 แต่สูงสุด +3</small></label>
      <div className="rpg-statbox">{SK.map(k => { const show = draft ? cur[k] : fin[k];
        return <div key={k} className="rpg-stat"><span><Ico k={k} />{STATS[k]}</span>
          <button type="button" disabled={cur[k] <= STAT_MIN} onClick={() => bumpD(k, -1)}>−</button>
          <b>{show >= 0 ? '+' : ''}{show}{!draft && rs === k && <i title="โบนัสเผ่า">🧬</i>}</b>
          <button type="button" disabled={cur[k] >= STAT_MAX || curFree <= 0} onClick={() => bumpD(k, 1)}>+</button></div>; })}</div>
      {draft && <small className="rpg-left">{curFree > 0 ? `เหลือแต้มให้แจกอีก ${curFree}` : `ต้องลดอีก ${-curFree} แต้ม`} — ครบแล้วบันทึกเอง <button type="button" className="link-btn" onClick={() => setDraft(null)}>ยกเลิก</button></small>}</div>
    <TxtField label="✨ ชื่อท่าไม้ตายของคุณ" hint={`พลังเหมือนเดิม: ${C.skill.d}`} init={b.skn || ''} ph={C.skill.n} max={20} onSave={v => onSave({ skn: v })} />
    <TxtField label="🎨 รูปลักษณ์" hint="ภาพสดจะวาดตามนี้" init={b.look || ''} ph="เช่น ผมสีเงินยาว มีรอยแผลเป็นที่แก้ม ใส่ผ้าโพกหัวสีแดง" max={BUILD_TXT} onSave={v => onSave({ look: v })} />
    <TxtField label="💭 นิสัย / เรื่องส่วนตัว" hint="GM จะเล่นกับนิสัยนี้" init={b.pers || ''} ph="เช่น ขี้กลัวผีแต่ปากแข็ง ตามหาน้องสาวที่หายไป" max={BUILD_TXT} onSave={v => onSave({ pers: v })} />
  </div>;
}
function TxtField({ label, hint, init, ph, max, onSave }) {
  const [v, setV] = useState(init); const saved = useRef(init);
  const save = n => { if (n !== saved.current) { saved.current = n; onSave(n); } };
  useEffect(() => { const t = setTimeout(() => save(v.trim()), 800); return () => clearTimeout(t); }, [v]);
  return <div className="rpg-bsec"><label>{label} <small>{hint}</small></label><input value={v} maxLength={max} placeholder={ph} onChange={e => setV(e.target.value)} onBlur={() => save(v.trim())} /></div>;
}
// ทีมตอนนี้: ใครเป็นอะไร (ช่วยแบ่งบทบาท)
function PartyPreview({ r, ids, av, nameOf }) {
  const cls = ids.map(id => r.picks[id]); const miss = CLASS_IDS.filter(k => !cls.includes(k));
  return <div className="rpg-pprev"><b>👥 ทีมตอนนี้</b>
    {ids.map(id => { const b = r.build[id] || {}; const C = CLASSES[r.picks[id]];
      return <div key={id}><Avatar id={id} av={av} size={22} /><span><b>{nameOf(id)}</b> {RACES[b.race]?.e || ''} {C?.n || '?'}{BACKGROUNDS[b.bg] ? ` • ${BACKGROUNDS[b.bg].e} ${BACKGROUNDS[b.bg].n}` : ''}{b.pers ? <small> — {b.pers}</small> : null}</span></div>; })}
    {ids.length > 1 && miss.length > 0 && <small className="rpg-left">ยังไม่มี: {miss.map(k => CLASSES[k].n).join(', ')}{miss.includes('cleric') ? ' — ไม่มีคนรักษา ระวังเลือดหมด!' : ''}</small>}
  </div>;
}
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
      {r.phase !== 'create' && <small>รอบ {r.turn} • ฉาก {r.scene}/{SCENES}{r.scene === SCENES ? ' — บอส!' : ''}{storyOf(r)?.nodes[r.node] ? ` • 📍 ${storyOf(r).nodes[r.node].n}` : ''}</small>}
      {r.phase !== 'create' && <Doom r={r} />}</div>
    <div className="rpg-gm"><img src={art(P.img)} alt="" /><small>{P.n}</small></div>
  </div>;
}

// นาฬิกาหายนะ + ความอันตรายของจุดที่อยู่
function Doom({ r }) {
  const ST = storyOf(r); if (!ST?.doom) return null; const s = doomStage(r.doom); const dg = ST.nodes[r.node]?.dg;
  const next = DOOM_AT[s]; const prev = s ? DOOM_AT[s - 1] : 0; const p = next ? Math.round(100 * (r.doom - prev) / (next - prev)) : 100;
  return <div className={'rpg-doom s' + s} title="นาฬิกาหายนะ: เดินทุกรอบ (ค้างที่เดิมนาน = เดินเร็วขึ้น) ยิ่งสูง บอสยิ่งแข็ง">
    <span>{ST.doom[0]} {ST.doom[s + 1]}</span>
    <i className="pips">{[1, 2, 3].map(k => <b key={k} className={k <= s ? 'on' : k === s + 1 ? 'next' : ''} style={k === s + 1 ? { '--p': p + '%' } : null} />)}</i>
    {dg != null && !r.bossUp && <small>{DANGER[dg][0]} {DANGER[dg][1]}</small>}
  </div>;
}
function Foes({ r }) {
  const L = liveEnemies(r); if (!L.length) return null;
  return <div className="rpg-foes">{L.map(u => { const e = r.enemies[u]; const M = MONSTERS[e.m];
    return <div key={u} className={'rpg-foe' + (M.boss ? ' boss' : '')}><img src={monImg(e.m)} alt="" /><b>{M.boss ? '👑 ' : ''}{enemyName(r, u)}</b><Bar v={e.hp} max={e.max} cls="foe" /><small>{e.hp}/{e.max} • <Ico k="AC" />{M.ac - (e.shaken || 0)}</small>
      {M.boss && e.will != null && <small className="rpg-will" title="คุยให้ใจอ่อน หรือด่าให้เสียขวัญ จนใจหมด = จบโดยไม่ต้องฆ่า">💬 ใจ {'●'.repeat(e.will)}{e.shaken ? ' 😰' : ''}{e.rage ? ' 😡' : ''}</small>}</div>; })}</div>;
}

function PortImg({ k, fb }) {
  const [u, setU] = useState(null);
  useEffect(() => { let on = true; setU(null); if (k && picRoom) loadPic(picRoom.db, picRoom.roomCode, k).then(x => on && setU(x)); return () => { on = false; }; }, [k]);
  return <img src={u || fb} alt="" />;
}
// ความสัมพันธ์กับ NPC + เบาะแส (แผนที่ย้ายไปอยู่ MiniMap)
function StoryPanel({ r }) {
  const ST = storyOf(r); if (!ST) return null;
  const met = Object.entries(ST.npcs).filter(([, n]) => r.visited?.[n.at]);
  const got = Object.keys(r.flags || {}).filter(k => r.flags[k] && ST.clues[k]);
  if (!met.length && !got.length) return null;
  return <div className="rpg-story">
    {met.length > 0 && <div className="rpg-rels"><b>👥 ผู้คนที่พบ</b><div className="rpg-npcs">{met.map(([id, n]) => <NpcCard key={id} seed={r.seed} id={id} n={n} v={r.rel?.[id] || 0} dead={r.dead?.[id]} />)}</div></div>}
    {got.length > 0 && <div className="rpg-clues"><b>📜 บันทึกเบาะแส</b>{got.map(k => <span key={k}>🔑 {ST.clues[k].th} <small>({CLUE_FX[k]})</small></span>)}</div>}
  </div>;
}
// ---------- มินิแมพแบบกระดาน VTT: ภาพแผนที่มองจากบน + หมอกบังจุดที่ยังไม่รู้ + โทเคนปาร์ตี้เดินตามถนน ----------
// ตำแหน่งจุด a–e บนภาพ map_{แมพ}.webp (ภาพทุกแมพวางผังเดียวกัน: 2×2 ซ้าย + รังบอสขวา) หน่วย = viewBox 405×224
const VTT_XY = { a: [78, 58], b: [72, 165], c: [200, 62], d: [196, 170], e: [328, 112] };
const TOK_OFF = [[0, 0], [-15, 9], [15, 9], [-15, -9], [15, -9], [0, 17]];
const pct = ([x, y]) => ({ left: (x / 405 * 100) + '%', top: (y / 224 * 100) + '%' });
function MiniMap({ r, myId, big: big0 }) {
  const ST = storyOf(r); const [big, setBig] = useState(false); const [bad, setBad] = useState(false);
  if (!ST) return null;
  const all = Object.keys(LINKS); const known = all.filter(x => r.known?.[x] || x === r.node);
  const edges = []; known.forEach(a => LINKS[a].forEach(b => { if (known.includes(b)) edges.push([a, b]); }));
  const pcs = Object.keys(r.chars || {}).filter(id => !r.gone?.[id]);
  const foes = liveEnemies(r); const done = r.phase === 'done' || r.phase === 'ending';
  const npcAt = x => Object.entries(ST.npcs || {}).filter(([id, n]) => n.at === x && r.visited?.[x]);
  const hole = x => x === r.node ? 74 : r.visited?.[x] ? 60 : 38;
  const fid = 'fog' + String(myId || '').replace(/\W/g, '') + (big0 ? 'b' : '');
  const box = <div className={'rpg-vtt' + (big ? ' big' : '')} onClick={big ? () => setBig(false) : undefined}>
    <div className="rpg-vtt-h"><b>🗺️ แผนที่</b><small>📍 {ST.nodes[r.node]?.n}</small>
      <button type="button" className="link-btn" onClick={e => { e.stopPropagation(); setBig(!big); }}>{big ? '✕ ปิด' : '⛶ ขยาย'}</button></div>
    <div className="rpg-vtt-b" onClick={e => big && e.stopPropagation()}>
      <svg viewBox="0 0 405 224" preserveAspectRatio="none">
        <defs>
          <radialGradient id={fid + 'g'}><stop offset="45%" stopColor="#000" /><stop offset="100%" stopColor="#fff" /></radialGradient>
          <mask id={fid}><rect width="405" height="224" fill="#fff" />
            {known.map(x => <circle key={x} className="hole" cx={VTT_XY[x][0]} cy={VTT_XY[x][1]} r={hole(x)} fill={`url(#${fid}g)`} />)}</mask>
          <filter id={fid + 'n'}><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" /><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .06  0 0 0 0 .09  0 0 0 .55 .45" /></filter>
        </defs>
        {!bad ? <image href={art('map_' + r.seed)} width="405" height="224" preserveAspectRatio="xMidYMid slice" onError={() => setBad(true)} /> : <rect width="405" height="224" fill="#2a3a2a" />}
        <g mask={`url(#${fid})`}><rect width="405" height="224" fill="#06080dd9" /><rect width="405" height="224" filter={`url(#${fid}n)`} /></g>
        {edges.map(([a, b], i) => <line key={i} className="road" x1={VTT_XY[a][0]} y1={VTT_XY[a][1]} x2={VTT_XY[b][0]} y2={VTT_XY[b][1]} />)}
      </svg>
      {known.map(x => { const N = ST.nodes[x]; const here = x === r.node; const dg = N?.dg;
        return <div key={x} className={'rpg-vtt-pin' + (here ? ' here' : '') + (r.visited?.[x] ? ' seen' : ' new') + (x === 'e' ? ' lair' : '')} style={pct(VTT_XY[x])}>
          <span className="lb">{x === 'e' ? '👑 ' : !r.visited?.[x] ? '❔ ' : ''}{N?.n}{dg != null && !here ? ` ${DANGER[dg][0]}` : ''}</span>
          {npcAt(x).map(([id, n]) => <img key={id} className={'npc' + (r.dead?.[id] ? ' dead' : '')} src={art(`n_${r.seed}_${id}`)} alt="" title={n.n} onError={e => { e.currentTarget.style.display = 'none'; }} />)}
        </div>; })}
      <div className="rpg-vtt-party" style={pct(VTT_XY[r.node] || VTT_XY.a)}>
        {pcs.slice(0, 6).map((id, i) => { const c = r.chars[id]; const C = CLASSES[c.cls];
          return <div key={id} className={'tok' + (c.hp <= 0 ? ' down' : '') + (id === myId ? ' me' : '')} style={{ transform: `translate(calc(-50% + ${TOK_OFF[i][0]}px), calc(-50% + ${TOK_OFF[i][1]}px))` }} title={r.cname?.[id] || C?.n}><PortImg k={r.port?.[id]} fb={art(C?.img)} /></div>; })}
        {!done && foes.slice(0, 4).map((u, i) => <div key={u} className={'tok foe' + (MONSTERS[r.enemies[u].m]?.boss ? ' boss' : '')} style={{ transform: `translate(calc(-50% + ${34 + i * 14}px), calc(-50% - ${14 - i * 9}px))` }} title={enemyName(r, u)}><img src={monImg(r.enemies[u].m)} alt="" /></div>)}
      </div>
      {known.length < 2 && <div className="rpg-vtt-tip">ยังไม่รู้เส้นทาง — ลองถามทางคนแถวนี้ สอดแนม หรือหาแผนที่ดู</div>}
    </div>
  </div>;
  return big ? <><div className="rpg-vtt ph" />{box}</> : box;
}
// การ์ด NPC: รูป (public/rpg/n_{แมพ}_{id}.webp) + ชื่อ + สถานะความสัมพันธ์
function NpcCard({ seed, id, n, v, dead }) {
  const [e, t] = relOf(v, dead); const [bad, setBad] = useState(false);
  return <div className={'rpg-npc-card' + (dead ? ' dead' : v <= -2 ? ' foe' : v >= 1 ? ' friend' : '')} title={n?.pub}>
    <div className="rpg-npc-img">{bad ? <span className="rpg-npc-ph">{e}</span> : <img src={art(`n_${seed}_${id}`)} alt="" onError={() => setBad(true)} />}{dead && <em>💀 ตาย</em>}</div>
    <b>{n?.n || id}</b><small className={dead ? 'dead' : ''}>สถานะ : {dead ? '💀 ตาย (ถูกพวกเราฆ่า)' : `${e} ${t}`}</small>
  </div>;
}
function Party({ r, av, nameOf, myId }) {
  return <div className="rpg-party">{Object.keys(r.chars).filter(id => !r.gone[id]).map(id => { const c = r.chars[id]; const C = CLASSES[c.cls];
    const items = Object.entries(c.items || {}).filter(([, n]) => n > 0);
    return <div key={id} className={'rpg-pc' + (c.hp <= 0 ? ' down' : '') + (id === myId ? ' me' : '') + (r.acts[id] ? ' acted' : '')}>
      <div className="rpg-pc-img"><PortImg k={r.port[id]} fb={art(C.img)} /><span className="rpg-pc-av"><Avatar id={id} av={av} size={26} /></span>{c.hp <= 0 && <em><b>💀 ตาย</b>{r.phase !== 'done' && r.phase !== 'ending' && <small>ชุบชีวิตได้ด้วยยาฟื้นพลัง / แสงรักษา</small>}</em>}{r.phase === 'act' && r.acts[id] && <i className="rpg-ok">✓</i>}</div>
      <div className="rpg-pc-b"><b>{nameOf(id)}</b><small>{RACES[c.race]?.e || ''} {C.n}{BACKGROUNDS[c.bg] ? ` • ${BACKGROUNDS[c.bg].e}` : ''}</small>
        <small className={'rpg-pc-st' + (c.hp <= 0 ? ' dead' : '')}>สถานะ : {c.hp <= 0 ? '💀 ตาย' : c.hp <= c.max / 3 ? '🩸 บาดเจ็บหนัก' : '💪 พร้อมสู้'}</small>
        <Bar v={c.hp} max={c.max} /><small><Ico k="HP" />{c.hp}/{c.max} <Ico k="AC" />{c.ac}</small>
        <div className="rpg-items">{items.map(([k, n]) => <span key={k} title={ITEMS[k].n}>{ITEMS[k].e}{n > 1 ? '×' + n : ''}</span>)}<span className={'rpg-cd' + (c.cd > 0 ? ' wait' : '')} title={(r.build[id]?.skn || C.skill.n) + ': ' + C.skill.d}>✨{c.cd > 0 ? c.cd : ''}</span></div>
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
const ROLLED = d => d.kind === 'attack' || d.kind === 'skill' || d.kind === 'check' || d.kind === 'social';
// ป๊อปอัพทอยเต๋า: เลขวิ่งด้วย ref (ไม่ re-render ทั้งป๊อปอัพ) • state เปลี่ยนแค่ตอนเต๋าตก • แอนิเมชันใช้ transform/opacity ล้วน
const SPARKS = Array.from({ length: 12 }, (_, i) => i * 30);
function RollDie({ d, at, nameOf }) {
  const [landed, setLanded] = useState(false); const tref = useRef(null);
  useEffect(() => {
    const iv = setInterval(() => { if (tref.current) tref.current.textContent = 1 + Math.floor(Math.random() * 20); }, 90);
    const k = setTimeout(() => { clearInterval(iv); setLanded(true); }, at);
    return () => { clearInterval(iv); clearTimeout(k); };
  }, []);
  const good = d.res === 'CRIT' || d.res === 'SUCCESS' || d.res === 'PARTIAL';
  return <div className={'rpg-pop-die' + (landed ? ' landed ' + d.res : ' spin')} style={{ '--delay': at + 'ms' }}>
    <b className="who">{nameOf(d.id)} {d.skill ? `✨${d.skill}` : d.kind === 'attack' ? '⚔️' : d.kind === 'social' ? (d.mode === 'sway' ? '💬' : '😤') : ''}</b>
    <div className="rpg-die-stage">
      <i className="rpg-die-shadow" />
      {landed && <><i className="rpg-die-ring" />{good && <i className="rpg-die-rays" />}<span className="rpg-sparks">{SPARKS.map(a => <i key={a} style={{ '--a': a + 'deg' }} />)}</span></>}
      <div className="rpg-die-tumble"><D20 n={landed ? d.nat : 1 + Math.floor(Math.random() * 20)} res={landed ? d.res : 'FAIL'} tref={landed ? null : tref} /></div>
      {landed && d.dmg > 0 && <b className="rpg-die-dmg">−{d.dmg}</b>}
    </div>
    {landed ? <div className="rpg-die-info">
      <div className="res">{RES_TH[d.res]}</div>
      <small><Ico k={d.stat} />{STATS[d.stat]} {d.nat}{d.mod >= 0 ? '+' : ''}{d.mod} = <b>{d.tot}</b> vs {d.kind === 'check' ? 'ยาก ' : 'เกราะ '}{d.dc}</small>
      {(d.bg || d.luck) && <small>{d.bg ? '📖 ภูมิหลังช่วย +2 ' : ''}{d.luck ? '🍀 ดวงฮีโร่: ได้ทอยใหม่' : ''}</small>}
      {d.kind === 'social' ? <small>→ {d.tname} ใจเหลือ {d.will}{d.yielded ? (d.mode === 'sway' ? ' 🕊️ ใจอ่อนแล้ว!' : ' 💔 หมดใจสู้!') : ''}</small>
        : d.tname && <small>→ {d.tname}{d.dmg ? <> • <b className="dmg">−{d.dmg}</b></> : ''}{d.dead ? ' 💀 ล้ม!' : ''}</small>}
    </div> : <div className="res">กำลังทอย…</div>}
  </div>;
}
function RollPop({ e, nameOf, onClose }) {
  const list = e.list || []; const dice = list.filter(ROLLED); const other = list.filter(d => !ROLLED(d) && d.kind !== 'none');
  const SPIN = 1100, STEP = 450; const landAt = i => SPIN + i * STEP; const last = landAt(Math.max(0, dice.length - 1));
  const [allIn, setAllIn] = useState(!dice.length); const [fx, setFx] = useState('');
  const end = last + 2200 + other.length * 400 + (e.foes || []).length * 500;
  useEffect(() => {
    const ks = [setTimeout(onClose, end), setTimeout(() => setAllIn(true), last)];
    dice.forEach((d, i) => { if (d.res === 'CRIT' || d.res === 'FUMBLE') ks.push(setTimeout(() => { setFx(d.res); ks.push(setTimeout(() => setFx(''), 600)); }, landAt(i))); });
    return () => ks.forEach(clearTimeout);
  }, []);
  if (!dice.length && !other.length && !(e.foes || []).length) return null;
  return <div className={'rpg-pop' + (fx ? ' fx-' + fx : '')} onClick={onClose}>
    <div className={'rpg-pop-dice' + (dice.length > 2 ? ' many' : '')}>{dice.map((d, i) => <RollDie key={i} d={d} at={landAt(i)} nameOf={nameOf} />)}</div>
    {allIn && (other.length > 0 || (e.foes || []).length > 0) && <div className="rpg-pop-rest">
      <DiceEntry e={{ list: other, foes: e.foes }} nameOf={nameOf} />
    </div>}
    <small className="rpg-pop-tap">แตะเพื่อปิด</small>
  </div>;
}
function DiceEntry({ e, nameOf }) {
  return <div className="rpg-e dice">
    <div className="rpg-dice">{(e.list || []).map((d, i) => {
      if (d.kind === 'ally') return <div key={i} className="rpg-die plain" style={{ animationDelay: i * 0.12 + 's' }}>🤝 {d.who} ช่วยฟาด {d.tname} −{d.dmg}{d.dead ? ' 💀' : ''}</div>;
      if (d.kind === 'social') return <div key={i} className={'rpg-die ' + d.res} style={{ animationDelay: i * 0.12 + 's' }}><D20 n={d.nat} res={d.res} />
        <div><b>{nameOf(d.id)} {d.mode === 'sway' ? '💬 เกลี้ยกล่อม' : '😤 ด่าทอ'}</b> {RES_TH[d.res]}<small>เสน่ห์ {d.nat}{d.mod >= 0 ? '+' : ''}{d.mod} = {d.tot} vs {d.dc}</small>
          <small>→ {d.tname} ใจเหลือ {d.will}{d.yielded ? (d.mode === 'sway' ? ' 🕊️ ใจอ่อนแล้ว!' : ' 💔 หมดใจสู้!') : ''}</small></div></div>;
      if (d.kind === 'attack' || d.kind === 'skill' || d.kind === 'check') return <div key={i} className={'rpg-die ' + d.res} style={{ animationDelay: i * 0.12 + 's' }}>
        <D20 n={d.nat} res={d.res} />
        <div><b>{nameOf(d.id)} {d.skill ? `✨${d.skill}` : d.kind === 'attack' ? '⚔️' : ''}</b> {RES_TH[d.res]}
          <small><Ico k={d.stat} />{STATS[d.stat]} {d.nat}{d.mod >= 0 ? '+' : ''}{d.mod} = {d.tot} vs {d.kind === 'check' ? 'ยาก ' : 'เกราะ '}{d.dc}{d.bg ? ' 📖ถนัด' : ''}{d.luck ? ' 🍀ทอยใหม่' : ''}</small>
          {d.tname && <small>→ {d.tname}{d.dmg ? <> • <b className="dmg">−{d.dmg}</b></> : ''}{d.dead ? ' 💀 ล้ม!' : ''}{d.splash ? ` • 🔥${d.splash.tname} −${d.splash.dmg}${d.splash.dead ? ' 💀' : ''}` : ''}</small>}
        </div></div>;
      const txt = d.kind === 'heal' ? `💚 ${nameOf(d.id)} ${d.skill ? (d.skn || 'แสงรักษา') : '🧪 ยา'} → ${nameOf(d.to)} +${d.amt}` : d.kind === 'defend' ? `🛡️ ${nameOf(d.id)} ตั้งการ์ดป้องกัน` : d.kind === 'bomb' ? `💣 ${nameOf(d.id)} ปาระเบิดใส่ ${d.tname} −${d.dmg}${d.dead ? ' 💀' : ''}` : d.kind === 'charm' ? `📿 ${nameOf(d.id)} ผูกตะกรุด เกราะ +2` : d.kind === 'none' ? (d.open ? `🎯 ${nameOf(d.id)} เปิดตัวให้ศัตรูฟัน (โดนแน่!)` : `💭 ${nameOf(d.id)} ไม่ทอย (แค่สวมบทบาท)`) : d.kind === 'full' ? `💚 ${nameOf(d.to)} เลือดเต็มอยู่แล้ว — ${d.skill ? `${nameOf(d.id)} ไม่ต้องใช้${d.skn || 'แสงรักษา'} (ไม่เสียคูลดาวน์)` : `${nameOf(d.id)} เก็บยาไว้ก่อน`}` : d.kind === 'notarget' ? `💣 ${nameOf(d.id)} ไม่มีเป้าให้ปาระเบิด (เก็บไว้ก่อน)` : d.item ? `🎒 ${nameOf(d.id)} ควานหา${d.item === 'bomb' ? 'ระเบิด' : d.item === 'charm' ? 'ตะกรุด' : 'ยา'} แต่หมดแล้ว` : `🎒 ${nameOf(d.id)} ค้นกระเป๋า แต่ไม่มีของ`;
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
    if (e.k === 'spawn') return <div key={key} className={'rpg-e spawn' + (e.boss ? ' boss' : '')}>{e.boss ? '👑 บอสปรากฏตัว!' : '⚠️ ศัตรูโผล่มา!'} <span>{(e.list || []).map(u => r.enemies[u] ? enemyName(r, u) : '').filter(Boolean).join(', ') || '—'}</span>
      {e.boss && e.doom > 0 && <small className="rpg-e-sub">{storyOf(r)?.doom?.[0]} หายนะขั้น {e.doom}/3 — บอสแข็งแกร่งขึ้น</small>}
      {e.boss && e.warned?.length > 0 && <small className="rpg-e-sub">😠 {e.warned.map(id => storyOf(r)?.npcs?.[id]?.n || id).join(', ')} แอบไปเตือนบอสไว้ก่อน — บอสใจแข็งขึ้นและพาลูกน้องมาเพิ่ม</small>}</div>;
    if (e.k === 'doom') return <div key={key} className="rpg-e doom">{storyOf(r)?.doom?.[0]} <b>หายนะขั้น {e.s}/3:</b> {storyOf(r)?.doom?.[e.s + 1]} <small>(บอสจะแข็งแกร่งขึ้น — รีบหน่อย!)</small></div>;
    if (e.k === 'clue') { const C = storyOf(r)?.clues?.[e.id]; return <div key={key} className="rpg-e clue">🔑 <b>พบเบาะแส{e.how === 'fear' ? ' (ด้วยการข่มขู่)' : e.how === 'force' ? ' (ด้วยกำลัง)' : ''}:</b> {C?.th || e.id} <small>({CLUE_FX[e.id]})</small></div>; }
    if (e.k === 'kill') { const N = storyOf(r)?.npcs?.[e.npc]; return <div key={key} className="rpg-e rel down">💀 <b>{N?.n || e.npc}</b> ถูกพวกเราฆ่า — ข่าวแพร่ไปทั่ว ผู้คนเริ่มไม่ไว้ใจ</div>; }
    if (e.k === 'rel') { const N = storyOf(r)?.npcs?.[e.npc]; const [em, t] = relOf(e.v); return <div key={key} className={'rpg-e rel ' + (e.d > 0 ? 'up' : 'down')}>{em} <b>{N?.n || e.npc}</b> {e.d > 0 ? 'รู้สึกดีกับพวกเรามากขึ้น' : 'ไม่พอใจพวกเรา'} <small>(ตอนนี้: {t})</small></div>; }
    if (e.k === 'ask') return <AskEntry key={key} e={e} nameOf={nameOf} />;
    if (e.k === 'reveal') return <div key={key} className="rpg-e move">🗺️ รู้เส้นทางใหม่: <b>{(e.nodes || []).map(x => storyOf(r)?.nodes[x]?.n || x).join(', ')}</b></div>;
    if (e.k === 'move') return <div key={key} className="rpg-e move">📍 เดินทางไป <b>{storyOf(r)?.nodes[e.node]?.n || e.node}</b></div>;
    if (e.k === 'scene') return <div key={key} className="rpg-e scene"><span>ฉาก {e.n}{e.n === SCENES ? ' — ศึกสุดท้าย' : ''}{e.node && storyOf(r)?.nodes[e.node] ? ` • ${storyOf(r).nodes[e.node].n}` : ''}</span>{e.rest?.length ? <small>🔥 พักรอบกองไฟ: ทุกคนฟื้นพลัง</small> : null}</div>;
    return <div key={key} className="rpg-e sys">{fillNames(e.text, nameOf)}</div>;
  })}</>;
}

// ส่งแอ็กชันด้วยการพิมพ์อย่างเดียว • แถบไอเดีย = แตะแล้วเติมข้อความลงช่อง (แก้ต่อได้) • Enter ส่ง
const VERB = { warrior: 'ฟัน', rogue: 'แทง', mage: 'ยิงเวทใส่', cleric: 'ฟาดกระบองใส่' };
function ideasOf(r, myId, nameOf) {
  const c = r.chars[myId]; const C = CLASSES[c.cls]; const L = liveEnemies(r); const skn = r.build?.[myId]?.skn || C.skill.n;
  const fight = [], bag = [], other = [];
  L.forEach(u => fight.push({ e: '⚔️', t: `${VERB[c.cls] || 'โจมตี'}${enemyName(r, u)}` }));
  const nm = id => (nameOf ? nameOf(id) : r.cname?.[id]) || null; // ชื่อเดียวกับที่โค้ดใช้จับในข้อความ (เลือกคนรับยา/แสงรักษา)
  const hurt = Object.keys(r.chars).filter(id => !r.gone?.[id] && r.chars[id].hp < r.chars[id].max).sort((a, b) => r.chars[a].hp / r.chars[a].max - r.chars[b].hp / r.chars[b].max);
  if (c.cls === 'cleric') { const who = hurt.filter(id => nm(id)).slice(0, 3);
    if (who.length) who.forEach(id => fight.push({ e: '✨', t: `ใช้${skn}ให้${id === myId ? 'ตัวเอง ' + nm(id) : nm(id)}${r.chars[id].hp <= 0 ? ' (สลบอยู่)' : ''}`, off: c.cd > 0 && `อีก ${c.cd} รอบ` }));
    else fight.push({ e: '✨', t: `ใช้${skn}รักษาเพื่อน`, off: (c.cd > 0 && `อีก ${c.cd} รอบ`) || (!hurt.length && 'ทุกคนเลือดเต็ม') }); }
  else L.forEach(u => fight.push({ e: '✨', t: `ใช้${skn}ใส่${enemyName(r, u)}`, off: c.cd > 0 && `อีก ${c.cd} รอบ` }));
  if (L.length) fight.push({ e: '🛡️', t: 'ตั้งการ์ดป้องกันเพื่อน' });
  const boss = L.find(u => MONSTERS[r.enemies[u].m].boss);
  if (boss) { fight.push({ e: '💬', t: `เกลี้ยกล่อม${enemyName(r, boss)}ให้หยุดเถอะ` }); fight.push({ e: '😤', t: `ด่า${enemyName(r, boss)}ให้เสียขวัญ` }); }
  Object.entries(c.items || {}).filter(([, n]) => n > 0).forEach(([k, n]) => {
    if (k === 'potion') { bag.push({ e: '🧪', t: 'ดื่มยาฟื้นพลัง', n, off: c.hp >= c.max && 'เลือดเต็ม' });
      hurt.filter(id => id !== myId && nm(id)).slice(0, 3).forEach(id => bag.push({ e: '🧪', t: `ป้อนยาให้${nm(id)}${r.chars[id].hp <= 0 ? 'ที่สลบอยู่' : ''}`, n })); }
    else if (k === 'bomb') (L.length ? L : [null]).slice(0, 3).forEach(u => bag.push({ e: '💣', t: u ? `ปาระเบิดเพลิงใส่${enemyName(r, u)}` : 'ปาระเบิดเพลิง', n, off: !u && 'ไม่มีศัตรู' }));
    else if (k === 'charm') bag.push({ e: '📿', t: 'ผูกตะกรุดกันภัย', n });
  });
  other.push({ e: '🔍', t: 'สำรวจรอบ ๆ หาเบาะแส' }); other.push({ e: '💬', t: L.length ? 'ตะโกนข่มขู่ศัตรู' : 'คุยถามข่าวกับคนแถวนี้' });
  // ตามสถานการณ์: NPC ที่อยู่ตรงนี้ • ค้นจุดนี้ • ทางที่รู้แล้ว (ข้อความตรงกับตัวจับคำใน guessAction)
  const ST = storyOf(r); const people = [], go = [];
  if (ST) {
    const allyId = r.flags?.ally && !r.dead?.[ST.clues.ally.at] ? ST.clues.ally.at : null;
    Object.entries(ST.npcs).filter(([id, n]) => !r.dead?.[id] && (n.at === r.node || id === allyId)).forEach(([id, n]) => {
      people.push({ e: '💬', t: `คุยกับ${n.n}` });
      if (id !== allyId) people.push({ e: '🤝', t: `ขอให้${n.n}ช่วยเรา` });
      if (!L.length) people.push({ e: '😠', t: `ข่มขู่${n.n}ให้บอกความลับ` });
    });
    if (!L.length) go.push({ e: '🔎', t: `ค้นให้ทั่ว${ST.nodes[r.node].n}` });
    if (!L.length) (LINKS[r.node] || []).filter(x => r.known?.[x]).forEach(x => go.push({ e: x === 'e' ? '👑' : '🧭', t: `เดินทางไป${ST.nodes[x].n}` }));
  }
  return { fight, bag, other, skn, people, go };
}
// กล่องถาม GM (ไม่กินตา) + คำถาม/คำตอบของรอบนี้
function AskBox({ r, myId, nameOf, onAsk }) {
  const [q, setQ] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const mine = canAsk(r, myId); const list = r.log.filter(e => e.k === 'ask' && e.turn === r.turn);
  const go = async () => { const t = q.trim(); if (!t || busy || !mine) return; setBusy(true); setErr('');
    try { await onAsk(t); setQ(''); } catch { setErr('GM ไม่ว่างตอบตอนนี้ ลองใหม่อีกที'); } finally { setBusy(false); } };
  return <div className="rpg-ask">
    {list.map(e => <AskEntry key={e.t} e={e} nameOf={nameOf} />)}
    {mine ? <form onSubmit={ev => { ev.preventDefault(); go(); }}>
      <input value={q} maxLength={ASK_MAX} disabled={busy} onChange={ev => setQ(ev.target.value)} placeholder={`❓ ถาม GM เช่น ในห้องนี้มีอะไรบ้าง? (ไม่เสียตา • เหลือ ${askLeft(r, myId)}/${ASK_N} คำถามรอบนี้)`} />
      <button type="submit" className="secondary" disabled={!q.trim() || busy}>{busy ? 'GM กำลังคิด…' : 'ถาม'}</button>
    </form> : <small className="rpg-ask-used">ถาม GM ครบ {ASK_N} คำถามแล้วรอบนี้ — ถามได้อีกรอบหน้า</small>}
    {err && <small className="rpg-ask-err">{err}</small>}
  </div>;
}
const AskEntry = ({ e, nameOf }) => <div className={'rpg-e ask' + (e.ok ? '' : ' no')}>
  <span className="q">❓ <b>{nameOf(e.id)}</b> ถาม GM: {e.q}</span>
  {e.roll && <span className={'roll ' + e.roll.res}>🎲 GM ให้ทอย {STATS[e.roll.stat]} {e.roll.nat}{e.roll.mod >= 0 ? '+' : ''}{e.roll.mod} = <b>{e.roll.tot}</b> vs ยาก {e.roll.dc} → <b>{RES_TH[e.roll.res]}</b></span>}
  <span className="a">{e.roll ? (e.ok ? '🔍' : '🌫️') : e.ok ? '📜' : '🤐'} {e.a}</span>
</div>;
function ActPanel({ r, myId, last, sound, onSend, onAsk, nameOf }) {
  const c = r.chars[myId]; const C = CLASSES[c.cls]; const L = liveEnemies(r); const B = BACKGROUNDS[c.bg];
  const [text, setText] = useState(''); const box = useRef(null);
  const { fight, bag, other, skn, people, go } = ideasOf(r, myId, nameOf);
  const fill = t => { sfx(sound, 'select'); setText(t); setTimeout(() => { const el = box.current; if (el) { el.focus(); el.setSelectionRange(t.length, t.length); } }, 0); };
  const send = () => { const t = text.trim(); if (t) onSend({ q: 'free', text: t, target: L[0] || null }); };
  useEffect(() => { const t = setTimeout(() => box.current?.focus(), 300); return () => clearTimeout(t); }, []);
  const Chips = ({ h, list }) => list.length ? <div className="rpg-idea"><small>{h}</small><div className="rpg-opts">{list.map((o, i) =>
    <button key={i} type="button" disabled={!!o.off} title={o.off || 'แตะเพื่อใส่ข้อความ แล้วแก้ต่อได้'} onClick={() => fill(o.t)}>{o.e} {o.t}{o.n > 1 ? ` (×${o.n})` : ''}{o.off ? ` — ${o.off}` : ''}</button>)}</div></div> : null;
  return <div className="rpg-act">
    <div className="rpg-act-main">{(last?.text || last?.npc?.length) && <div className="rpg-act-last"><Narr key={last.t} e={last} typing /></div>}
      {onAsk && <AskBox r={r} myId={myId} nameOf={nameOf} onAsk={onAsk} />}</div>
    <div className="rpg-act-side"><MiniMap r={r} myId={myId} big={1} />{L.length > 0 && <Foes r={r} />}
      <form className="rpg-free" onSubmit={e => { e.preventDefault(); send(); }}>
        <textarea ref={box} rows={3} value={text} maxLength={160} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          placeholder="พิมพ์ว่าตัวละครจะทำอะไร เช่น ปีนต้นไม้ดูทาง, แทงหมาป่าเงาที่คอ, ดื่มยาแล้วถอยไปหลังเสา" />
        <button className="primary" disabled={!text.trim()}><Send size={16} /> ส่ง <kbd>Enter</kbd></button>
      </form>
      <div className="rpg-mine"><span>✨ {skn}{c.cd > 0 ? ` (อีก ${c.cd} รอบ)` : ' พร้อมใช้'}</span>{B && <span>{B.e} ถนัด: {B.good}</span>}</div>
      <Chips h="⚔️ ต่อสู้" list={fight} />
      <Chips h="🎒 ของในกระเป๋า" list={bag} />
      <Chips h="👥 ผู้คนตรงนี้" list={people} />
      <Chips h="🗺️ ค้น / เดินทาง" list={go} />
      <Chips h="💡 GM แนะนำ" list={(r.options || []).map(o => ({ e: '💡', t: o }))} />
      <Chips h="🧭 อื่น ๆ" list={other} />
    </div>
  </div>;
}
