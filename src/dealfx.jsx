// อนิเมชันของเกมปิดดีล: ทอยเต๋า 3 มิติ + ฉากสั้น ๆ บอกว่าใครเพิ่งทำอะไร (จั่ว / ขอส่วน / ตกลง / ไม่เอา / เลือกหุ้นส่วน / ดีลล่ม)
// วางทับกลางกระดาน กดทะลุได้ ไม่บังปุ่ม • ข้อมูลมาจาก r.did = { n, k, by, … } ที่ทุกการกระทำเขียนไว้ใน deal.jsx
import React from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from './ui.jsx';
import './dealfx.css';

export const DICE_MS = 1350;  // เต๋ากลิ้งจนหยุด (หมวกเริ่มเดิน + ปุ่มเลือกโผล่หลังจากนี้)
export const FX_MS = { roll: 2500, draw: 2500, fail: 2500 }, FX_SMALL = 1900;
const PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
// ท่าหมุนของลูกเต๋าที่ทำให้หน้านั้นหันมาหาเรา (หน้าตรงข้ามรวมกันได้ 7)
const TURN = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
export function Dice({ n }) {
  const [x, y] = TURN[n] || TURN[1];
  return <div className="dx-throw"><div className="dx-tilt"><div className="dx-cube" style={{ '--rx': x + 'deg', '--ry': y + 'deg' }}>
    {[1, 2, 3, 4, 5, 6].map(f => <svg key={f} className={'dx-face f' + f} viewBox="0 0 100 100" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="17" fill="#fffaf0" stroke="#2a2340" strokeWidth="4" />
      <rect x="9" y="9" width="82" height="82" rx="13" fill="none" stroke="#e9d9b4" strokeWidth="3" />{PIPS[f].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={f === 1 ? 14 : 9.5} fill={f === 1 ? '#d9434b' : '#2a2340'} />)}</svg>)}
  </div></div></div>;
}
// หลังไพ่ของเกม (หมวกเจ้าสัวบนพื้นกรมท่า)
export const DealBack = () => <svg viewBox="0 0 70 100" aria-hidden="true"><rect x="2" y="2" width="66" height="96" rx="9" fill="#1f3f8a" stroke="#2a2340" strokeWidth="3" /><rect x="8" y="8" width="54" height="84" rx="6" fill="none" stroke="#f2c14e" strokeWidth="2" />
  <g stroke="#2a2340" strokeWidth="2" strokeLinejoin="round"><ellipse cx="35" cy="61" rx="20" ry="5" fill="#b8860b" /><path d="M24 60 V38 Q35 34 46 38 V60 Q35 64 24 60 Z" fill="#f2c14e" /><path d="M24 53 Q35 57 46 53 V60 Q35 64 24 60 Z" fill="#7a1f2b" /></g></svg>;
const Case = () => <svg className="dx-case" viewBox="0 0 120 100" aria-hidden="true"><g stroke="#2a2340" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
  <g className="dx-half l"><path d="M60 30 H20 Q10 30 10 40 V80 Q10 90 20 90 H54 L62 74 L52 58 L62 44 Z" fill="#9a5a2c" /><path d="M42 30 V20 Q42 13 50 13 H58" fill="none" strokeWidth="6" /><path d="M10 52 H54" fill="none" /></g>
  <g className="dx-half r"><path d="M60 30 H100 Q110 30 110 40 V80 Q110 90 100 90 H54 L62 74 L52 58 L62 44 Z" fill="#b06a36" /><path d="M78 30 V20 Q78 13 70 13 H64" fill="none" strokeWidth="6" /><path d="M56 52 H110" fill="none" /></g></g>
  <g className="dx-paper" fill="#fffaf0" stroke="#2a2340" strokeWidth="2.5"><rect x="38" y="40" width="18" height="24" rx="2" /><rect x="62" y="44" width="18" height="24" rx="2" /><rect x="50" y="34" width="18" height="24" rx="2" /></g></svg>;

// ev = r.did • mine = การ์ดที่เราเพิ่งจั่ว (เห็นเฉพาะเครื่องเรา) • at = จุดกลางกระดานบนจอ • Card/Icon ส่งมาจาก deal.jsx
export function DealFx({ ev, av, name, mine, at, over, Card, icon }) {
  if (!ev || typeof document === 'undefined') return null;
  const who = name(ev.by), big = !!FX_MS[ev.k]; let body;
  if (ev.k === 'roll') body = <><Dice n={ev.die} /><span className="dx-say late"><Avatar id={ev.by} av={av} size={34} /><b>{who} ทอยได้ <em>{ev.die}</em>{over ? ' — จบเกม!' : ` เดิน ${ev.die} ช่อง`}</b></span></>;
  else if (ev.k === 'draw' || ev.k === 'fail') { const to = ev.to || ev.by, c = ev.c || 0, show = mine?.length ? mine : null;
    body = <>{ev.k === 'fail' ? <><Case /><span className="dx-say bad"><b>💨 ดีลล่ม!</b></span></> : <div className="dx-deck">{[0, 1, 2].map(i => <i key={i}><DealBack /></i>)}</div>}
      {c > 0 && <div className={'dx-cards' + (show ? ' mine' : '') + (ev.k === 'fail' ? ' wait' : '')}>{Array.from({ length: c }, (_, i) => <span key={i} style={{ '--i': i, '--m': i - (c - 1) / 2 }}><i className="bk"><DealBack /></i>{show?.[i] && <i className="fr dc-hand"><Card id={show[i]} /></i>}</span>)}</div>}
      <span className={'dx-say' + (ev.k === 'fail' ? ' late' : '')}><Avatar id={to} av={av} size={34} /><b>{c > 0 ? <>{name(to)} {ev.k === 'fail' ? 'ได้การ์ดปลอบใจ' : 'จั่วการ์ด'} <em>+{c}</em></> : `${who} ถอนตัว`}</b></span></>;
  } else { const T = { ask: ['🙏', `ขอ ${ev.w} ส่วน`, ''], cand: ['🙋', `ขอแค่ ${ev.w} ส่วน`, ''], yes: ['✅', 'ตกลง!', 'good'], no: ['❌', 'ไม่เอา!', 'bad'], add: [icon?.(ev.p), `เลือก${ev.pn}เข้าดีล`, 'good'], del: [icon?.(ev.p), `เอา${ev.pn}ออก`, 'bad'] }[ev.k]; if (!T) return null;
    body = <div className={'dx-talk ' + T[2] + ' k-' + ev.k}><Avatar id={ev.by} av={av} size={56} /><div><small>{who}</small><b>{T[1]}</b></div><span className="dx-ico">{T[0]}</span></div>; }
  return createPortal(<div className={'dx' + (over ? ' over' : '') + (big ? ' big' : '')} role="status" style={over || !at ? undefined : { left: at.x, top: at.y }}>{body}</div>, document.body);
}
