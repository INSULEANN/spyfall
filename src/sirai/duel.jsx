// ท้าชิงช่อง: มินิเกม 5 วิ 3 แบบ (เฉพาะคู่ดวลเห็น) • ผลตัดสินใน huTick ไฟล์นี้แค่เล่นแล้วส่งแต้ม
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Char } from '../char.jsx';
import { COLORS, coord, tint } from './colors.js';

export const GAME_NAME = { rps: '✌️ เป่ายิ้งฉุบ', odd: '👀 หาสีเพี้ยน', tug: '💪 ชักเย่อ' };
const HOW = { rps: 'เลือกลับ ๆ แล้วเปิดพร้อมกัน', odd: '9 ช่อง มีช่องเดียวสีเพี้ยน ใครเจอก่อนชนะ', tug: 'กดรัว ๆ ใครกดเยอะกว่าชนะ' };
const HANDS = [['r', 'ค้อน'], ['s', 'กรรไกร'], ['p', 'กระดาษ']], INK = '#231a3a', SKIN = '#ffd9b0';
export function Hand({ v }) {
  const f = (x, y, h, rot = 0) => <rect x={x} y={y} width="13" height={h} rx="6.5" transform={`rotate(${rot} ${x + 6} ${y + h})`} />;
  return <svg viewBox="0 0 80 88" aria-hidden="true"><g fill={SKIN} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M27 66h28v18H27z" fill="#7fe3ff" />
    {v === 'p' && <>{f(14, 18, 40, -9)}{f(27, 8, 48)}{f(40, 9, 48, 3)}{f(53, 18, 40, 10)}</>}
    {v === 's' && <>{f(24, 6, 48, -13)}{f(41, 6, 48, 13)}</>}
    <path d="M17 46q0-8 9-8h29q9 0 9 9v9q0 16-19 16h-9q-19 0-19-16z" />
    {v === 'r' && <>{f(17, 32, 23)}{f(29, 29, 25)}{f(41, 29, 25)}{f(53, 32, 23)}</>}
    {v === 's' && <>{f(43, 40, 19)}{f(54, 42, 17)}</>}
    <path d={v === 'p' ? 'M18 56Q4 48 7 40q5-5 11 4l8 9' : 'M20 58q10-6 24-2 7 4 1 9-10 3-22 1'} />
  </g></svg>;
}

export function DuelBox({ d, me, av, who, srvNow, send, play }) {
  const foe = d.by === me ? d.own : d.by, show = d.st === 'show', mine = d.m[me], theirs = d.m[foe];
  // นาฬิกาละเอียดของตัวเอง (srvNow เดินทีละครึ่งวิ จึงเก็บส่วนต่างที่มากสุดไว้)
  const off = useRef(-Infinity); off.current = Math.max(off.current, srvNow - Date.now()); const clock = () => Date.now() + off.current - d.at;
  const [t, setT] = useState(clock), [tap, setTap] = useState(0), [hand, setHand] = useState(null), [miss, setMiss] = useState([]), [found, setFound] = useState(null);
  const T0 = 1400, T1 = T0 + 5000, stage = show ? 'show' : t < T0 ? 'intro' : t < T1 ? 'play' : 'wait';
  useEffect(() => { const k = setInterval(() => setT(clock()), 80); return () => clearInterval(k); }, []);
  const taps = useRef(0), sent = useRef(-1), seen = useRef(0), done = useRef(false), btn = useRef(null);
  useEffect(() => { if (stage === 'play') { seen.current = performance.now(); play('duelgo'); btn.current?.focus(); } }, [stage]);
  // ชักเย่อ: รวมยอดแล้วส่งทุก 0.6 วิ
  useEffect(() => { if (d.game !== 'tug' || stage !== 'play') return; const k = setInterval(() => { if (taps.current !== sent.current) { sent.current = taps.current; send(taps.current, false); } }, 600); return () => clearInterval(k); }, [stage]);
  useEffect(() => { if (d.game === 'tug' && stage === 'wait' && !done.current) { done.current = true; send(taps.current, true); } }, [stage]);
  useEffect(() => { if (show) play(d.win === me ? 'duelwin' : 'duellose'); }, [show]);
  const hit = () => { if (stage !== 'play' || d.game !== 'tug') return; taps.current++; setTap(taps.current); if (taps.current % 3 === 1) play('tap'); };
  useEffect(() => { if (d.game !== 'tug' || stage !== 'play') return; const k = e => { if (e.code !== 'Space' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) hit(); }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [stage]);
  const chooseHand = v => { if (hand || stage !== 'play') return; setHand(v); play('confirm'); send(v, true); };
  const spot = i => { if (found != null || stage !== 'play' || miss.includes(i)) return; if (i !== d.odd) { setMiss(m => [...m, i]); play('sorry'); return; } setFound(i); play('confirm'); send(performance.now() - seen.current + miss.length * 1000, true); };
  const odd = useMemo(() => tint(d.cell, d.n % 2 ? 1 : -1), [d.n]);
  const my = d.game === 'tug' ? Math.max(tap, mine?.v || 0) : 0, his = d.game === 'tug' ? theirs?.v || 0 : 0, pull = Math.max(-1, Math.min(1, (my - his) / 14));
  const side = (id, m) => <div className={'hd-side' + (show && d.win === id ? ' win' : '')}><Char look={av(id).look} color={av(id).c} full size={78} mood={show ? (d.win === id ? 'happy' : 'sad') : m} /><b>{who(id)}</b><small>{id === d.own ? '🏠 เจ้าของช่อง' : '⚔️ คนท้า'}</small></div>;
  const val = (m, id) => (d.game === 'rps' ? (m?.v ? <Hand v={m.v} /> : <em>ไม่ได้ออก</em>) : d.game === 'odd' ? <em>{m?.v ? `${(m.v / 1000).toFixed(2)} วิ` : 'หาไม่เจอ'}</em> : <em>{id === me ? my : m?.v || 0} ที</em>);
  const equal = (mine?.v ?? null) === (theirs?.v ?? null) || (d.game === 'tug' && (mine?.v || 0) === (theirs?.v || 0));
  return <div className="hd">
    <div className="hd-vs">{side(me, 'idle')}<div className="hd-mid"><span className="hd-cell" style={{ background: COLORS[d.cell] }}>⚔️</span><b>{coord(d.cell)}</b></div>{side(foe, 'idle')}</div>
    {!show && <i className="hd-time"><s style={{ width: (stage === 'intro' ? 1 : Math.max(0, (T1 - t) / 5000)) * 100 + '%' }} /></i>}
    <div className="hd-play">
      {stage === 'intro' && <div className="hd-intro"><b>{GAME_NAME[d.game]}</b><span>{HOW[d.game]}</span><small>เสมอ = เจ้าของช่องอยู่ต่อ</small></div>}
      {(stage === 'play' || stage === 'wait') && d.game === 'rps' && <div className="hd-hands">{HANDS.map(([v, n]) => <button key={v} type="button" className={hand === v ? 'on' : hand ? 'no' : ''} disabled={!!hand || stage !== 'play'} onClick={() => chooseHand(v)}><Hand v={v} /><span>{n}</span></button>)}</div>}
      {(stage === 'play' || stage === 'wait') && d.game === 'odd' && <div className="hd-odd">{Array.from({ length: 9 }, (_, i) => <button key={i} type="button" className={miss.includes(i) ? 'miss' : found === i ? 'hit' : ''} style={{ background: i === d.odd ? odd : COLORS[d.cell] }} onPointerDown={() => spot(i)} onClick={() => spot(i)} aria-label={`ช่องที่ ${i + 1}`}>{miss.includes(i) ? '+1 วิ' : found === i ? '✔' : ''}</button>)}</div>}
      {(stage === 'play' || stage === 'wait') && d.game === 'tug' && <><div className="hd-rope" style={{ '--x': -pull * 34 + '%' }}><u /><i /></div><button type="button" ref={btn} className="primary hd-tap" disabled={stage !== 'play'} onPointerDown={hit}>💪 ดึง! <b>{my}</b></button></>}
      {show && <div className="hd-res"><div className="hd-vals"><span>{val(mine, me)}</span><span>{val(theirs, foe)}</span></div>
        <b className={d.win === me ? 'win' : 'lose'}>{d.win === me ? '🎉 คุณชนะ!' : `${who(foe)}ชนะ`}{equal && ' (เสมอ เจ้าของอยู่ต่อ)'}</b>
        <span>{d.win === d.own ? (d.own === me ? 'ช่องนี้ยังเป็นของคุณ' : 'ต้องไปวางช่องว่างอื่นแทน') : d.by === me ? `ได้ช่อง ${coord(d.cell)} แล้ว` : 'โดนแย่งช่อง! เตรียมเลือกช่องใหม่ใน 10 วิ'}</span></div>}
    </div>
    {!show && <small className="hu-hint">{stage === 'intro' ? 'เตรียมตัว…' : stage === 'wait' ? 'หมดเวลา กำลังตัดสิน…' : hand || found != null ? `ส่งแล้ว รอ${who(foe)}…` : d.game === 'tug' ? 'กดปุ่ม หรือเคาะ Space รัว ๆ' : d.game === 'odd' ? 'กดผิดโดนบวก 1 วิ' : 'เลือกแล้วเปลี่ยนไม่ได้'}</small>}
  </div>;
}
