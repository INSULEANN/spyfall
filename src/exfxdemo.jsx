// หน้าเดโมอนิเมชั่นเกม "ออกสำรวจ" (ไม่ได้ใช้ในเกมจริง) — เปิดที่ /exfx.html ตอนรัน npm run dev
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './themes.css';
import './play.css';
import { MissionFx, EndFx } from './explore.jsx';
import { makeAv } from './ui.jsx';
import { randomLook, fixLook } from './char.jsx';

const NAMES = { me: 'คุณ', a: 'ต้น', b: 'มายด์', c: 'บอส', d: 'แพร', e: 'เจ' };
const IDS = Object.keys(NAMES);
const ROLES = { me: 'lantern', a: 'traitor', b: 'traitor', c: 'explorer', d: 'explorer', e: 'mole' };
const myLook = () => { try { const v = JSON.parse(localStorage.getItem('sf-look')); if (v) return fixLook(v); } catch { /* ignore */ } return randomLook(); };
const myAvIdx = () => { try { const v = parseInt(localStorage.getItem('sf-av'), 10); return isNaN(v) ? 0 : v; } catch { return 0; } };
const mkPlayers = () => IDS.map((id, i) => ({ id, name: NAMES[id], av: id === 'me' ? myAvIdx() : (myAvIdx() + i * 3 + 1) % 16, joinedAt: i, look: id === 'me' ? myLook() : randomLook() }));

const DEMOS = [
  { g: 'ผลด่าน (3 วิ)', items: [
    { t: '✅ ผ่านด่าน (ไม่มีก่อวินาศ)', kind: 'm', fx: { ok: true, fails: 0, n: 3, stage: 1 } },
    { t: '✅ ผ่านด่าน (ก่อวินาศ 1 ใบ แต่ไม่พอ)', kind: 'm', fx: { ok: true, fails: 1, n: 4, stage: 3 } },
    { t: '💥 ด่านพัง (1 ใบ)', kind: 'm', fx: { ok: false, fails: 1, n: 3, stage: 0 } },
    { t: '💥 ด่านพัง (2 ใบ)', kind: 'm', fx: { ok: false, fails: 2, n: 5, stage: 2 } },
  ] },
  { g: 'จบเกม (4 วิ)', items: [
    { t: '🗡️ ผู้ถือตะเกียงโดนจับ (โจรพลิกชนะ)', kind: 'e', res: { winner: 'bad', reason: 'hunt' }, hunt: { target: 'me', hit: true } },
    { t: '🏚️ โจรก่อวินาศจนชนะ (ด่านพังครบ 3)', kind: 'e', res: { winner: 'bad', reason: 'stages' } },
    { t: '💔 คณะแตก (ค้านครบ 5 ครั้ง)', kind: 'e', res: { winner: 'bad', reason: 'rejects' } },
    { t: '🏆 นักสำรวจชนะ โจรชี้ผิดคน', kind: 'e', res: { winner: 'good', reason: 'hunt' }, hunt: { target: 'c', hit: false } },
    { t: '🏆 นักสำรวจชนะ (ไม่มีการชี้ตัว)', kind: 'e', res: { winner: 'good', reason: 'hunt' }, hunt: { skipped: true } },
  ] },
];

function Demo() {
  const [players, setPlayers] = useState(mkPlayers);
  const av = makeAv(players); const nameOf = id => NAMES[id] || '?';
  const [cur, setCur] = useState(null); const tm = useRef(0);
  const play = d => { clearTimeout(tm.current); const k = Date.now(); setCur({ ...d, k }); tm.current = setTimeout(() => setCur(c => (c?.k === k ? null : c)), d.kind === 'm' ? 3100 : 4300); };
  const r = { order: IDS, roles: ROLES, hunt: cur?.hunt };
  return <div style={{ maxWidth: 760, margin: '0 auto', padding: '28px 18px 60px' }}>
    <h1 style={{ fontFamily: 'var(--display)', margin: '0 0 4px' }}>🧭 ออกสำรวจ — เดโมอนิเมชั่น</h1>
    <p style={{ color: 'var(--muted)', margin: '0 0 18px', fontSize: 14 }}>กดปุ่มเพื่อเล่นแต่ละแบบ • “คุณ” ใช้ตัวละครที่แต่งไว้ในเครื่องนี้ คนอื่นสุ่มชุด • บทบาท: คุณ = ผู้ถือตะเกียง, ต้น/มายด์ = โจร, เจ = จอมแฝงตัว</p>
    <button className="secondary" onClick={() => setPlayers(p => p.map(x => x.id === 'me' ? x : { ...x, look: randomLook() }))}>🎲 สุ่มชุดคนอื่นใหม่</button>
    {DEMOS.map(s => <section key={s.g} style={{ marginTop: 22 }}>
      <h2 style={{ fontFamily: 'var(--display)', fontSize: 19, margin: '0 0 10px' }}>{s.g}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: 10 }}>
        {s.items.map(d => <button key={d.t} className="primary" style={{ justifyContent: 'flex-start', padding: '14px 16px', fontSize: 14 }} onClick={() => play(d)}>{d.t}</button>)}
      </div>
    </section>)}
    {cur?.kind === 'm' && <MissionFx key={'m' + cur.k} fx={{ ...cur.fx, k: cur.k }} />}
    {cur?.kind === 'e' && <EndFx key={'e' + cur.k} res={cur.res} r={r} av={av} nameOf={nameOf} />}
  </div>;
}

createRoot(document.getElementById('root')).render(<Demo />);
