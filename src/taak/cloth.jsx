// ลายผ้า 12 ลาย (viewBox 100×140) — ต่างกันทั้งรูปและสี ให้จำได้ว่าผืนไหนของใคร • ผ้าตอนจั่วใช้ลายครามเรียบเหมือนกันหมด
import React from 'react';

const K = { stroke: '#1d1712', strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' };
const Big = ({ children, y = 70, s = 1 }) => <g transform={`translate(50 ${y}) scale(${s})`}>{children}</g>;
// ลายเล็กรอบ ๆ (มุมและขอบ) ใช้รูปเดียวกับลายใหญ่
const Around = ({ children }) => <g opacity=".6">{[[16, 22], [84, 22], [16, 118], [84, 118]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(.3)`}>{children}</g>)}</g>;
const Dup = ({ children, s }) => <><Around>{children}</Around><Big s={s}>{children}</Big></>;

const Elephant = <g {...K}><path d="M-24 22V2Q-24 -20 0 -20H8Q14 -30 25 -24Q34 -18 32 -2V12Q32 20 39 19" fill="#b9c4d6" /><path d="M-24 22H-12V10H4V22H16V4" fill="#b9c4d6" /><path d="M8 -18Q-4 -10 6 2Q16 2 16 -10Z" fill="#8d9ab2" /><circle cx="24" cy="-12" r="1.6" fill="#1d1712" /><path d="M-24 0Q-32 4 -30 12" fill="none" /></g>;
const Lotus = <g {...K}><path d="M0 -30Q14 -12 0 18Q-14 -12 0 -30Z" fill="#ffd3e4" /><path d="M-6 16Q-28 6 -24 -18Q-8 -10 -2 16Z M6 16Q28 6 24 -18Q8 -10 2 16Z" fill="#ff9cc2" /><path d="M-4 18Q-32 20 -36 0Q-18 0 -4 18Z M4 18Q32 20 36 0Q18 0 4 18Z" fill="#f56fa3" /></g>;
const Fish = <g {...K}><path d="M-28 0Q-8 -26 18 0Q-8 26 -28 0Z" fill="#fff" /><path d="M14 0L34 -15Q28 0 34 15Z" fill="#ffb03a" /><path d="M-6 -12Q2 0 -6 12M4 -9Q10 0 4 9" fill="none" /><circle cx="-17" cy="-3" r="2.4" fill="#1d1712" /></g>;
const Bolt = <g {...K}><path d="M6 -36L-22 6H-3L-9 36L22 -8H3L14 -36Z" fill="#ffe14d" /></g>;
const Star = <g {...K}><path d="M0 -34L10 -11L34 -10L15 6L22 30L0 16L-22 30L-15 6L-34 -10L-10 -11Z" fill="#fff" /></g>;
const Chili = <g {...K}><path d="M-10 -18Q14 -26 18 -4Q20 20 -14 34Q2 14 -6 -2Q-12 -10 -10 -18Z" fill="#e23b2e" /><path d="M-10 -18Q-2 -28 12 -20Q4 -14 -10 -18Z" fill="#3f9b46" /><path d="M0 -22Q0 -32 10 -36" fill="none" /></g>;
const Cat = <g {...K}><path d="M-26 -28L-10 -16H10L26 -28V4Q26 28 0 28Q-26 28 -26 4Z" fill="#26211f" /><ellipse cx="-11" cy="0" rx="6" ry="7" fill="#ffe14d" /><ellipse cx="11" cy="0" rx="6" ry="7" fill="#ffe14d" /><path d="M-11 -5V5M11 -5V5" /><path d="M-4 12H4L0 16Z" fill="#ff9cc2" stroke="none" /><path d="M-18 14L-34 11M-18 18L-32 21M18 14L34 11M18 18L32 21" stroke="#fff" strokeWidth="2" /></g>;
const Leaf = <g {...K}><path d="M0 -36Q30 -14 18 16Q12 28 0 32Q-12 28 -18 16Q-30 -14 0 -36Z" fill="#2f8f45" /><path d="M0 -28V38M0 -12L12 -18M0 -12L-12 -18M0 2L15 -4M0 2L-15 -4M0 16L12 10M0 16L-12 10" fill="none" stroke="#d5f5a8" strokeWidth="2.6" /></g>;
const Heart = <g {...K}><path d="M0 30C-44 2 -30 -28 -12 -28Q-3 -28 0 -16Q3 -28 12 -28C30 -28 44 2 0 30Z" fill="#e0315b" /></g>;
const Kite = <g {...K}><path d="M0 -36L24 -6L0 26L-24 -6Z" fill="#fff" /><path d="M0 -36L24 -6H0Z M0 26L-24 -6H0Z" fill="#ff7a3a" /><path d="M0 26Q14 32 4 40" fill="none" /></g>;

export const PATTERNS = [
  { n: 'ขาวม้า', c1: '#d8342f', c2: '#fff4e6', art: <g><g fill="#d8342f" opacity=".75">{[0, 1, 2].map(i => <rect key={i} x={8 + i * 34} width="16" height="140" />)}</g><g fill="#d8342f" opacity=".75">{[0, 1, 2, 3].map(i => <rect key={i} y={10 + i * 35} width="100" height="16" />)}</g><g stroke="#2b1a18" strokeWidth="2" opacity=".7">{[0, 1, 2].map(i => <path key={i} d={`M${33 + i * 34} 0V140`} />)}{[0, 1, 2, 3].map(i => <path key={i} d={`M0 ${35 + i * 35}H100`} />)}</g></g> },
  { n: 'ช้าง', c1: '#0e8c8c', c2: '#12a5a0', art: <Dup s={1.15}>{Elephant}</Dup> },
  { n: 'ดอกบัว', c1: '#1f5c3a', c2: '#2f7d4c', art: <Dup s={1.2}>{Lotus}</Dup> },
  { n: 'ปลา', c1: '#1b57c4', c2: '#2f76ea', art: <Dup s={1.25}>{Fish}</Dup> },
  { n: 'สายฟ้า', c1: '#17161c', c2: '#2b2933', art: <Dup s={1.3}>{Bolt}</Dup> },
  { n: 'ดาว', c1: '#6a2fb8', c2: '#8a49dc', art: <Dup s={1.2}>{Star}</Dup> },
  { n: 'พริก', c1: '#e9c98a', c2: '#fff0cd', art: <Dup s={1.3}>{Chili}</Dup> },
  { n: 'แมว', c1: '#ef7a1a', c2: '#ff9a3d', art: <Dup s={1.2}>{Cat}</Dup> },
  { n: 'ใบตอง', c1: '#a9cf3a', c2: '#cdea6a', art: <Dup s={1.3}>{Leaf}</Dup> },
  { n: 'หัวใจ', c1: '#ff9cc2', c2: '#ffd3e4', art: <Dup s={1.15}>{Heart}</Dup> },
  { n: 'คลื่น', c1: '#58c7ea', c2: '#e6f9ff', art: <g fill="none" strokeWidth="9" strokeLinecap="round">{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M-10 ${18 + i * 27}q15 -20 30 0t30 0t30 0t30 0`} stroke={i % 2 ? '#1583b5' : '#58c7ea'} />)}</g> },
  { n: 'ว่าว', c1: '#8a5a34', c2: '#b07a4a', art: <Dup s={1.25}>{Kite}</Dup> },
];
export function ClothArt({ pat }) {
  const P = pat == null ? null : PATTERNS[pat];
  return <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="100" height="140" fill={P ? P.c2 : '#2c4a86'} />
    {P ? <>{P.art}<path d="M0 0H100V140H0Z M7 7V133H93V7Z" fill={P.c1} fillRule="evenodd" /></>
      : <g fill="none" stroke="#6f93d6" strokeWidth="2"><rect x="8" y="8" width="84" height="124" rx="4" /><path d="M50 40L76 70L50 100L24 70Z" /><path d="M50 54L64 70L50 86L36 70Z" /><path d="M20 22L30 32M80 22L70 32M20 118L30 108M80 118L70 108" /></g>}
   <path d="M22 0V140M76 0V140" stroke="#000" strokeOpacity=".08" strokeWidth="7" /><path d="M34 0V140" stroke="#fff" strokeOpacity=".12" strokeWidth="5" />
  </svg>;
}
// ฉากหลังราวตากผ้า: ฟ้าเช้า เมฆ ทุ่งนา บ้านใต้ถุนสูง ต้นตาล
export const LineBackdrop = () => <svg className="tk-bg" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="tk-sky" x2="0" y2="1"><stop offset="0" stopColor="#5fb4e6" /><stop offset=".62" stopColor="#bfe6f2" /><stop offset="1" stopColor="#ffe9bd" /></linearGradient></defs>
  <rect width="1200" height="360" fill="url(#tk-sky)" /><circle cx="1050" cy="70" r="70" fill="#fff3c4" opacity=".5" /><circle cx="1050" cy="70" r="38" fill="#ffdf7a" />
  <g fill="#fff" opacity=".8">{[[140, 60, 1], [470, 40, .8], [790, 90, 1.1]].map(([x, y, s], i) => <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M-60 14Q-60 -8 -34 -8Q-24 -30 2 -22Q22 -32 34 -12Q62 -12 60 14Z" />)}</g>
  <path d="M0 290Q200 240 420 280T840 270T1200 285V360H0Z" fill="#8fc46a" /><path d="M0 325Q300 295 620 322T1200 318V360H0Z" fill="#6aa84f" />
  <g transform="translate(120 268)"><path d="M-58 0L0 -46L58 0Z" fill="#a34c2b" /><rect x="-44" y="0" width="88" height="34" fill="#c98a52" /><rect x="-10" y="8" width="20" height="26" fill="#6b3f22" /><path d="M-38 34V62M38 34V62M0 34V62" stroke="#6b3f22" strokeWidth="6" /></g>
  {[[270, 300, 1], [1120, 305, 1.2]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0Q5 -50 0 -100" stroke="#7a5a36" strokeWidth="8" fill="none" /><g fill="#3f8a45">{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M0 0Q22 -13 42 0Q22 6 0 0Z" transform={`translate(0 -102) rotate(${a})`} />)}</g></g>)}
</svg>;
