// ฉากในเกมนิติว่าไงฯ (560×190 พื้น y 150): crime = ห้องเกิดเหตุ, caught = โดนจับ, escape = หนีรอด
// ฉาก crime ใช้เงาปริศนาเสมอ ห้ามใส่หน้าตาผู้เล่นจริง (จะเฉลยว่าใครเป็นฆาตกร)
import React from 'react';
import { Char } from '../char.jsx';
import { Guy } from '../covers.jsx';
import * as K from '../scenery.jsx';
const { OL, N, Ink, At, Ln, Beam, Glow, Tower, Moon, Stars, Win, Lamp, Pendant, Table, Magnify, Cabinet, Clock } = K;

// รอยชอล์กรูปตัวละครไข่ (การ์ตูน ไม่มีเลือด)
export const Chalk = ({ s = 1 }) => <g transform={`scale(${s})`} fill="none" stroke="#fff" strokeWidth="3.4" strokeDasharray="7 5"><path d="M-34 0C-34 -15 -16 -19 4 -17C24 -16 34 -9 34 0C34 9 22 15 2 15C-18 16 -34 13 -34 0Z" /><path d="M-8 -17L-20 -29M8 -17L20 -28M32 -6L48 -12M32 6L48 10" /></g>;
// ป้ายเบอร์หลักฐาน
export const Tent = ({ n, c = '#ffd34d' }) => <g><path d="M-9 0L-6 -17H6L9 0Z" fill={c} /><text y="-4" textAnchor="middle" fontSize="12" fontWeight="900" fill={OL} stroke="none" fontFamily="Kanit,sans-serif">{n}</text></g>;
// เทปกั้นที่เกิดเหตุ
export const Tape = ({ x1, y1, x2, y2, t = 'ห้ามเข้า', n = 4, h = 15 }) => { const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  return <g transform={`translate(${x1} ${y1}) rotate(${a})`}><path d={`M0 ${-h / 2}H${L}V${h / 2}H0Z`} fill="#ffcf3f" />{N(n, i => <text key={i} x={(i + .5) * L / n} y={h * .27} textAnchor="middle" fontSize={h * .72} fontWeight="900" fill={OL} stroke="none" fontFamily="Kanit,sans-serif">{t}</text>)}</g>; };
// ผู้ร้ายปริศนา: ตัวดำ ตาขาว
export const Shade = ({ s = 1 }) => <g transform={`scale(${s})`}><path d="M-24 0C-28 -34 -20 -62 0 -62C20 -62 28 -34 24 0Z" fill="#2b2447" /><path d="M-32 -52Q0 -64 32 -52Q24 -44 0 -44Q-24 -44 -32 -52Z" fill="#3b3162" /><path d="M-18 -54Q-16 -80 0 -80Q16 -80 18 -54Q0 -60 -18 -54Z" fill="#3b3162" /><ellipse cx="-8" cy="-36" rx="5" ry="6" fill="#fff" stroke="none" /><ellipse cx="9" cy="-36" rx="5" ry="6" fill="#fff" stroke="none" /><circle cx="-6" cy="-35" r="2.4" fill={OL} stroke="none" /><circle cx="11" cy="-35" r="2.4" fill={OL} stroke="none" /><path d="M-6 -24Q2 -18 10 -25" fill="none" stroke="#fff" /></g>;

const Real = ({ a, x, y, s, mood, f }) => <g transform={`translate(${x} ${y})${f ? ' scale(-1 1)' : ''}`} stroke="none"><Char look={a.look} color={a.c} full size={s} x={-s / 2} y={-s * 1.365} mood={mood} /></g>;
const Sky = ({ id, c }) => <><defs><linearGradient id={id} x2="0" y2="1">{c.map((x, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={x} />)}</linearGradient></defs><rect width="560" height="190" fill={`url(#${id})`} stroke="none" /></>;
const Street = ({ id }) => <><Sky id={id} c={['#1c1746', '#4a3680', '#8a5a9c']} /><Stars p={[[40, 24], [120, 40], [210, 18], [330, 34], [420, 16], [520, 50]]} /><At x={478} y={42}><Moon r={20} /></At>
  <Ink w={1.4} c="#3a2f6c">{[[30, 60, 100], [96, 50, 76], [160, 66, 112], [240, 54, 84], [330, 60, 104], [402, 50, 74], [540, 60, 96]].map(([x, w, h], i) => <At key={i} x={x} y={150}><Tower w={w} h={h} c="#54468c" lit="#ffd982" k={i} /></At>)}</Ink><path d="M-6 150H566V196H-6Z" fill="#4a4270" /><Ln d="M20 172H90M150 172H220M280 172H350M410 172H480" c="#cfc3ee" w={3} o={.6} /></>;

const MODE = {
  crime: () => <><path d="M-6 -6H566V150H-6Z" fill="#4b3a7c" stroke="none" /><g fill="#fff" opacity=".045" stroke="none">{N(8, i => <path key={i} d={`M${i * 74} 0h37V150h-37z`} />)}</g><path d="M-6 142H566V152H-6Z" fill="#32265c" /><path d="M-6 150H566V196H-6Z" fill="#7a5478" /><Ln d="M-6 172H566M70 150v22M190 172v24M330 150v22M470 172v24" c="#533656" />
    <At x={92} y={66}><Win w={92} h={78} sky="#2b2f72" curt="#a5507c"><At x={14} y={-10} s={.5}><Moon r={20} /></At></Win></At><At x={470} y={152} s={.92}><Cabinet c="#8a5a7c" /></At><At x={470} y={44} s={.8}><Clock h={11} m={55} /></At>
    <At x={280} y={-4}><Pendant l={12} c="#c79bff" beam={96} o={.2} /></At><ellipse cx="280" cy="172" rx="96" ry="13" fill="#d9c2ff" opacity=".22" stroke="none" /><At x={280} y={170}><Chalk s={.86} /></At>
    <At x={196} y={184}><Tent n="1" /></At><At x={352} y={186}><Tent n="2" c="#6fb7ff" /></At><At x={394} y={164} s={.8}><Tent n="3" c="#ff7f8a" /></At>
    <g className="nt-peek"><At x={166} y={152} s={.86}><Shade /></At></g><Tape x1={-6} y1={132} x2={132} y2={164} n={2} /><Tape x1={430} y1={168} x2={568} y2={134} n={2} /></>,
  caught: ({ killer, sci }) => <><Street id="nt-c" /><At x={286} y={-12}><Beam w1={20} w2={130} h={176} c="#fff0b8" o={.34} /></At>
    <Real a={killer} x={286} y={166} s={82} mood="sad" /><g><path d="M262 132Q286 146 310 132" fill="none" strokeWidth="5" /><path d="M262 132Q286 146 310 132" fill="none" stroke="#c5cbe0" strokeWidth="2.4" strokeDasharray="4 3" /><circle cx="260" cy="131" r="7" fill="none" stroke="#c5cbe0" strokeWidth="3" /><circle cx="312" cy="131" r="7" fill="none" stroke="#c5cbe0" strokeWidth="3" /></g>
    <Guy c={9} hair="รองทรงสั้น" hat="หมวกตำรวจ" fit="ชุดตำรวจ" x={376} y={168} s={76} mood="happy" /><Real a={sci} x={190} y={168} s={74} mood="happy" /><At x={92} y={166}><K.Barrier n={5} /></At><At x={474} y={170}><K.Cone /></At></>,
  escape: ({ killer, sci }) => <><Street id="nt-e" /><At x={64} y={152}><Lamp /></At><g className="nt-run"><Real a={killer} x={416} y={166} s={82} mood="happy" /><Ln d="M340 118h-34M346 138h-48M340 156h-30" c="#fff" w={4} o={.6} /></g><Real a={sci} x={150} y={168} s={74} mood="shock" /><Guy c={3} hair="แสกข้าง" hc={1} hat="หมวกเฟดอร่า" fit="เสื้อโค้ตนักสืบ" x={226} y={168} s={76} mood="sad" /><At x={286} y={178}><Tent n="?" /></At></>,
};
export const NtScene = React.memo(function NtScene({ mode, slim, ...p }) { const M = MODE[mode]; return <svg className={'nt-scene' + (slim ? ' slim' : '')} viewBox="0 0 560 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Ink w={2.4}><M {...p} /></Ink></svg>; }, (a, b) => a.mode === b.mode && JSON.stringify([a.killer, a.sci]) === JSON.stringify([b.killer, b.sci]));
