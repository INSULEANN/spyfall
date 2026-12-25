// สัตว์และตัวประกอบในฉาก: หมาป่า หนูขโมยเค้ก ชาวบ้าน — เส้น/สี/สัดส่วนชุดเดียวกับตัวไข่ใน char.jsx
// กฎปั้น: ขาเป็นริบบิ้นชิ้นเดียว (ลงเส้นขอบทั้งขาก่อนแล้วค่อยลงสี = ไม่เห็นข้อต่อ) หันข้างเต็ม ตาข้างเดียว เท้าอยู่ที่พื้น
import React, { useId } from 'react';
import { Char, HAIRS, HATS, FITS, EYES, MOUTHS } from './char.jsx';
import './beasts.css';

const OL = '#2a2340', SW = 2.8;
const line = { stroke: OL, strokeWidth: SW, strokeLinejoin: 'round', strokeLinecap: 'round' };
const WOLF = { grey: ['#7f889f', '#5f6780', '#d3d8e4'], night: ['#59628a', '#434a6e', '#a5afd0'], blood: ['#5b4560', '#43304a', '#a58aa0'] };

// ---------- 🐺 หมาป่า (หันขวา) กรอบ 160×108 พื้นอยู่ที่ y=104 ----------
// pose: run (ควบ) | prowl (ย่องหัวต่ำ) | stand | howl (นั่งหอน) | hurt (โดนยิง ผงะ)
const HIND = { h: [44, 66], up: 'M44 66 C50 74 49 80 40 86', lo: 'M40 86 C40 92 43 96 44 100', k: [40, 86], paw: [48, 101] };
const FORE = { h: [101, 66], up: 'M101 66 C98 74 98 80 100 85', lo: 'M100 85 C100 91 100 96 100 100', k: [100, 85], paw: [104, 101] };
function Leg({ d, cls, c, w = 11, far, x = 0 }) {
  const seg = (stroke, extra) => <g className={'bw-hip ' + cls} style={{ transformOrigin: `${d.h[0]}px ${d.h[1]}px` }}>
    <path d={d.up} stroke={stroke} strokeWidth={w + extra} fill="none" strokeLinecap="round" />
    <g className={'bw-kn ' + cls} style={{ transformOrigin: `${d.k[0]}px ${d.k[1]}px` }}><path d={d.lo} stroke={stroke} strokeWidth={w - 3 + extra} fill="none" strokeLinecap="round" />
      <ellipse cx={d.paw[0]} cy={d.paw[1]} rx={6.8 + extra / 2} ry={3.6 + extra / 2} fill={stroke} />
      {!extra && !far && <path d={`M${d.paw[0] + 1.6} ${d.paw[1] + .4} v2.4 M${d.paw[0] + 4.4} ${d.paw[1]} v2.2`} stroke={OL} strokeWidth="1.3" strokeLinecap="round" />}</g></g>;
  return <g transform={`translate(${x} 0)`}>{seg(OL, SW * 2)}{seg(c, 0)}</g>;
}
export function Wolf({ pose = 'run', tone = 'grey', size, x, y, className = '' }) {
  const [c, dk, lt] = WOLF[tone] || WOLF.grey; const id = 'bw' + useId().replace(/[^a-zA-Z0-9]/g, ''); const sit = pose === 'howl';
  const tail = <g className="bw-tail"><path d="M40 60 C28 66 12 62 5 46 C1 36 5 27 11 25 C13 36 22 42 40 48 Z" fill={c} {...line} /><path d="M5 46 C1 36 5 27 11 25 C12 32 15 36 19 39 L14 42 L16 47 L10 47 L10 53 C8 51 6 49 5 46 Z" fill={lt} /></g>;
  const head = <g className="wfx-head bw-head">
    <path d="M118 24 L128 4 L134 26 Z" fill={dk} {...line} />
    <path d="M100 50 L91 47 L98 41 L90 35 L99 31 C101 21 110 15 121 16 C130 16 136 21 139 29 L153 33 C158 34.5 159 39 156 42 L139 49 C133 56 122 60 111 57 Z" fill={c} {...line} />
    <g className="bw-jaw"><path d="M127 47 C135 47 145 46 151 43 C152 50 144 57 134 56 C130 55 127 52 127 47 Z" fill={lt} {...line} /><path d="M131 48 C137 48 143 47 147.5 45.5 C147 50 141 53 135 52 Z" fill="#d8455c" /></g>
    <path d="M131 36 C138 32.5 146 32 153 33 C158 34.5 159 39 156 42 L139 49 C131 48 127 41 131 36 Z" fill={lt} />
    <path d="M139 29 L153 33 C158 34.5 159 39 156 42 L139 49 C136 51 131 51 127 49" fill="none" {...line} />
    <path className="bw-fang" d="M150 44 l-1.6 5 l-2.6 -3.6 M143 47 l-1.4 4 l-2 -2.8" fill="#fff" stroke={OL} strokeWidth="1.3" strokeLinejoin="round" />
    <ellipse cx="155.5" cy="35.5" rx="4.2" ry="3.4" fill={OL} /><ellipse cx="154.5" cy="34.3" rx="1.4" ry=".8" fill="#fff" opacity=".7" />
    <g className="bw-eye"><path d="M119 33 C122 27.5 130 28 131.5 34 C128 37 122 37 119 33 Z" fill="#ffd84a" stroke={OL} strokeWidth="1.8" /><ellipse cx="127" cy="32.8" rx="1.9" ry="2.7" fill={OL} /></g>
    <path d="M116 27 L131 30" stroke={OL} strokeWidth="3.2" strokeLinecap="round" />
    <g className="bw-ear"><path d="M103 27 L105 3 L121 20 Z" fill={c} {...line} /><path d="M107 20 L108.5 10 L115.5 18 Z" fill="#f0a3b0" /></g>
    <path d="M108 45 q4 3 8 1 M106 51 q5 3 9 0" stroke={dk} strokeWidth="2" fill="none" strokeLinecap="round" />
  </g>;
  return <svg viewBox="0 0 160 108" width={size} height={size ? size * .675 : undefined} x={x} y={y} overflow="visible" className={`wfx-wolf-svg beast bw p-${pose} ${className}`} aria-hidden="true">
    <defs><clipPath id={id}><path d={sit ? SIT : BODY} /></clipPath></defs>
    <ellipse className="bw-shade" cx={sit ? 76 : 74} cy="104.5" rx={sit ? 46 : 52} ry="3.6" fill="#000" opacity=".2" />
    {sit ? <g>
      <g className="bw-tail"><path d="M42 98 C26 104 8 102 4 92 C2 85 8 80 14 84 C22 90 32 88 44 86 Z" fill={c} {...line} /><path d="M4 92 C2 85 8 80 14 84 C17 86 19 87 22 87.5 L18 91 L20 95 L14 95 L13 99 C8 98 5 95 4 92 Z" fill={lt} /></g>
      <path d="M98 66 C101 78 102 90 102 99" stroke={OL} strokeWidth="15" fill="none" strokeLinecap="round" /><path d="M98 66 C101 78 102 90 102 99" stroke={dk} strokeWidth="9.5" fill="none" strokeLinecap="round" /><ellipse cx="107" cy="101" rx="7" ry="3.6" fill={dk} {...line} />
      <g className="bw-body"><path d={SIT} fill={c} {...line} /><g clipPath={`url(#${id})`}><path d="M112 34 C116 60 104 74 96 104 L84 104 C90 78 92 60 98 40 Z" fill={lt} /><path d="M30 104 C28 84 36 76 48 76 C64 76 70 88 66 104 Z" fill={dk} opacity=".55" /></g><path d="M46 80 C60 76 70 86 66 99" fill="none" {...line} strokeWidth="2.2" /></g>
      <path d="M90 68 C93 80 93 90 93 99" stroke={OL} strokeWidth="16" fill="none" strokeLinecap="round" /><path d="M90 66 C93 80 93 90 93 99" stroke={c} strokeWidth="10.5" fill="none" strokeLinecap="round" /><ellipse cx="98" cy="101" rx="7.5" ry="3.8" fill={c} {...line} /><ellipse cx="66" cy="101" rx="11" ry="4" fill={c} {...line} />
      <g className="bw-neck">{head}<path d="M94 38 C92 50 92 58 96 66" stroke={c} strokeWidth="9" strokeLinecap="round" fill="none" /></g>
    </g> : <g className="wfx-gal bw-gal">
      {tail}
      <Leg d={HIND} cls="hf" c={dk} far x={10} /><Leg d={FORE} cls="ff" c={dk} far x={9} />
      <g className="bw-body"><path d={BODY} fill={c} {...line} /><g clipPath={`url(#${id})`}><path d="M28 78 C48 84 70 70 84 74 C98 78 110 78 122 52 L130 90 L30 96 Z" fill={lt} /><path d="M40 47 C58 43 76 45 92 38" stroke="#fff" strokeOpacity=".28" strokeWidth="4" fill="none" strokeLinecap="round" /></g>
        <path d="M112 66 l4 6 l-7 -1 l0 6 l-6 -4" fill="none" stroke={OL} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></g>
      <Leg d={HIND} cls="hn" c={c} w={13} /><Leg d={FORE} cls="fn" c={c} />
      <path d="M33 56 C35 49 47 48 54 55 C59 61 58 70 52 75 C44 78 34 72 33 56 Z" fill={c} /><path d="M54 57 C58 63 57 70 52 75" fill="none" stroke={OL} strokeWidth="2" strokeLinecap="round" />
      <path d="M94 56 C98 50 108 52 109 60 C109 68 104 73 98 73 C93 70 92 62 94 56 Z" fill={c} />
      {head}
    </g>}
  </svg>;
}
const BODY = 'M32 58 C32 46 46 42 60 44 C74 45 82 38 92 32 C104 26 120 34 122 48 C123 62 116 76 104 80 C95 82 88 74 78 74 C66 74 58 82 46 80 C36 78 32 68 32 58 Z';
const SIT = 'M34 100 C24 90 28 72 42 60 C56 49 74 46 88 34 C100 26 114 32 114 48 C114 66 104 76 100 92 C98 100 92 102 84 102 L46 102 C40 102 37 102 34 100 Z';

// ---------- 🐭 หนูขโมยเค้ก (หันซ้าย ยืนสองขา) พื้น y=0 สูงราว 62 ----------
// pose: run (วิ่งมือเปล่า) | carry (อุ้มของวิ่ง) | grab (หยุดหยิบ) | munch (กิน) • item = ของในมือ วาดที่ (0,0)
export function Mouse({ pose = 'grab', item }) {
  const id = 'bm' + useId().replace(/[^a-zA-Z0-9]/g, ''); const G = '#aab0c6', D = '#878da6', P = '#ff9db4', W = '#eef0f7'; const l = { ...line, strokeWidth: 2 };
  const leg = (k, c) => { const s = (st, e) => <g className={'bm-leg ' + k}><path d="M3 -18 C6 -12 5 -7 3 -3" stroke={st} strokeWidth={6.4 + e} fill="none" strokeLinecap="round" /><path d="M6 0 C6 -5 1 -5.5 -4 -4.5 C-9 -4 -10 0 -7 0 Z" fill={e ? OL : P} stroke={e ? OL : 'none'} strokeWidth={e} strokeLinejoin="round" /></g>; return <>{s(OL, 4)}{s(c, 0)}</>; };
  const arm = (k, c) => <g className={'bm-arm ' + k}><path d="M0 -25 C-5 -18 -10 -17 -16 -19" stroke={OL} strokeWidth="9" fill="none" strokeLinecap="round" /><path d="M0 -25 C-5 -18 -10 -17 -16 -19" stroke={c} strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="-17.5" cy="-19.5" r="3.2" fill={P} stroke={OL} strokeWidth="1.7" /></g>;
  return <g className={'beast bm m-' + pose}>
    <ellipse cx="0" cy=".5" rx="17" ry="2.6" fill="#000" opacity=".18" />
    <g className="bm-all">
      <g transform="translate(0 -6)"><g className="bm-tail"><path d="M10 -9 C22 -3 31 -12 28 -23 C26 -31 33 -35 37 -30" fill="none" stroke={OL} strokeWidth="6.2" strokeLinecap="round" /><path d="M10 -9 C22 -3 31 -12 28 -23 C26 -31 33 -35 37 -30" fill="none" stroke={P} strokeWidth="2.8" strokeLinecap="round" /></g>
      {arm('far', D)}</g>
      {leg('far', D)}{leg('near', G)}
      <g transform="translate(0 -6)">
      <defs><clipPath id={id}><path d={MB} /></clipPath><clipPath id={id + 'h'}><path d={MH} /></clipPath></defs>
      <g className="bm-body"><path d={MB} fill="#f6f3ea" /><g clipPath={`url(#${id})`}>{[-32, -24.5, -17, -9.5].map(y => <path key={y} d={`M-16 ${y} Q0 ${y + 5} 18 ${y - 1}`} stroke="#3b3354" strokeWidth="3.6" fill="none" />)}<path d="M8 -36 C16 -26 18 -12 8 0 L20 0 L20 -36 Z" fill={OL} opacity=".16" /></g><path d={MB} fill="none" {...l} /></g>
      {item && <g className="bm-item">{item}</g>}
      {arm('near', G)}
      <g className="bm-head">
        <g className="bm-ear f"><circle cx="-7" cy="-54" r="7.5" fill={D} {...l} /></g>
        <path d={MH} fill={G} {...l} />
        <g clipPath={`url(#${id}h)`}><path d="M-28 -33 C-20 -38 -12 -34 -6 -28 L-8 -20 L-28 -26 Z" fill={W} /><path d="M-23 -46 C-12 -49 4 -47 16 -45 L16 -37 C4 -38 -8 -35 -17 -37.5 Z" fill={OL} /><path d="M-6 -49.5 q6 -1 10 2" stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" fill="none" strokeLinecap="round" /></g>
        <g className="bm-knot"><path d="M11 -42 L22 -47 L20 -41 Z M11 -41 L21 -36 L16 -34 Z" fill={OL} stroke={OL} strokeWidth="1.5" strokeLinejoin="round" /></g>
        <g className="bm-eye"><ellipse cx="-10" cy="-41.2" rx="3.7" ry="4" fill="#fff" /><circle cx="-11.4" cy="-41" r="2" fill={OL} /><circle cx="-12" cy="-41.9" r=".7" fill="#fff" /></g>
        <ellipse className="bm-cheek" cx="-7" cy="-31" rx="4.4" ry="2.8" fill="#ff7f99" opacity=".55" />
        <path d="M-20 -30.5 l.4 3.8 h2.8 l0 -3.2 Z" fill="#fff" stroke={OL} strokeWidth="1.2" strokeLinejoin="round" /><path d="M-23 -31.5 C-19 -28.5 -15 -29 -12.5 -31.5" stroke={OL} strokeWidth="1.7" fill="none" strokeLinecap="round" />
        <g className="bm-wh" stroke={OL} strokeWidth="1" strokeLinecap="round"><path d="M-18 -33.5 l7 -2 M-18 -32.5 l8 1 M-18 -31.8 l6 3.4" /></g>
        <circle className="bm-nose" cx="-26" cy="-36" r="2.9" fill="#ff6f91" stroke={OL} strokeWidth="1.5" />
        <g className="bm-ear"><circle cx="6" cy="-51" r="9.5" fill={G} {...l} /><circle cx="5.2" cy="-50.4" r="5.8" fill={P} /></g>
      </g>
      {pose === 'munch' && <g className="cs-crumbs" fill="#ffe9c7"><circle cx="-24" cy="-26" r="1.8" /><circle cx="-28" cy="-22" r="1.5" /><circle cx="-20" cy="-22" r="1.3" fill="#ff8fb3" /></g>}
      </g>
    </g>
  </g>;
}
const MB = 'M-3 -34 C7 -36 14 -26 15 -15 C15.5 -6 9 -2.5 1 -2.5 C-8 -2.5 -12.5 -8 -11.5 -16 C-10.5 -25 -9 -32 -3 -34 Z';
const MH = 'M-26 -38 C-23 -45 -15 -52 -4 -52 C7 -52 13 -45 12 -37 C11 -29 3 -26 -6 -26.5 C-14 -27 -21 -29 -25 -33 C-27 -35 -27 -36.5 -26 -38 Z';

// ---------- 👥 ตัวประกอบ = ตัวไข่ชุดเดียวกับผู้เล่น แต่งตัวตามบท (x,y = จุดที่เท้าแตะพื้น) ----------
const N = (L, n) => Math.max(0, L.findIndex(v => v.n === n));
const CAST = {
  farmer: [12, 'รองทรงสั้น', 1, 'งอบชาวนา', 'เสื้อม่อฮ่อม'], lady: [1, 'มวยกลางหัว', 1, 'ไม่ใส่', 'ชุดไทยห่มสไบ'], cook: [3, 'หัวโล้น', 0, 'ไม่ใส่', 'ผ้ากันเปื้อน'], kid: [4, 'แกละ', 0, 'ไม่ใส่', 'เอี๊ยมยีนส์'],
  hunter: [6, 'รองทรงสั้น', 1, 'หมวกโรบินฮู้ด', 'ผ้าพันคอ'], jester: [10, 'หัวโล้น', 0, 'หมวกตัวตลก', 'เสื้อลายขวาง'], spy: [15, 'หัวโล้น', 0, 'หมวกเฟดอร่า', 'เสื้อโค้ตนักสืบ', 'แว่นดำ'],
  exA: [3, 'รองทรงสั้น', 1, 'หมวกคาวบอย', 'ผ้าพันคอ'], exB: [6, 'หัวโล้น', 0, 'หมวกคาวบอย', 'เอี๊ยมยีนส์'], exC: [8, 'หางม้า', 2, 'หมวกคาวบอย', 'เสื้อกันฝน'], exD: [12, 'หัวโล้น', 0, 'หมวกคาวบอย', 'เสื้อลายขวาง'], sleeper: [4, 'หัวโล้น', 0, 'หมวกนอน', 'ไม่ใส่'],
};
const LOOKS = {};
export const castLook = who => LOOKS[who] ||= (() => { const [c, hair, hc, hat, fit, eyes] = CAST[who]; return { c, look: { hair: N(HAIRS, hair), hc, eyes: eyes ? 11 : who === 'sleeper' ? 2 : 1, mouth: 0, hat: N(HATS, hat), fit: N(FITS, fit), acc: 0, hold: 0 } }; })();
export function Extra({ who, x = 0, y = 0, size = 28, mood = 'idle', flip, back, mad, on, children }) {
  const { c, look: l } = castLook(who); const look = mad ? { ...l, eyes: N(EYES, 'ขึงขัง'), mouth: N(MOUTHS, 'ตะโกน') } : l;
  return <g style={{ transformBox: 'view-box', transformOrigin: '0 0' }} transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}>{back}<Char look={look} color={c} full size={size} x={-size / 2} y={-size * 1.285} mood={mood} on={on} />{children}</g>;
}
