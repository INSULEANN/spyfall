// ภาพประกอบของแต่ละเกม วาดด้วย SVG ล้วน (คมทุกขนาดจอ ไม่ต้องโหลดไฟล์รูป)
// viewBox 400×260 ทุกฉาก — ของสำคัญอยู่แถบกลาง เพราะการ์ดเกมจะครอปบน-ล่าง
import React from 'react';
import COVERS from './covers.jsx';
import { Char } from './char.jsx';

// ภาพปกแต่ละเกมอยู่ใน covers.jsx • ไฟล์นี้เหลือภาพหัวเว็บกับโลโก้
const HbCard = ({ x, y, a, bg, line, e, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
  <rect x="-34" y="-46" width="68" height="94" rx="9" fill="#0006" transform="translate(4 6)" />
  <rect x="-34" y="-46" width="68" height="94" rx="9" fill={bg} stroke={line} strokeWidth="3" />
  <rect x="-27" y="-39" width="54" height="80" rx="6" fill="none" stroke={line} strokeWidth="1" opacity=".45" />
  <text y="12" textAnchor="middle" fontSize="34">{e}</text></g>;
const HbDie = ({ x, y, a, s = 1, fill = 'url(#hb-die)', pip = '#2b1a20', n = 5 }) => { const P = { 1: [[0, 0]], 2: [[-11, -11], [11, 11]], 3: [[-11, -11], [0, 0], [11, 11]], 4: [[-11, -11], [11, -11], [-11, 11], [11, 11]], 5: [[-11, -11], [11, -11], [0, 0], [-11, 11], [11, 11]], 6: [[-11, -12], [11, -12], [-11, 0], [11, 0], [-11, 12], [11, 12]] }[n];
  return <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><rect x="-27" y="-27" width="54" height="54" rx="11" fill="#0005" transform="translate(3 5)" />
    <rect x="-27" y="-27" width="54" height="54" rx="11" fill={fill} stroke="#2a2340" strokeWidth="2.6" strokeLinejoin="round" /><rect x="-22" y="-23" width="30" height="8" rx="4" fill="#fff" opacity=".35" />
    <g fill={pip}>{P.map(([px, py], i) => <circle key={i} cx={px} cy={py} r="5" />)}</g></g>; };
const HbPawn = ({ x, y, c, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <ellipse cy="2" rx="20" ry="5" fill="#0005" />
  <path d="M-18 0 q-2 -6 4 -8 l6 -16 q-10 -3 -10 -10 q0 -6 9 -6 q-5 -5 -5 -11 q0 -13 14 -13 q14 0 14 13 q0 6 -5 11 q9 0 9 6 q0 7 -10 10 l6 16 q6 2 4 8Z" fill={c} stroke="#2a2340" strokeWidth="2.6" strokeLinejoin="round" />
  <path d="M-4 -58 q-6 2 -6 9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".45" /></g>;
const HbChip = ({ x, y, c, n = 4 }) => <g transform={`translate(${x} ${y})`}>{Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(0 ${-i * 6})`}>
  <ellipse rx="17" ry="7" fill="#0004" transform="translate(0 3)" /><ellipse rx="17" ry="7" fill={c} stroke="#2a2340" strokeWidth="2" /><ellipse rx="11" ry="4.4" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" opacity=".8" /></g>)}</g>;
export function HubArt() {
  return <svg className="hub-art" viewBox="-250 0 890 240" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
    <defs><linearGradient id="hb-die" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe3a0" /><stop offset="1" stopColor="#f6ad4d" /></linearGradient>
      <linearGradient id="hb-die2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff9a9a" /><stop offset="1" stopColor="#d6303a" /></linearGradient>
      <radialGradient id="hb-gold" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd27a" stopOpacity=".8" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
      <radialGradient id="hb-spot" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
    <ellipse cx="400" cy="130" rx="260" ry="120" fill="url(#hb-spot)" />
    {/* คอนเฟตตีและประกาย */}
    <g>{[[130, 30, '#ffd34d'], [210, 200, '#7fd0ff'], [300, 18, '#ff8fb3'], [470, 16, '#9ae07a'], [612, 70, '#ffd34d'], [560, 222, '#ff8fb3'], [90, 150, '#c89aff'], [250, 110, '#ffd34d'], [520, 120, '#7fd0ff']].map(([x, y, c], i) => <rect key={i} x={x} y={y} width="7" height="3.5" rx="1.5" fill={c} transform={`rotate(${i * 37} ${x} ${y})`} opacity=".85" />)}</g>
    <g fill="#fff3b0">{[[160, 70], [360, 26], [588, 140], [230, 36], [440, 214]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 7} l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2Z`} opacity=".8" />)}</g>
    {/* ของเพิ่มฝั่งซ้ายสุด (ค่อย ๆ จางเข้าหาข้อความ) */}
    <g>{[[-200, 40, '#ff8fb3'], [-120, 210, '#ffd34d'], [-40, 24, '#7fd0ff'], [-150, 120, '#9ae07a']].map(([x, y, c], i) => <rect key={i} x={x} y={y} width="7" height="3.5" rx="1.5" fill={c} transform={`rotate(${i * 41} ${x} ${y})`} opacity=".85" />)}</g>
    <HbCard x={-170} y={128} a={-14} bg="#2a1a3a" line="#c89aff" e="🎂" s={.8} />
    <HbCard x={-104} y={108} a={4} bg="#10223a" line="#7fd0ff" e="⚡" s={.84} />
    <HbCard x={-36} y={130} a={16} bg="#2a2410" line="#ffd34d" e="🗺️" s={.8} />
    <HbDie x={-210} y={210} a={18} s={.72} fill="#fff" n={4} />
    <HbPawn x={-60} y={234} c="#ffd34d" s={.7} />
    <HbChip x={30} y={226} c="#3fbf8a" n={3} />
    {/* การ์ดเกมฝั่งซ้าย (จาง ๆ กลืนกับข้อความ) */}
    <HbCard x={120} y={120} a={-22} bg="#1d3320" line="#8fd06a" e="🐷" s={.82} />
    <HbCard x={190} y={104} a={-8} bg="#3a1a10" line="#ff9a3a" e="💥" s={.86} />
    <HbCard x={250} y={132} a={12} bg="#13261c" line="#6fbf4a" e="🐍" s={.8} />
    {/* พัดการ์ดหลักตรงกลาง */}
    <HbCard x={330} y={112} a={-18} bg="#2c191d" line="#e9b84e" e="🏯" />
    <HbCard x={384} y={96} a={-6} bg="#111515" line="#ff4f4f" e="🕵️" />
    <HbCard x={440} y={94} a={6} bg="#0f1429" line="#d6dfff" e="🐺" />
    <HbCard x={494} y={106} a={18} bg="#1c1a2a" line="#c8a070" e="⛏️" />
    {/* หีบสมบัติขวา */}
    <circle cx="590" cy="170" r="56" fill="url(#hb-gold)" />
    <g transform="translate(560 154)"><rect x="0" y="12" width="64" height="40" rx="5" fill="#0005" transform="translate(4 5)" />
      <rect x="0" y="12" width="64" height="40" rx="5" fill="#8a5530" stroke="#2a2340" strokeWidth="2.6" strokeLinejoin="round" /><path d="M-3 16 Q32 -16 67 16" fill="#a86a3a" stroke="#2a2340" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M14 12 V52 M50 12 V52" stroke="#e0b44a" strokeWidth="5" /><rect x="26" y="20" width="12" height="13" rx="2" fill="#ffd34d" stroke="#2a2340" strokeWidth="1.8" />
      <g fill="#ffd34d" stroke="#2a2340" strokeWidth="1.8">{[[10, 8], [24, 2], [40, 0], [54, 8], [32, 10]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" />)}</g>
      <path d="M30 -2 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2Z" fill="#fff" /></g>
    {/* ลูกเต๋า หมาก ชิป ปุ่มควิซ */}
    <HbDie x={290} y={200} a={-16} n={5} />
    <HbDie x={520} y={204} a={14} s={.85} fill="#fff" n={2} />
    <HbDie x={612} y={36} a={22} s={.7} fill="url(#hb-die2)" pip="#fff" n={3} />
    {[[366, 1, 9, { hair: 3, hc: 0, eyes: 1, mouth: 1 }, 'wave'], [412, 1.16, 3, { hair: 5, hc: 2, eyes: 2, mouth: 10 }, 'happy'], [458, .96, 6, { hair: 1, hc: 1, eyes: 1, mouth: 4 }, 'idle']].map(([x, s, c, l, m]) => <Char key={x} look={{ hat: 0, fit: 0, acc: 0, hold: 0, ...l }} color={c} full size={50 * s} x={x - 25 * s} y={236 - 68 * s} mood={m} />)}
    <HbChip x={214} y={222} c="#d6303a" n={4} /><HbChip x={244} y={230} c="#3a78c0" n={2} />
    <g transform="translate(150 206)"><ellipse cy="14" rx="26" ry="8" fill="#0005" /><rect x="-24" y="0" width="48" height="14" rx="4" fill="#3a3a48" /><ellipse cy="0" rx="24" ry="8" fill="#4a4a5a" />
      <ellipse cy="-6" rx="16" ry="6" fill="#e8424a" /><path d="M-16 -6 V-2 Q0 6 16 -2 V-6" fill="#b0202a" /><ellipse cx="-5" cy="-8" rx="6" ry="2" fill="#fff" opacity=".45" /></g>
    {/* นาฬิกาทราย */}
    <g transform="translate(560 58) rotate(-12)"><rect x="-16" y="-30" width="32" height="6" rx="2" fill="#c8915a" stroke="#2a2340" strokeWidth="2.2" /><rect x="-16" y="24" width="32" height="6" rx="2" fill="#c8915a" stroke="#2a2340" strokeWidth="2.2" />
      <path d="M-12 -24 H12 Q12 -6 2 0 Q12 6 12 24 H-12 Q-12 6 -2 0 Q-12 -6 -12 -24Z" fill="#cfe8ff" opacity=".55" stroke="#2a2340" strokeWidth="2.2" />
      <path d="M-8 -16 H8 Q6 -6 0 -1 Q-6 -6 -8 -16Z M0 2 L-10 22 H10Z" fill="#ffd27a" /></g>
  </svg>;
}

export function BrandMark() {
  return <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect x="9" y="3" width="20" height="20" rx="5" fill="#fff" opacity=".9" transform="rotate(14 19 13)" /><rect x="3" y="9" width="20" height="20" rx="5" fill="var(--accent)" /><g fill="var(--on-accent)"><circle cx="8.5" cy="14.5" r="2" /><circle cx="13" cy="19" r="2" /><circle cx="17.5" cy="23.5" r="2" /></g></svg>;
}

// ---------- 😾 กล่องแมวโมโห: ห้องเก็บพัสดุ กล่องซ้อนเต็มชั้น กล่องหนึ่งเปิดเจอแมวโมโห เพื่อนถือปลาทูง้อ ----------
export function SceneArt({ id }) { const C = COVERS[id] || COVERS.spyfall; return <C />; }
