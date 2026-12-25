// ฉากเคลื่อนไหวของเกมเค้ก: ห้องครัวกลางดึก — แสดงเฉพาะสิ่งที่ "เรา" เห็น (ไม่เผยข้อมูลลับ)
// mode: sleep | there | vanish | gone | thief | morning
// ผัง 400×190: เคาน์เตอร์+หน้าต่าง (ซ้าย) • นาฬิกา (122,40) • ตู้เย็น (160–234) • โคมไฟเพดาน (282) • เตียง/โต๊ะ (ขวา) • พื้น y150
// ขยับด้วย transform/opacity เท่านั้น • ชิ้นที่มี className ห้ามมี transform= ในแอตทริบิวต์ (จะหมุนผิดจุดเพราะ fill-box)
import React from 'react';
import './cakestage.css';
import { Mouse, Extra } from './beasts.jsx';

import { CakeS, Cabinet, Ink, At } from './scenery.jsx';

const OL = '#2a2340';
const INK = { stroke: OL, strokeWidth: 1.9, strokeLinejoin: 'round' };
const Cake = ({ x = 0, y = 0, s = 1 }) => <g transform={`translate(${x} ${y + 13 * s}) scale(${s})`}><Ink w={1.9}><CakeS /></Ink></g>;
const Twinkle = ({ x, y, s = 1, d = 0, c = "#fff4c9" }) => <g stroke="none" transform={`translate(${x} ${y}) scale(${s})`}><path className="cs-spark" style={{ animationDelay: d + 's' }} d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill={c} /></g>;

export function CakeStage({ mode = 'sleep', hour = 0 }) {
  const night = mode !== 'morning'; const open = ['there', 'vanish', 'gone', 'thief', 'morning'].includes(mode);
  const cakeIn = mode === 'there' || mode === 'vanish';
  const id = 'cs-' + mode;
  const C = night ? { wall: '#4a4488', wall2: '#5f58a4', stripe: '#554e98', tile: '#7d78bc', tile2: '#6d68ae', floor: '#6f5570', plank: '#58425c', wood: '#7f6098', wood2: '#5f4a78', top: '#c4b4d0' }
    : { wall: '#ffe2b8', wall2: '#ffd09a', stripe: '#ffd8a8', tile: '#eef6fb', tile2: '#d8e8f2', floor: '#c9a46a', plank: '#b8915a', wood: '#b9824e', wood2: '#9b6a3c', top: '#efe8dc' };
  return <div className={'cake-stage cs-' + mode} aria-hidden="true">
    <svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id + '-wall'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.wall} /><stop offset="1" stopColor={C.wall2} /></linearGradient>
        <linearGradient id={id + '-beam'} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff4c9" stopOpacity=".6" /><stop offset="1" stopColor="#fff4c9" stopOpacity="0" /></linearGradient>
        <radialGradient id={id + '-glow'}><stop offset="0" stopColor="#fff4c9" stopOpacity=".7" /><stop offset="1" stopColor="#fff4c9" stopOpacity="0" /></radialGradient>
        <linearGradient id={id + '-sunbeam'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6c8" stopOpacity=".55" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></linearGradient>
        <clipPath id={id + '-win'}><rect x="22" y="22" width="70" height="56" rx="5" /></clipPath>
      </defs>
      {/* ผนังลายทาง + บัวเพดาน */}
      <rect width="400" height="190" fill={`url(#${id}-wall)`} />
      {Array.from({ length: 20 }, (_, i) => <rect key={i} x={i * 20} y="0" width="8" height="150" fill={C.stripe} opacity=".45" />)}
      <rect x="-3" y="-3" width="406" height="11" fill={C.wood2} {...INK} />
      {/* หน้าต่าง: ฟ้า/พระจันทร์/เมฆ/นก + ผ้าม่าน */}
      <rect x="22" y="22" width="70" height="56" rx="5" fill={night ? '#2a3268' : '#a8dcff'} />
      <g clipPath={`url(#${id}-win)`}>
        {night ? <><circle cx="44" cy="38" r="16" fill={`url(#${id}-glow)`} /><circle cx="44" cy="38" r="9" fill="#ffe9c7" /><circle cx="48" cy="35" r="8" fill="#2a3268" />
          <g className="cs-tw" fill="#fff"><circle cx="76" cy="32" r="1.4" /><circle cx="70" cy="64" r="1.2" /><circle cx="34" cy="66" r="1" /><circle cx="84" cy="50" r="1" /></g>
          <g className="cs-cloud"><ellipse cx="60" cy="56" rx="14" ry="4" fill="#6a68a8" /><ellipse cx="68" cy="53" rx="8" ry="4" fill="#6a68a8" /></g></>
          : <><g className="cs-sun"><circle cx="57" cy="64" r="20" fill="#fff3b0" opacity=".5" /><circle cx="57" cy="64" r="12" fill="#ffd34d" /></g>
            <g className="cs-cloud"><ellipse cx="40" cy="36" rx="12" ry="4.5" fill="#fff" /><ellipse cx="47" cy="33" rx="7" ry="4.5" fill="#fff" /></g>
            <g className="cs-bird"><path d="M0 0 q4 -4 8 0 q4 -4 8 0" stroke="#3a4a6a" strokeWidth="1.6" fill="none" strokeLinecap="round" /></g></>}
      </g>
      <rect x="22" y="22" width="70" height="56" rx="5" fill="none" stroke={OL} strokeWidth="6.4" /><path d="M57 22 V78 M22 50 H92" stroke={OL} strokeWidth="5" /><rect x="22" y="22" width="70" height="56" rx="5" fill="none" stroke="#f0dcb8" strokeWidth="2.8" /><path d="M57 23 V77 M23 50 H91" stroke="#f0dcb8" strokeWidth="1.8" />
      <g className="cs-curt l"><path d="M14 16 H34 C30 36 34 58 26 84 H14 Z" fill={night ? '#c9688c' : '#ff8fa8'} {...INK} /></g>
      <g className="cs-curt r"><path d="M100 16 H80 C84 36 80 58 88 84 H100 Z" fill={night ? '#c9688c' : '#ff8fa8'} {...INK} /></g>
      <rect x="8" y="11" width="98" height="6" rx="3" fill="#9a6b42" {...INK} />
      {/* แสงแดดยามเช้าส่องจากหน้าต่าง + ฝุ่นลอย */}
      {!night && <><polygon className="cs-sunbeam" points="22,78 92,78 190,150 70,150" fill={`url(#${id}-sunbeam)`} />
        <g className="cs-motes" fill="#fff6c8">{[[60, 110], [90, 96], [120, 126], [80, 136], [140, 112]].map(([x, y], i) => <circle key={i} style={{ animationDelay: -i * 0.7 + 's' }} cx={x} cy={y} r="1.4" />)}</g></>}
      {/* เคาน์เตอร์ใต้หน้าต่าง: กระเบื้อง กาน้ำ ต้นไม้ */}
      {Array.from({ length: 6 }, (_, i) => Array.from({ length: 2 }, (_, j) => <rect key={i + '-' + j} x={6 + i * 17} y={84 + j * 10} width="16" height="9" fill={(i + j) % 2 ? C.tile : C.tile2} />))}
      <g {...INK}><rect x="-3" y="104" width="112" height="47" fill={C.wood} /><path d="M92 106H109V151H92Z" fill={OL} opacity=".15" stroke="none" /><rect x="-3" y="100" width="116" height="6" rx="2" fill={C.top} /><rect x="8" y="112" width="42" height="33" rx="3" fill={C.wood2} /><rect x="58" y="112" width="42" height="33" rx="3" fill={C.wood2} /><circle cx="44" cy="129" r="2.2" fill="#ffcf5a" strokeWidth="1.3" /><circle cx="64" cy="129" r="2.2" fill="#ffcf5a" strokeWidth="1.3" /></g>
      <g transform="translate(26 100)" {...INK}><path d="M-8 0 L-6 -12 H6 L8 0 Z" fill={'#e8754a'} /><path d="M-6 -12 q-6 -4 -4 -10 q5 3 4 10 M0 -12 q0 -8 4 -12 q2 6 -4 12 M6 -12 q6 -4 6 -10 q-6 2 -6 10" fill={night ? '#4f9a78' : '#3fb56a'} /></g>
      <g transform="translate(84 101)"><path d="M-10 0 Q-11 -14 0 -15 Q11 -14 10 0 Z" fill={night ? '#6a6a90' : '#c0c6d6'} stroke={OL} strokeWidth="1.2" /><path d="M10 -8 l7 -4" stroke={night ? '#6a6a90' : '#c0c6d6'} strokeWidth="3" strokeLinecap="round" /><rect x="-4" y="-18" width="8" height="3" rx="1.5" fill={OL} />
        {!night && <g className="cs-steam"><path d="M17 -14 q-3 -5 0 -9 q3 -4 0 -8" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".7" /></g>}</g>
      {/* นาฬิกา */}
      <g transform="translate(130 40)"><circle r="18" fill="#ffcf5a" {...INK} /><circle r="14.5" fill="#fffaf0" {...INK} strokeWidth="1.4" />{[0, 1, 2, 3].map(i => <rect key={i} x="-1" y="-13" width="2" height="4" fill={OL} transform={`rotate(${i * 90})`} />)}
        <path d="M0 0 V-10" stroke="#e0485e" strokeWidth="2.8" strokeLinecap="round" transform={`rotate(${(hour % 12) * 30})`} /><path className="cs-min" d="M0 0 H10" stroke={OL} strokeWidth="2" strokeLinecap="round" /><circle r="2" fill={OL} />
        {hour > 0 && <text y="31" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff" stroke={OL} strokeWidth="3" paintOrder="stroke" fontFamily="Kanit,sans-serif">ตี {hour}</text>}</g>
      {/* โคมไฟเพดาน */}
      <g transform="translate(282 0)"><path d="M0 0 V22" stroke={OL} strokeWidth="2" /><path d="M-14 34 Q-12 20 0 20 Q12 20 14 34 Z" fill={night ? '#c98a4a' : '#ffb03a'} stroke={OL} strokeWidth="1.4" />
        {!night && <><ellipse cx="0" cy="36" rx="7" ry="3" fill="#fff6c8" /><polygon points="-12,36 12,36 46,150 -46,150" fill="#fff6c8" opacity=".12" /></>}</g>
      {/* พื้นไม้ + บัวพื้น + พรม */}
      <rect y="150" width="400" height="40" fill={C.floor} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${i * 48 + (i % 2) * 20} 150 V190`} stroke={C.plank} strokeWidth="2" />)}
      <path d="M0 162 H400 M0 176 H400" stroke={C.plank} strokeWidth="1.2" opacity=".6" />
      <rect x="-3" y="145" width="406" height="6" fill={C.top} {...INK} />
      <ellipse cx="200" cy="172" rx="60" ry="9" fill={night ? '#a8587c' : '#e8728a'} {...INK} /><ellipse cx="200" cy="172" rx="48" ry="6" fill="none" stroke={night ? '#d88fae' : '#ffc4d0'} strokeWidth="2" strokeDasharray="4 4" />
      {/* ตู้เย็น */}
      <g transform="translate(160 40)" {...INK}>
        <rect x="2" y="104" width="74" height="8" rx="4" fill="#0004" stroke="none" />
        <rect width="74" height="110" rx="8" fill="#c9b8f0" />
        <rect x="6" y="8" width="62" height="96" rx="4" fill={open ? '#fff6d6' : '#d4cbec'} />
        {open && <rect className="cs-flick" x="6" y="8" width="62" height="96" rx="4" fill="#fff" opacity=".3" stroke="none" />}
        {open && <><path d="M10 40 H64 M10 72 H64" stroke="#e8d9a8" strokeWidth="3" /><rect x="12" y="20" width="10" height="18" rx="2" fill="#bfe3ff" /><rect x="13" y="16" width="8" height="5" rx="2" fill="#fff" /><rect x="50" y="52" width="12" height="18" rx="3" fill="#ffd27a" /><circle cx="22" cy="92" r="6" fill="#ffb03a" /><circle cx="36" cy="94" r="5" fill="#ff6b6b" /><rect x="46" y="86" width="16" height="12" rx="2" fill="#9ae6a5" /></>}
        {open && <ellipse cx="34" cy="70" rx="18" ry="3.5" fill="#fff" stroke="#e8d9a8" strokeWidth="1.5" />}
        {cakeIn && <g className={mode === 'vanish' ? 'cs-cake-in' : 'cs-cake-glow'}><Cake x={34} y={58} s={0.9} /></g>}
        {mode === 'there' && <><Twinkle x={14} y={50} s={.8} /><Twinkle x={56} y={46} s={1} d={.5} /><Twinkle x={44} y={64} s={.6} d={1} /></>}
        {(mode === 'gone' || mode === 'morning') && <g fill="#ffe9c7" strokeWidth="1.1"><circle cx="28" cy="69" r="1.8" /><circle cx="36" cy="70" r="1.4" /><circle cx="41" cy="68" r="1.6" fill="#ff8fb3" /><path d="M24 70 q4 -3 6 0" stroke="#ff8fb3" strokeWidth="1.4" fill="none" />
          <text x="34" y="58" textAnchor="middle" fontSize="16" fill="#ff5f6d" fontWeight="900" fontFamily="Kanit,sans-serif" strokeWidth="3" paintOrder="stroke" className="cs-q">?</text></g>}
        {open && <path d="M74 8 L150 0 L150 110 L74 104 Z" fill={`url(#${id}-beam)`} className="cs-beam" stroke="none" />}
        {open && night && <g className="cs-mist" fill="#e8f4ff" stroke="none">{[0, 1, 2].map(i => <circle key={i} style={{ animationDelay: i * 0.8 + 's' }} cx={30 + i * 10} cy="104" r="6" />)}</g>}
        <g className={open ? 'cs-door open' : 'cs-door'}><rect width="74" height="110" rx="8" fill="#b9a4ea" /><path d="M5 6Q5 4 8 4H22L10 34H5Z" fill="#fff" opacity=".25" stroke="none" /><path d="M0 36 H74" /><rect x="60" y="12" width="5" height="18" rx="2.5" fill="#9b8fc0" /><rect x="60" y="44" width="5" height="30" rx="2.5" fill="#9b8fc0" />
          <circle cx="20" cy="18" r="6" fill="#ff8fb3" /><rect x="28" y="12" width="12" height="9" rx="2" fill="#ffd23f" /><rect x="14" y="76" width="22" height="16" rx="2" fill="#ffe9c7" /><path d="M17 81 h14 M17 86 h10" stroke="#c9b48a" strokeWidth="1.4" /><circle cx="44" cy="58" r="5" fill="#7ad1ff" /></g>
      </g>
      {/* เตียง + คนหลับหายใจ (ตอนหลับ) */}
      {mode === 'sleep' && <g {...INK}>
        <rect x="374" y="100" width="12" height="50" rx="3" fill="#a0673a" /><rect x="258" y="106" width="16" height="44" rx="4" fill="#a0673a" />
        <rect x="262" y="120" width="120" height="26" rx="6" fill="#c98f5e" />
        <ellipse cx="290" cy="116" rx="17" ry="8" fill="#e8e4f8" />
        <g transform="translate(322 119) rotate(-90)"><Extra who="sleeper" size={33} mood="" /></g>
        <g className="cs-breath"><path d="M301 124 Q322 95 376 110 L376 130 L301 130 Z" fill="#ff8fb3" /><path d="M312 112 q14 -8 32 -5 M330 118 q14 -2 28 0" stroke="#ffb3c8" strokeWidth="2" fill="none" /></g>
        <g className="cs-bubble"><circle cx="291" cy="124" r="3" fill="#cfe8ff" opacity=".8" /></g>
        <g className="cs-z" fill="#ffe9c7" strokeWidth="3" paintOrder="stroke" fontFamily="Kanit,sans-serif" fontWeight="900"><text x="300" y="94" fontSize="12">z</text><text x="310" y="82" fontSize="15">z</text><text x="322" y="68" fontSize="18">Z</text></g>
        <g transform="translate(244 128)"><rect x="-10" y="0" width="20" height="22" rx="2" fill="#a0673a" /><path d="M-8 -4 L-5 -17 H5 L8 -4 Z" fill="#ffd877" /><path d="M0 0 V-4" /></g></g>}
      {/* โต๊ะครัวด้านขวา (ตอนตื่น) */}
      {mode !== 'sleep' && <g {...INK}><rect x="300" y="112" width="90" height="8" rx="3" fill="#c98f5e" /><rect x="306" y="120" width="6" height="30" fill="#a0673a" /><rect x="378" y="120" width="6" height="30" fill="#a0673a" />
        <rect x="320" y="96" width="16" height="16" rx="3" fill="#fff" /><path d="M336 100 q6 2 0 8" strokeWidth="2" fill="none" />
        <g transform="translate(362 112)"><ellipse rx="14" ry="3" fill="#fff" /><circle cx="-4" cy="-4" r="4" fill="#ff6b6b" /><circle cx="4" cy="-4" r="4" fill="#ffb03a" /><circle cx="0" cy="-8" r="4" fill="#9ae6a5" /></g></g>}
      {/* รอยเท้าหนู */}
      {(mode === 'gone' || mode === 'morning' || mode === 'vanish') && <g className="cs-steps" fill={night ? '#ffe9c780' : '#7a5a3a'}>{[0, 1, 2, 3, 4, 5, 6].map(i => <g key={i} style={{ animationDelay: i * 0.18 + 's' }}><ellipse cx={250 + i * 22} cy={166 + (i % 2) * 6} rx="3" ry="2" /><ellipse cx={256 + i * 22} cy={162 + (i % 2) * 6} rx="1.2" ry="1" /><ellipse cx={255 + i * 22} cy={168 + (i % 2) * 6} rx="1.2" ry="1" /></g>)}</g>}
      {/* หนูขโมย */}
      {mode === 'vanish' && <g className="cs-run"><g transform="scale(.82)"><g className="cs-m1"><Mouse pose="run" /></g><g className="cs-m2"><Mouse pose="grab" /></g><g className="cs-m3"><g transform="scale(-1 1)"><Mouse pose="carry" item={<Cake x={-24} y={-22} s={0.72} />} /></g></g></g></g>}
      {mode === 'vanish' && <g className="cs-dust" fill="#c9c2dd">{[0, 1, 2].map(i => <circle key={i} style={{ animationDelay: i * 0.12 + 's' }} cx="300" cy="158" r="5" />)}</g>}
      {mode === 'thief' && <g transform="translate(288 164)"><Mouse pose="munch" item={<g className="cs-bite"><Cake x={-26} y={-21} s={0.85} /></g>} /></g>}
      {mode === 'thief' && <><g className="cs-yum"><text x="226" y="112" fontSize="14" fontWeight="900" fill="#ffd23f" stroke={OL} strokeWidth="3" paintOrder="stroke" fontFamily="sans-serif">งั่ม!</text></g><Twinkle x={286} y={118} s={.9} d={.2} c="#ff9fb3" /><Twinkle x={240} y={126} s={.7} d={.8} c="#ff9fb3" /></>}
      {mode === 'gone' && <g className="cs-tailout"><path d="M386 150 q14 -2 16 -14" stroke="#ff9fb3" strokeWidth="3" fill="none" strokeLinecap="round" /></g>}
      {mode === 'gone' && <g className="cs-dust out" fill="#c9c2dd">{[0, 1, 2].map(i => <circle key={i} style={{ animationDelay: i * 0.25 + 's' }} cx="384" cy="154" r="5" />)}</g>}
      {mode === 'gone' && <g fontFamily="sans-serif" fontWeight="900" fill="#ff8a94">{[[250, 92, 14, 0], [140, 108, 12, .6], [270, 70, 18, 1.2]].map(([x, y, s, d], i) => <text key={i} className="cs-qq" style={{ animationDelay: d + 's' }} x={x} y={y} fontSize={s}>?</text>)}</g>}
      {mode === 'morning' && <g transform="translate(330 70)"><g className="cs-q2"><text textAnchor="middle" fontSize="22" fontWeight="900" fill="#c0213a" stroke="#fff" strokeWidth="3" paintOrder="stroke" fontFamily="sans-serif">?!</text></g></g>}
    </svg>
    <span className="cs-cap">{{ sleep: '😴 หลับอยู่…', there: '🍰 เค้กยังอยู่!', vanish: '🐭 เห็นจอมแอบกินคามือ!', gone: '😱 เค้กหายไปแล้ว!', thief: '😋 งั่ม ๆ แอบกินอยู่…', morning: '☀️ เช้าแล้ว — ใครกิน?' }[mode]}</span>
  </div>;
}
