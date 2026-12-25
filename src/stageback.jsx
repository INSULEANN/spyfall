// ฉากหลังของภาพเคลื่อนไหวในเกม — ชุดเดียวกับหน้าปก (scenery.jsx)
// StageBack = 400×190 พื้นอยู่ y 150 (stages.jsx) • NightBack/DayBack/DuskBack = 560×320 พื้นอยู่ y 250 (wolffx.jsx)
// ห่อด้วย className="bk" เสมอ: stages.css บังคับ transform-box ให้ทุกชิ้นในฉาก ชั้น .bk ยกเลิกให้ (ไม่งั้น scale เพี้ยน)
import React from 'react';
import * as K from './scenery.jsx';
const { OL, N, Ink, At, Sh, Li, Ln, Haze, Glow, Beam, Tree, Pine, Palm, DeadTree, Bush, Grass, Rock, Hill, Moon, Sun, Cloud, Stars, Spk, House, Chedi, Boat, Bunting, Fence, Pendant, Cork, Curtain, Valance, Bulbs, Ruin, Frame, Lamp } = K;

const Grad = ({ id, c, w = 400, h = 190 }) => <><defs><linearGradient id={id} x2="0" y2="1">{c.map((x, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={x} />)}</linearGradient></defs><rect width={w} height={h} fill={`url(#${id})`} stroke="none" /></>;
const STARS = [[30, 20], [80, 42], [150, 16], [210, 34], [262, 14], [372, 62], [118, 60]];

// หมู่บ้านหมาป่า: k = night | day | dawn | blood
const VIL = {
  night: { sky: ['#1a2052', '#3a3f86', '#5f5796'], hill: '#474e92', far: '#2f346e', pine: '#4c5698', g: '#3b6a5a', g2: '#4c8068', house: ['#a67a68', '#8a7490'], roof: ['#74486a', '#5a4c84'], lit: '#ffd36b' },
  day: { sky: ['#5fb4e6', '#a8dcf2', '#ffeec4'], hill: '#a8d68c', far: '#5a9a6c', pine: '#7cbb84', g: '#74bd66', g2: '#a5d982', house: ['#e0a870', '#d99a72'], roof: ['#c2583f', '#a8604a'], lit: '#fff3c4' },
  dawn: { sky: ['#4a4590', '#c9688c', '#ffc07a'], hill: '#9a5f86', far: '#6f3f70', pine: '#7f5280', g: '#5f7f56', g2: '#86a468', house: ['#c98a68', '#b07a74'], roof: ['#8a4458', '#744470'], lit: '#ffe08a' },
  blood: { sky: ['#3a0f2a', '#7a1f38', '#c2504a'], hill: '#6a2444', far: '#45142f', pine: '#5a1f3e', g: '#4a3a4a', g2: '#6a4f5c', house: ['#7a4c54', '#6a4458'], roof: ['#4f2740', '#452a50'], lit: '#ff9a5c' },
};
function Village({ id, k }) {
  const P = VIL[k];
  return <><Grad id={id} c={P.sky} />
    {(k === 'night' || k === 'blood') && <Stars p={STARS} />}
    {k === 'night' && <At x={338} y={42}><Moon r={19} /></At>}{k === 'blood' && <At x={338} y={44}><Moon r={20} c="#ff8a72" halo="#ff5a4a" o={.9} /></At>}{k === 'day' && <><At x={340} y={40}><Sun r={17} /></At><At x={92} y={38} s={.62}><Cloud /></At><At x={232} y={26} s={.5}><Cloud /></At></>}{k === 'dawn' && <At x={200} y={118}><Sun r={26} c="#ffd36b" /></At>}
    <Ink w={1.2} c={P.far}><Hill d="M-4 146Q60 112 130 128T272 120T404 132V160H-4Z" c={P.hill} />{[[118, 130, .8], [140, 132, 1], [164, 130, .85], [232, 128, .9], [254, 128, .75], [392, 134, 1]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Pine c={P.pine} t={P.far} /></At>)}</Ink>
    <At x={46} y={152} s={.98}><House c={P.house[0]} r={P.roof[0]} lit={P.lit} /></At><At x={96} y={150} s={.72} f><House c={P.house[1]} r={P.roof[1]} lit={P.lit} /></At><At x={300} y={150} s={.78}><House c={P.house[1]} r={P.roof[0]} lit={P.lit} /></At><At x={354} y={152} s={.98} f><House c={P.house[0]} r={P.roof[1]} lit={P.lit} /></At>
    <path d="M-6 150Q100 144 200 148T406 147V196H-6Z" fill={P.g} /><path d="M120 196Q170 168 168 148H232Q230 168 280 196Z" fill={k === 'day' ? '#dcb878' : P.g2} strokeWidth="0" opacity=".6" /><At x={2} y={160} s={.8}><Fence n={2} c={P.house[1]} /></At>
    {[[70, 176], [330, 178], [110, 168], [382, 170]].map(([x, y], i) => <At key={i} x={x} y={y} s={.75}><Grass c={P.g2} /></At>)}</>;
}
// ป่าวิหาร: k = jungle | night
function Jungle({ id, k }) {
  const n = k === 'night';
  return <><Grad id={id} c={n ? ['#14284a', '#2a4a68', '#4a7078'] : ['#3f8f7a', '#7fc394', '#e0e09a']} />
    {n ? <><Stars p={STARS} /><At x={270} y={34}><Moon r={15} /></At></> : <At x={270} y={40}><Sun r={17} /></At>}
    <Ink w={1.2} c={n ? '#2a4a5c' : '#4a8f70'}><Hill d="M-4 140L40 92L80 118L136 74L196 126L250 98L300 130L404 104V160H-4Z" c={n ? '#3f6478' : '#8ac79a'} />{[[24, 150, .95], [86, 148, .78], [150, 150, .9], [214, 148, .74], [268, 150, .88]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Tree c={n ? '#3f6f70' : '#6fb482'} t={n ? '#3f5560' : '#7a9a70'} /></At>)}</Ink>
    <At x={350} y={152} s={.76}><Ruin c={n ? '#8a8f94' : '#cdbd8c'} /></At><At x={8} y={158} s={1.02}><Palm c={n ? '#3a7058' : '#3f9a5c'} /></At>
    <path d="M-6 150Q100 144 200 149T406 147V196H-6Z" fill={n ? '#35604a' : '#5fa25a'} /><path d="M-6 174Q100 158 200 164T330 152H372Q300 182 200 180T-6 192Z" fill={n ? '#8a7f6a' : '#dcb878'} strokeWidth="1.6" />
    {[[60, 184], [240, 188], [390, 172]].map(([x, y], i) => <At key={i} x={x} y={y} s={.75}><Grass c={n ? '#4f8a68' : '#7cc26a'} /></At>)}<At x={296} y={156} s={.5}><Rock c="#a8a48c" /></At></>;
}
const BACK = {
  dusk: id => <><Grad id={id} c={['#5a3a80', '#d8607a', '#ffc27a']} /><At x={288} y={84}><Sun r={24} c="#ffd98a" /></At>
    <Ink w={1.2} c="#a84a5c"><At x={196} y={150} s={.7}><Chedi c="#ea8f78" g="#e87f58" /></At><At x={246} y={150} s={.72}><Palm c="#c9606a" t="#a84a5c" /></At><At x={148} y={150} s={.72}><House c="#ea9a80" r="#c9606a" /></At></Ink>
    <At x={336} y={152} s={.95}><Chedi /></At><At x={392} y={156} s={.95} f><Palm c="#4f9a5c" /></At><At x={54} y={152} s={1.05}><House c="#d99a6a" r="#a84a40" /></At><At x={8} y={156} s={.95}><Palm c="#4f9a5c" /></At>
    <path d="M-6 150H406V196H-6Z" fill="#b8745a" /><Ln d="M20 166h30M330 168h36M60 184h24M300 184h30" w={1.4} o={.4} /><Bunting x1={-6} x2={406} y={26} n={10} sag={10} lantern /></>,
  dark: id => <><Grad id={id} c={['#24505a', '#35707a', '#3f7a7c']} /><Ln d={N(10, i => `M${i * 42 + 12} 0V150`).join('')} c="#2a5a62" w={1.4} />
    <At x={84} y={62} s={.72}><Cork w={176} h={96} /></At><At x={316} y={62} s={.72}><Cork w={176} h={96} k={1} /></At><At x={200} y={0}><Pendant l={16} c="#ffb84d" beam={118} /></At>
    <path d="M-6 142H406V150H-6Z" fill="#a86f42" /><path d="M-6 150H406V196H-6Z" fill="#7a5040" /><Ln d="M-6 172H406M60 150v22M180 150v22M320 150v22" c="#5a382e" /></>,
  party: id => <><Grad id={id} c={['#5a35a0', '#9a4fc0', '#e07ab8']} /><Beam x={90} y={-6} w1={10} w2={56} h={166} /><Beam x={310} y={-6} w1={10} w2={56} h={166} /><Curtain w={44} h={152} c="#e0485e" /><g transform="translate(400 0) scale(-1 1)"><Curtain w={44} h={152} c="#e0485e" /></g><Valance h={14} n={10} c="#e0485e" />
    <path d="M-6 150Q200 138 406 150V196H-6Z" fill="#8a52b8" /><path d="M-6 178Q200 168 406 178V196H-6Z" fill="#6a3f98" /><Bulbs x1={20} x2={380} y={184} n={19} /></>,
};
export const StageBack = ({ id, kind }) => <g className="bk"><Ink w={1.9}>{BACK[kind] ? BACK[kind](id) : kind === 'jungle' || kind === 'junglenight' ? <Jungle id={id} k={kind === 'jungle' ? 'day' : 'night'} /> : <Village id={id} k={kind} />}</Ink></g>;

// ---------- ฉากเต็มจอของแวร์วูฟ ----------
const Big = ({ children }) => <svg className="wfx-back" viewBox="0 0 560 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Ink w={2.6}>{children}</Ink></svg>;
const tufts = (L, c) => L.map(([x, y], i) => <At key={i} x={x} y={y}><Grass c={c} /></At>);
export const NightBack = () => <Big><Grad id="wfxNight" w={560} h={320} c={['#1a2052', '#3a3f86', '#6a5f9e']} />
  <Stars p={[[40, 30], [110, 70], [170, 24], [250, 56], [320, 20], [380, 90], [530, 130], [210, 110], [530, 30]]} r={1.6} /><At x={446} y={70}><Moon r={36} /></At><g className="wfx-cloud"><At x={384} y={96} s={.8}><Cloud c="#7f7cc0" /></At></g>
  <Ink w={1.6} c="#2f346e"><Hill d="M-6 210Q100 150 220 184T420 166T566 180V270H-6Z" c="#474e92" />{[[150, 200, 1.3], [186, 204, 1], [232, 198, 1.2], [270, 200, .95]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Pine c="#4c5698" t="#3a3a6e" /></At>)}</Ink>
  <At x={330} y={252} s={1.25}><House c="#a67a68" r="#74486a" /></At><At x={414} y={250} s={1.05} f><House c="#8a7490" r="#5a4c84" /></At><At x={506} y={252} s={1.35}><House c="#a67a68" r="#5a4c84" /></At>
  <At x={24} y={256} s={1.8}><Pine c="#3a6668" t="#5a4450" /></At><At x={118} y={254} s={1.5}><Pine c="#3a6668" t="#5a4450" /></At><At x={76} y={256} s={1.35}><Bush c="#2f5a50" /></At>
  <g className="wfx-eyes" stroke="none"><path d="M58 236Q66 230 72 238Q64 241 58 236ZM94 236Q86 230 80 238Q88 241 94 236Z" fill="#ffd23f" /></g>
  <path d="M-6 250Q280 244 566 250V330H-6Z" fill="#3b6a5a" /><path d="M-6 296Q280 284 566 296V330H-6Z" fill="#335e50" strokeWidth="0" />{tufts([[150, 268], [262, 286], [424, 270], [506, 292], [40, 292]], '#4c8068')}<At x={208} y={262} s={.8}><Rock c="#7f86a8" /></At></Big>;
export const DayBack = ({ children }) => <Big><Grad id="wfxDay" w={560} h={320} c={['#5fb4e6', '#a8dcf2', '#ffeec4']} />
  <At x={80} y={58}><Sun r={28} /></At><g className="wfx-cloud"><At x={300} y={48}><Cloud /></At></g><g className="wfx-cloud s"><At x={476} y={82} s={.8}><Cloud /></At></g>
  <Ink w={1.6} c="#5a9a6c"><Hill d="M-6 200Q120 160 240 184T440 170T566 178V270H-6Z" c="#a8d68c" />{[[180, 206, 1], [246, 204, 1.15], [322, 200, 1.05], [382, 202, .9]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Tree c="#7cbb84" t="#8aa07a" /></At>)}</Ink>
  <At x={50} y={252} s={1.4}><House c="#e0a870" r="#c2583f" lit="#fff3c4" /></At><At x={510} y={252} s={1.45} f><House c="#d99a72" r="#a8604a" lit="#fff3c4" /></At>
  <path d="M-6 250Q280 245 566 250V330H-6Z" fill="#dcb878" /><path d="M-6 290Q280 280 566 290V330H-6Z" fill="#cfa766" strokeWidth="0" />
  <g fill="#c49a5c" strokeWidth="1.6">{[[60, 278], [150, 298], [330, 292], [450, 276], [520, 302]].map(([x, y], i) => <path key={i} d={`M${x - 13} ${y}l5 -5h15l6 5l-6 4h-15z`} />)}</g><Ink w={1.9}><g strokeWidth="0">{children}</g></Ink></Big>;
// คืนสงบ: เนินโล่งไม่มีบ้าน (ฉากวางบ้านของผู้เล่นเอง)
export const CalmBack = ({ day: d }) => <Big><Grad id={d ? 'wfxCalmD' : 'wfxCalmN'} w={560} h={320} c={d ? ['#6fbfe8', '#b5e0f0', '#ffe9bd'] : ['#1a2052', '#3a3f86', '#6a5f9e']} />
  {d ? <At x={478} y={56}><Sun r={26} /></At> : <><Stars p={[[40, 30], [110, 62], [170, 24], [250, 48], [320, 20], [392, 70], [534, 96], [210, 84]]} r={1.6} /><At x={478} y={56}><Moon r={30} /></At></>}
  <g className="wfx-cloud"><At x={130} y={60} s={.8}><Cloud c={d ? '#fff' : '#7f7cc0'} /></At></g>
  <Ink w={1.6} c={d ? '#5a9a6c' : '#2f346e'}><Hill d="M-6 178Q100 128 220 156T420 140T566 152V240H-6Z" c={d ? '#a8d68c' : '#474e92'} />{[[28, 172, 1.1], [62, 166, .85], [286, 160, .8], [534, 160, 1.1]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Pine c={d ? '#7cbb84' : '#4c5698'} t={d ? '#8aa07a' : '#3a3a6e'} /></At>)}</Ink>
  <path d="M-6 192Q280 178 566 192V330H-6Z" fill={d ? '#9bd07c' : '#41756a'} /><path d="M-6 252Q280 242 566 252V330H-6Z" fill={d ? '#7dbf66' : '#3b6a5a'} strokeWidth="0" /></Big>;
export const DuskBack = () => <Big><Grad id="wfxDusk" w={560} h={320} c={['#4a3f90', '#d8607a', '#ffc27a']} /><Stars p={[[60, 40], [160, 70], [470, 36], [520, 90]]} r={1.5} />
  <At x={296} y={176}><Sun r={46} c="#ffd98a" /></At><Ink w={1.6} c="#7a3a68"><Hill d="M-6 214Q90 180 200 200T380 192T566 200V270H-6Z" c="#a85f80" />{[[176, 220, 1.1], [214, 222, .9], [388, 218, 1.1], [428, 220, 1.3]].map(([x, y, s], i) => <At key={i} x={x} y={y} s={s}><Pine c="#96507a" t="#7a3a68" /></At>)}</Ink>
  <At x={34} y={256} s={2.1}><Pine c="#4a7a5c" /></At><At x={498} y={256} s={2}><Pine c="#4a7a5c" /></At><At x={548} y={256} s={1.5}><Pine c="#4a7a5c" /></At><At x={96} y={254} s={1.1}><Bush c="#4f8558" /></At>
  <path d="M-6 250Q280 244 566 250V330H-6Z" fill="#74934f" /><path d="M-6 294Q280 282 566 294V330H-6Z" fill="#678547" strokeWidth="0" />{tufts([[150, 270], [260, 290], [420, 272], [520, 294]], '#93b060')}<At x={446} y={262} s={.9}><Rock c="#a88f98" /></At></Big>;

// ---------- แถบแผนที่เดินทางของเกมออกสำรวจ 800×200 (พื้น y 152 ทางเดิน y 184) ----------
export const TrailBack = React.memo(({ night: n, mode }) => <g className="bk"><Ink w={2.2}><Grad id="xt-sky" w={800} h={200} c={n ? ['#14284a', '#2a4a68', '#4a7078'] : ['#3f8f7a', '#7fc394', '#e0e09a']} />
  {n ? <><Stars p={[[60, 30], [180, 18], [330, 40], [470, 22], [620, 36], [560, 14]]} /><At x={690} y={34}><Moon r={15} /></At></> : <><At x={666} y={42}><Sun r={17} /></At><At x={210} y={34} s={.7}><Cloud c="#e4f2c8" /></At><At x={470} y={26} s={.55}><Cloud c="#e4f2c8" /></At></>}
  <Ink w={1.3} c={n ? '#2a4a5c' : '#4a8f70'}><Hill d="M-4 140L70 84L130 120L220 66L320 128L420 82L510 122L610 78L700 124L804 90V170H-4Z" c={n ? '#3f6478' : '#8ac79a'} />{N(11, i => <At key={i} x={30 + i * 68} y={153} s={.72 + ((i * 5) % 4) * .1}><Tree c={n ? '#3f6f70' : '#6fb482'} t={n ? '#3f5560' : '#7a9a70'} /></At>)}</Ink>
  <At x={744} y={156} s={.92}><Ruin c={n ? '#8a8f94' : '#cdbd8c'} /></At>
  <path d="M-6 153Q200 147 400 152T806 150V206H-6Z" fill={n ? '#35604a' : '#5fa25a'} /><path d="M-6 172Q200 164 400 170T740 158H768Q720 186 640 198H-6Z" fill={n ? '#8a7f6a' : '#dcb878'} strokeWidth="1.8" />
  <At x={14} y={164} s={1.15}><Palm c={n ? '#3a7058' : '#3f9a5c'} /></At>{[[250, 166], [420, 164], [600, 162]].map(([x, y], i) => <At key={i} x={x} y={y} s={.75}><Grass c={n ? '#4f8a68' : '#7cc26a'} /></At>)}<At x={510} y={164} s={.6}><Rock c="#a8a48c" /></At>
  {mode === 'win' && <><Glow x={744} y={60} r={60} o={.9} /><Spk x={700} y={70} s={1.4} /><Spk x={786} y={54} s={1.2} /></>}{mode === 'lose' && <path d="M744 6l9 22l22 -10l-9 23l23 8l-22 10l10 22l-23 -9l-9 23l-10 -23l-22 9l9 -22l-22 -9l22 -9l-9 -22l22 9z" fill="#ff8a3a" />}</Ink></g>);
