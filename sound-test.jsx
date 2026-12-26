// หน้าลองฟังเสียงบนเครื่อง (ไม่ถูก build ขึ้นเว็บ เพราะ vite build ใช้แค่ index.html)
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './src/style.css'; import './src/themes.css'; import './src/effects.css'; import './src/juice.css';
import { play, setSynthOnly, setSfxTheme, setSfxVolume, tickDown, THEMES, SFX } from './src/sfx.js';
import { Juice, StageLight } from './src/juice.jsx';
import { Backdrop, Ambient } from './src/ui.jsx';
const G = { spyfall: ['🕵️', 'Spyfall Thai'], spy: ['🤫', 'SPY'], headword: ['🙈', 'คำบนหัว'], explore: ['🧭', 'ออกสำรวจ'], werewolf: ['🐺', 'แวร์วูฟ'], cake: ['🍰', 'เค้กหายไปไหน'], boom: ['😾', 'กล่องแมวโมโห'], tam: ['🎨', 'สี่สีป่วน'], deal: ['💼', 'ปิดดีล!'], checkpoint: ['👮', 'จ่าตรวจวัยรุ่นทรงเอ'], clue: ['💡', 'แก๊งใบ้คำ'], draw: ['🎨', 'วาดตามสั่ง'], taak: ['🧺', 'ตากผ้าเรียงใจ'], sirai: ['🖍️', 'สีไรวะ'], insider: ['🤫', 'Insider'], kwai: ['⚡', 'คำไว'], dig: ['⛏️', 'ขุดสมบัติป่าช้า'], snake: ['🐍', 'อีนังงูพิษ'], yadong: ['🤠', 'ไพ่เนียนซาลูน'], quiz: ['⚡', 'ศึกควิซไวไฟ'], pics: ['🖼️', 'ภาพนี้มีพิรุธ'], pokdeng: ['🃏', 'ป๊อกเด้ง'], poker: ['♠️', 'โป๊กเกอร์'] };
const MAIN = { start: 'เริ่มเกม', join: 'เข้าห้อง', click: 'กดปุ่ม', select: 'เลือก', vote: 'โหวต', confirm: 'ยืนยัน', yourTurn: 'ถึงตาเรา', card: 'ลงไพ่', draw: 'จั่วไพ่', right: 'ถูก', wrong: 'ผิด', timeup: 'หมดเวลา', win: 'ชนะ', lose: 'แพ้' };
const NAME = { turn: 'เปลี่ยนตา', night: 'กลางคืน', morning: 'เช้า', death: 'ตาย', howl: 'หมาป่าหอน', sabotage: 'ก่อวินาศ', execute: 'ประหาร', reveal: 'เฉลย', roll: 'ทอยเต๋า', cash: 'เงินเข้า', coin: 'เหรียญ', whistle: 'นกหวีด', siren: 'ไซเรน', zip: 'รูดซิป', clean: 'ผ่านด่าน', slam: 'ตบโต๊ะ', round: 'รอบใหม่', clue: 'ใบ้คำ', flip: 'พลิกการ์ด', neutral: 'คำกลาง', enemy: 'คำอีกทีม', bomb: 'ระเบิด', liar: 'จับโกหก', tension: 'ลุ้น', survive: 'รอด', knock: 'ฟุบ' };
const btn = { padding: '14px 10px', borderRadius: 12, border: 0, background: 'var(--panel)', color: 'var(--text)', fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 3px 0 #0008' };
const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(128px,1fr))', gap: 10 };
const h2 = { fontSize: 18, margin: '24px 0 10px' };
function App() {
  const [t, setT] = useState('spyfall'), [splash, setSplash] = useState(''), [vol, setVol] = useState(80), [old, setOld] = useState(false);
  const pick = id => { setT(id); setSfxTheme(id); document.documentElement.dataset.theme = id; };
  useEffect(() => { pick('spyfall'); }, []);
  useEffect(() => { setSfxVolume(vol / 100); }, [vol]);
  const go = n => { play(true, n); if (n === 'start') setSplash(t + ':' + Date.now()); };
  const extra = Object.keys(THEMES[t] || {}).filter(n => !MAIN[n]);
  const Row = ({ l }) => <div style={grid}>{l.map(([n, s]) => <button key={n} data-s={n} style={btn} onClick={() => go(n)}>{s}</button>)}</div>;
  return <div className="app" style={{ maxWidth: 1080, margin: '0 auto', padding: 24 }}><Backdrop theme={t} /><Ambient theme={t} /><StageLight />
    <Juice on theme={t} name={G[t][1]} emoji={G[t][0]} start={splash} />
    <h1 style={{ fontSize: 26, margin: '0 0 6px' }}>ลองฟังเสียง: {G[t][0]} {G[t][1]}</h1>
    <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>ความดัง {vol}%<input type="range" min="0" max="100" value={vol} onChange={e => setVol(+e.target.value)} /></label>
    <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>{[[false, '🎧 เสียงใหม่ (earshot)'], [true, '🎹 เสียงเดิม (สังเคราะห์)']].map(([v, l]) => <button key={l} data-old={String(v)} style={{ ...btn, flex: 1, ...(old === v ? { background: 'var(--accent)', color: 'var(--on-accent)' } : {}) }} onClick={() => { setOld(v); setSynthOnly(v); }}>{l}</button>)}</div>
    <h2 style={h2}>1. เลือกเกม</h2>
    <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>{Object.entries(G).map(([id, [e, n]]) => <button key={id} data-g={id} style={{ ...btn, fontSize: 14, padding: '10px 8px', ...(id === t ? { background: 'var(--accent)', color: 'var(--on-accent)' } : {}) }} onClick={() => { pick(id); play(true, 'click'); }}>{e} {n}</button>)}</div>
    <h2 style={h2}>2. กดฟัง</h2><Row l={Object.entries(MAIN)} />
    {extra.length > 0 && <><h2 style={h2}>เสียงเฉพาะเกมนี้</h2><Row l={extra.map(n => [n, NAME[n] || n])} /></>}
    <h2 style={h2}>ใช้ร่วมทุกเกม</h2>
    <div style={grid}><button style={btn} onClick={() => { play(true, 'select'); [5, 4, 3, 2, 1].forEach((n, i) => setTimeout(() => tickDown(n), 400 + i * 1000)); }}>นับ 5 วิสุดท้าย</button>{Object.keys(SFX).filter(n => n.startsWith('rx')).map(n => <button key={n} style={{ ...btn, fontSize: 24, padding: 8 }} onClick={() => go(n)}>{n.slice(2)}</button>)}</div>
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
