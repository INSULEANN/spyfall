// ฉากเคลื่อนไหวประกอบเกม (SVG + CSS animation) — บอกด้วยภาพว่า "ตอนนี้เกิดอะไรขึ้น"
// แสดงเฉพาะสิ่งที่ผู้เล่นคนนั้นควรรู้ ไม่เผยข้อมูลลับ
import React from 'react';
import './stages.css';
import { Char } from './char.jsx';
import { Wolf, Extra } from './beasts.jsx';
import { StageBack } from './stageback.jsx';
import { Ink, At, Felt, Tomb as TombP, Chest, Podium, Star5, Magnify, CrownP } from './scenery.jsx';

// ---------- ชิ้นส่วนกลาง ----------
const OL = '#2a2340';
const Bk = ({ w = 1.9, children }) => <g className="bk"><Ink w={w}>{children}</Ink></g>;   // ของนิ่งที่วาดจากชุด scenery
// ใบหน้าผู้เล่น (สัตว์ประจำตัว) ในฉาก
// ตัวละครผู้เล่นในฉาก: ยืนเต็มตัว เท้าอยู่ที่ (x, y + r)
const MOOD = { 'st-speak': 'talk', 'st-think': 'think', 'st-jump': 'happy', 'st-shake': 'shock', 'st-dim': 'idle', 'st-bob': 'idle' };
const Face = ({ a, x, y, r = 14, cls = '', ring, mood, children }) => { const w = r * 2.5, h = w * 1.4; return <g transform={`translate(${x} ${y})`}><g className={'st-face ' + cls}>
  {ring && <ellipse cy={r - 1} rx={r * 1.25} ry={r * 0.38} fill={ring} opacity=".55" className="st-ring" />}
  <Char look={a?.look} color={a?.c ?? 13} full size={w} x={-w / 2} y={r - h + 2} mood={mood || MOOD[cls.split(' ')[0]]} on={children && { head: children }} /></g></g>; };
const Bubble = ({ x, y, text, cls = '', w = 34, dark }) => <g transform={`translate(${x} ${y})`}><g className={'st-bubble ' + cls}>
  <path d={`M${-w / 2} -12 h${w} q6 0 6 6 v8 q0 6 -6 6 h${-w / 2 + 8} l-6 7 l-1 -7 h${-w / 2 + 2} q-6 0 -6 -6 v-8 q0 -6 6 -6 z`} fill={dark ? '#241c3a' : '#fff'} />
  <text x="3" y="1" textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="800" fill={dark ? '#fff' : '#241c3a'} fontFamily="Kanit,sans-serif">{text}</text></g></g>;
const FOLK = ['farmer', 'lady', 'cook', 'kid'];
// ยืนเรียงบนพื้น (คนกลางถอยลึกนิดหน่อย) • gap = เว้นช่องกลางให้หีบโหวต/สายลับ
const arc = (n, gap = 0) => Array.from({ length: n }, (_, i) => {
  const s = n === 1 ? 0 : i / (n - 1) * 2 - 1, half = n < 5 ? 30 + n * 20 : 156, side = Math.sign(s) || 1;
  return { x: gap ? 200 + side * (gap + Math.abs(s) * (half - gap)) : 200 + s * half, y: 139 - (1 - Math.abs(s)) * 4 };
});

export function Stage({ kind, mode, cap, tone, children }) {
  return <div className={`stage st-${kind} m-${mode}`} aria-hidden="true">
    <svg viewBox="0 0 400 190" preserveAspectRatio="xMidYMid slice">{children}</svg>
    {cap && <span className={'st-cap ' + (tone || '')}>{cap}</span>}
  </div>;
}

// ---------- 🕵️ Spyfall / 🤫 SPY ----------
const SpyGuy = ({ mood, on }) => <Extra who="spy" y={34} size={40} mood={mood} on={on} />;
// โดนใส่กุญแจมือ: แขนพับมาข้างหน้า มือชิดกัน (ใช้แทนแขนเดิม จึงขยับไปกับตัว)
const Cuffed = <g stroke={OL} strokeLinejoin="round" strokeLinecap="round"><path d="M-14 -18 Q-18 -8 -5 -7 M14 -18 Q18 -8 5 -7" fill="none" strokeWidth="6.4" /><path d="M-14 -18 Q-18 -8 -5 -7 M14 -18 Q18 -8 5 -7" fill="none" stroke="#a5743f" strokeWidth="4.2" /><circle cx="-4.4" cy="-7" r="2.7" fill="#d8a878" strokeWidth="1" /><circle cx="4.4" cy="-7" r="2.7" fill="#d8a878" strokeWidth="1" /><g fill="none"><path d="M-7.6 -10 v6 M7.6 -10 v6" strokeWidth="3.6" /><path d="M-7.6 -10 v6 M7.6 -10 v6" stroke="#dfe4ee" strokeWidth="2" /><path d="M-6.5 -4.4 Q0 0 6.5 -4.4" stroke="#c9cdd8" strokeWidth="1.3" strokeDasharray="1.6 1.2" /></g></g>;
const Case = <g><path d="M-2.6 1 q2.6 -4 5.2 0" stroke={OL} strokeWidth="1.6" fill="none" /><rect x="-7" y="1" width="14" height="10" rx="2" fill="#7a4c26" stroke={OL} strokeWidth="1.3" /><path d="M-7 5 h14" stroke={OL} strokeWidth="1" /><rect x="-1.4" y="4" width="2.8" height="2.4" fill="#ffcf5a" /></g>;
const BowProp = <g transform="translate(1 0)" strokeLinecap="round" fill="none"><path d="M-4 -18 Q12 0 -4 18" stroke={OL} strokeWidth="5" /><path d="M-4 -18 Q12 0 -4 18" stroke="#a0673a" strokeWidth="2.6" /><path d="M-4 -18 V18" stroke="#fff" strokeWidth=".9" /></g>;
const TorchProp = <g><path d="M0 8 V-24" stroke={OL} strokeWidth="5" strokeLinecap="round" /><path d="M0 8 V-24" stroke="#a0673a" strokeWidth="2.4" strokeLinecap="round" /><path d="M0 -41 Q-9 -28 0 -24 Q9 -28 0 -41 Z" fill="#ffb03a" stroke={OL} strokeWidth="1.4" className="st-flick" /></g>;
const LampProp = <g className="st-swing"><path d="M0 0 v5" stroke={OL} strokeWidth="1.6" /><rect x="-4" y="5" width="8" height="10" rx="2" fill="#ffcf5a" stroke={OL} strokeWidth="1.3" /><circle cx="0" cy="10" r="11" fill="#ffcf5a" opacity=".22" /></g>;
const FlagProp = <g><path d="M0 7 V-24" stroke={OL} strokeWidth="3.4" strokeLinecap="round" /><path d="M0 7 V-24" stroke="#a0673a" strokeWidth="1.8" strokeLinecap="round" /><path className="st-wave" d="M1 -24 h16 l-5 5 l5 5 h-16 z" fill="#ff5f6d" stroke={OL} strokeWidth="1.2" strokeLinejoin="round" /></g>;
export function SpyStage({ game, mode, ids = [], av, speaker, done = [] }) {
  const spy = game === 'spy'; const show = ids.slice(0, 9); const pos = arc(show.length, mode === 'vote' || mode === 'caught' ? 46 : 0);
  const bg = spy ? 'dark' : 'dusk'; const id = 'sp-' + game + '-' + mode;
  const cap = { talk: speaker ? '🎙️ ผลัดกันใบ้ทีละคน' : '💬 ถาม–ตอบ จับพิรุธ', vote: '🗳️ โหวตว่าใครคือสายลับ', caught: '🚔 จับสายลับได้!', escape: '🏃 สายลับหนีรอด!' }[mode];
  return <Stage kind="spy" mode={mode} cap={cap} tone={mode === 'caught' ? 'good' : mode === 'escape' ? 'bad' : ''}>
    <StageBack id={id} kind={bg} />
    {mode === 'talk' && <>
      {show.map((pid, i) => <Face key={pid} a={av?.(pid)} x={pos[i].x} y={pos[i].y} r={speaker === pid ? 17 : 13} cls={speaker ? (speaker === pid ? 'st-speak' : 'st-dim') : 'st-bob'} ring={speaker === pid ? '#ffcf5a' : null} />)}
      {speaker ? (() => { const k = show.indexOf(speaker); return k >= 0 ? <Bubble x={pos[k].x} y={pos[k].y - 34} text="🎙️ ใบ้!" w={40} cls="st-pop" /> : null; })()
        : show.length > 1 && <><Bubble x={pos[0].x} y={pos[0].y - 30} text="ที่นี่…?" w={38} cls="st-talk a" /><Bubble x={pos[show.length - 1].x} y={pos[show.length - 1].y - 30} text="อืม…" w={30} cls="st-talk b" />{show.length > 3 && <Bubble x={pos[Math.floor(show.length / 2)].x} y={pos[Math.floor(show.length / 2)].y - 30} text="!?" w={22} cls="st-talk c" />}</>}
      <Bk><At x={200} y={164}><Felt rx={116} ry={19} c={spy ? '#4a6a94' : '#d08a4a'} rim={spy ? '#5a4a78' : '#9a5b36'} /></At></Bk>
      <g className="st-sweep"><g stroke={OL} strokeWidth="1.8" strokeLinejoin="round"><path d="M8 11l3 -3l11 11l-4 4z" fill="#8a5530" /><circle r="12" fill="#cfe8ff" fillOpacity=".4" stroke={OL} strokeWidth="6" /><circle r="12" fill="none" stroke="#ffcf4a" strokeWidth="2.8" /><path d="M-7 -3Q-5 -7 -1 -7" stroke="#fff" fill="none" strokeWidth="2" /></g></g>
    </>}
    {mode === 'vote' && <>
      <g transform="translate(200 124)" stroke={OL} strokeWidth="1.9" strokeLinejoin="round"><path d="M-30 2H30V34H-30Z" fill="#d79a5c" /><path d="M14 2H30V34H14Z" fill={OL} opacity=".16" stroke="none" /><path d="M-33 -6H33V4H-33Z" fill="#b8784a" /><rect x="-14" y="-3" width="28" height="4" rx="2" fill={OL} stroke="none" /><text y="24" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff" strokeWidth="3" paintOrder="stroke" fontFamily="Kanit,sans-serif">โหวต</text>
        {[0, 1, 2].map(i => <g key={i} className={'st-slip s' + i}><rect x="-8" y="-40" width="16" height="11" rx="1.5" fill="#fff" /><path d="M-4 -35 l3 3 l5 -5" stroke="#e0525a" strokeWidth="1.6" fill="none" /></g>)}</g>
      {show.map((pid, i) => <Face key={pid} a={av?.(pid)} x={pos[i].x} y={pos[i].y} r={13} cls={done.includes(pid) ? '' : 'st-think'}>{done.includes(pid) && <g transform="translate(10 -10)"><circle r="6" fill="#5fd38d" /><path d="M-3 0 l2 2 l4 -4" stroke="#fff" strokeWidth="1.8" fill="none" /></g>}</Face>)}
    </>}
    {mode === 'caught' && <>
      <path d="M200 0 L150 160 L250 160 Z" fill="#fff4c9" opacity=".26" className="st-pulse" />
      <g transform="translate(200 116)"><SpyGuy mood="shock" on={{ arms: Cuffed }} /></g>
      {show.map((pid, i) => <Face key={pid} a={av?.(pid)} x={pos[i].x} y={pos[i].y + 1} r={12} cls="st-jump" />)}
    </>}
    {mode === 'escape' && <>
      <g stroke={OL} strokeWidth="1.9" strokeLinejoin="round"><path d="M336 152V84H378V152Z" fill="#8a5a38" /><path d="M341 152V89H373V152Z" fill="#ffe9a8" /><path d="M341 89L330 95V157L341 152Z" fill="#c2583f" /><circle cx="333" cy="124" r="1.6" fill="#ffcf4a" strokeWidth="1" /></g>
      <g className="st-runaway"><SpyGuy mood="walk" on={{ hand: Case }} /><g stroke="#fff" strokeWidth="2" opacity=".6"><path d="M-30 0 h-12 M-28 10 h-16 M-30 20 h-10" /></g></g>
      {show.map((pid, i) => <Face key={pid} a={av?.(pid)} x={pos[i].x * 0.7 + 10} y={pos[i].y + 1} r={12} cls="st-shake" />)}
    </>}
  </Stage>;
}

// ---------- 🐺 แวร์วูฟ ----------
const Tomb = ({ x, y, cls = '' }) => <g transform={`translate(${x} ${y})`}><g className={cls}><Bk><At s={.82}><TombP /></At></Bk></g></g>;
export function WolfStage({ mode, dead = 0 }) {
  const sky = { night: 'night', day: 'day', hunter: 'dawn', wolfWin: 'blood', villageWin: 'day', foolWin: 'day' }[mode] || 'night';
  const cap = { night: '🌙 หมาป่าออกล่า… ทุกคนหลับ', day: dead ? `☀️ เมื่อคืนมีคนตาย ${dead} คน — โหวตหาหมาป่า` : '☀️ เมื่อคืนไม่มีใครตาย — โหวตหาหมาป่า', hunter: '🏹 นายพรานยิงก่อนตาย!', foolWin: '🤪 คนบ้าชนะ! ทุกคนโดนหลอก', wolfWin: '🐺 หมาป่าครองหมู่บ้าน', villageWin: '🎉 ชาวบ้านจับหมาป่าได้หมด' }[mode];
  return <Stage kind="wolf" mode={mode} cap={cap} tone={mode === 'wolfWin' || mode === 'foolWin' || (mode === 'day' && dead) ? 'bad' : mode === 'villageWin' ? 'good' : ''}>
    <StageBack id={'wf-' + mode} kind={sky} />
    {mode === 'night' && <><g className="st-prowl"><Wolf pose="prowl" tone="night" size={92} x={-46} y={-60} /></g>{[[150, 140], [250, 136], [196, 144]].map(([x, y], i) => <g key={i} className={'st-eyes e' + i}><circle cx={x} cy={y} r="1.8" fill="#ffd34d" /><circle cx={x + 7} cy={y} r="1.8" fill="#ffd34d" /></g>)}</>}
    {mode === 'day' && <>
      {Array.from({ length: Math.min(dead, 3) }, (_, i) => <Tomb key={i} x={156 + i * 32} y={150} cls="st-riseup" />)}
      {[130, 168, 232, 270].map((x, i) => <Extra key={i} who={FOLK[i]} x={dead ? (x < 200 ? x - 50 : x + 50) : x} y={151} size={31} mood={['think', 'shock', 'idle', 'think'][i]} flip={i > 1} />)}
      <Bubble x={dead ? 90 : 140} y={98} text="ใคร?!" w={34} cls="st-talk a" /><Bubble x={dead ? 312 : 262} y={98} text="ไม่ใช่ฉัน!" w={52} cls="st-talk b" />
      <g transform="translate(200 50)"><g className="st-gavel"><g stroke={OL} strokeWidth="1.9" strokeLinejoin="round"><rect x="-3.5" y="0" width="7" height="30" rx="3" fill="#b8784a" /><rect x="-15" y="-12" width="30" height="14" rx="3.5" fill="#8a5230" /><path d="M-10 -12v14M10 -12v14" stroke="#ffcf4a" strokeWidth="2.4" /></g></g></g>
    </>}
    {mode === 'hunter' && <><Extra who="hunter" x={120} y={151} size={38} mood="aim" on={{ hand: BowProp }} /><g className="st-arrow"><path d="M140 128 h28" stroke={OL} strokeWidth="4.6" strokeLinecap="round" /><path d="M140 128 h28" stroke="#c9a46a" strokeWidth="2.4" /><path d="M166 123 l11 5 l-11 5 z" fill="#c9cdd8" stroke={OL} strokeWidth="1.5" strokeLinejoin="round" /></g><g transform="translate(340 151) scale(-1 1)"><Wolf pose="hurt" size={100} y={-65} /></g></>}
    {mode === 'wolfWin' && <><path d="M160 152Q184 106 230 100Q280 102 304 152Z" fill="#54304a" stroke={OL} strokeWidth="1.9" /><path d="M176 144Q194 112 226 107Q204 118 192 144Z" fill="#fff" opacity=".12" /><Wolf pose="howl" tone="blood" size={112} x={180} y={27} /><Bubble x={300} y={60} text="อาวววว~" w={50} cls="st-pop" dark /></>}
    {mode === 'foolWin' && <>{[104, 146, 254, 296].map((x, i) => <Extra key={i} who={FOLK[i]} x={x} y={151} size={31} mood={i % 2 ? 'sad' : 'shock'} flip={i > 1} />)}
      <Extra who="jester" x={200} y={152} size={46} mood="happy" />
      <Bubble x={252} y={84} text="ฮ่า ๆ ๆ!" w={44} cls="st-pop" /></>}
    {mode === 'villageWin' && <>{[96, 140, 238, 282].map((x, i) => <Extra key={i} who={FOLK[i]} x={x} y={151} size={31} mood="happy" on={i % 2 ? { hand: TorchProp } : undefined} />)}<g className="st-fleeaway"><Wolf size={84} x={-42} y={-55} /></g></>}
  </Stage>;
}

// ---------- 🧭 ออกสำรวจ ----------
const EXP = ['exA', 'exB', 'exC', 'exD'];
const Explorer = ({ i = 0, x, mood, size = 30, hand }) => <Extra who={EXP[i]} x={x} y={151} size={size} mood={mood} on={hand && { hand }} />;
export function ExploreStage({ mode, stage = 0, hist = [] }) {
  const xs = [52, 124, 196, 268, 340]; const at = xs[Math.min(4, stage)];
  const cap = { pick: '🚩 หัวหน้าคณะเลือกคนไปด่านนี้', approve: '🗳️ ทุกคนโหวต เห็นด้วย / ค้าน', mission: '🔦 คณะออกสำรวจ… ส่งการ์ดลับ', hunt: '🔍 โจรตามหาผู้ถือตะเกียง', win: '💰 นักสำรวจได้สมบัติ!', lose: '💥 โจรชนะ วิหารพัง!' }[mode];
  return <Stage kind="explore" mode={mode} cap={cap} tone={mode === 'win' ? 'good' : mode === 'lose' ? 'bad' : ''}>
    <StageBack id={'ex-' + mode} kind={mode === 'hunt' || mode === 'lose' ? 'junglenight' : 'jungle'} />
    <path d={`M20 172 ${xs.map(x => `L${x} 168`).join(' ')} L390 164`} stroke={OL} strokeWidth="2.6" fill="none" strokeDasharray="1 7" strokeLinecap="round" opacity=".7" />
    {xs.map((x, i) => { const h = hist.find(v => v.stage === i); return <g key={i} transform={`translate(${x} 166)`}><g className={i === stage && !h && mode !== 'win' && mode !== 'lose' ? 'st-pulse' : ''}><circle r="8.5" fill={h ? (h.ok ? '#5fd38d' : '#ff5f6d') : i === stage ? '#ffcf5a' : '#fff3dc'} stroke={OL} strokeWidth="1.9" /><text y="1" textAnchor="middle" dominantBaseline="central" fontSize="8" fontWeight="900" fill="#1a1a1a" fontFamily="sans-serif">{h ? (h.ok ? '✓' : '✕') : i + 1}</text></g></g>; })}
    {mode === 'pick' && <><Explorer x={at} mood="talk" hand={FlagProp} />{[-26, 24].map((d, i) => <Explorer key={i} i={i + 1} x={at + d + (i ? 6 : -6)} mood="think" />)}</>}
    {mode === 'approve' && <>{[-30, 0, 30].map((d, i) => <Explorer key={i} i={i} x={at + d} />)}{[['👍', -30, 'a'], ['👎', 4, 'b'], ['👍', 32, 'c']].map(([e, d, k]) => <text key={k} x={at + d} y="110" textAnchor="middle" fontSize="16" className={'st-thumb ' + k}>{e}</text>)}</>}
    {mode === 'mission' && <g className="st-march">{[0, 27, 54].map((d, i) => <Explorer key={i} i={i} x={at - 44 + d} mood="walk" hand={i === 2 ? LampProp : undefined} />)}</g>}
    {mode === 'hunt' && <><g className="st-search"><path d="M0 0 L-40 150 L40 150 Z" fill="#fff4c9" opacity=".16" /></g>{[-40, -10, 20, 50].map((d, i) => <Explorer key={i} i={i} x={196 + d * 1.15} mood={i % 2 ? 'think' : 'shock'} />)}</>}
    {mode === 'win' && <><g transform="translate(352 140)"><circle r="40" fill="#ffd34d" opacity=".25" className="st-pulse" /></g><Bk><At x={344} y={160} s={.95}><Chest /></At></Bk><g transform="translate(344 122)"><g className="st-coins" fill="#ffd34d" stroke={OL} strokeWidth="1.3"><circle cx="-9" cy="0" r="3.6" /><circle cx="2" cy="-6" r="3.6" /><circle cx="11" cy="1" r="3" /></g></g>{[70, 120, 230, 282].map((x, i) => <Explorer key={i} i={i} x={x} mood="happy" />)}</>}
    {mode === 'lose' && <g transform="translate(352 64)">{[[-20, 0], [6, -10], [20, 6], [-6, 14]].map(([x, y], i) => <path key={i} d={`M${x} ${y}h9l4 4l-1 7h-11l-3 -5z`} fill="#a8a48c" stroke={OL} strokeWidth="1.7" strokeLinejoin="round" className={'st-fall f' + i} />)}</g>}
  </Stage>;
}

// ---------- 🙈 คำบนหัว ----------
export function HeadStage({ mode, a, word, mine, others = [], av }) {
  const cap = mode === 'end' ? '🎉 จบเกม! ใครทายเก่งสุด' : mine ? '🙈 ตาคุณ! ถามได้ 1 คำถาม (ใช่/ไม่ใช่)' : '❓ เพื่อนกำลังถามหาคำบนหัว';
  const side = others.slice(0, 4);
  return <Stage kind="head" mode={mode} cap={cap} tone={mode === 'end' ? 'good' : ''}>
    <StageBack id={'hd-' + mode} kind="party" />
    <g className="st-confetti">{Array.from({ length: 14 }, (_, i) => <rect key={i} x={(i * 29) % 400} y={(i * 17) % 60} width="5" height="3" fill={['#38d9c9', '#ffd23f', '#ff5fa2', '#fff'][i % 4]} className={'c' + (i % 4)} />)}</g>
    {mode !== 'end' && <>
      <g transform="translate(200 120)"><g className="st-bob"><Char look={a?.look} color={a?.c ?? 13} full size={56} x={-28} y={-44} mood="think" on={{ head: <g transform="translate(0 -60) rotate(-4)"><rect x="-44" y="-15" width="88" height="28" rx="3" fill="#ffe27a" stroke={OL} strokeWidth="1.9" /><rect x="-6" y="-19" width="12" height="7" rx="1.5" fill="#fff" stroke={OL} strokeWidth="1.2" /><text y="1" textAnchor="middle" dominantBaseline="central" fontSize={word && word.length > 8 ? 10 : 13} fontWeight="900" fill={OL} fontFamily="Kanit,sans-serif">{mine ? '???' : (word || '???').slice(0, 14)}</text></g> }} /></g></g>
      <g className="st-qmarks">{[['?', 150, 84, 'a'], ['?', 252, 80, 'b'], ['?', 238, 110, 'c']].map(([q, x, y, k]) => <text key={k} x={x} y={y} fontSize="18" fontWeight="900" fill="#fff" className={'st-q ' + k}>{q}</text>)}</g>
      {side.map((pid, i) => { const x = i < 2 ? 60 + i * 48 : 292 + (i - 2) * 48; return <g key={pid}><Face a={av?.(pid)} x={x} y={138} r={14} mood="talk" /><Bubble x={x} y={110} text={i % 2 ? 'ไม่ใช่ ✖' : 'ใช่ ✔'} w={44} cls={'st-talk ' + ['a', 'b', 'c', 'a'][i]} dark /></g>; })}
    </>}
    {mode === 'end' && <g transform="translate(200 110)"><circle r="40" fill="#ffd34d" opacity=".25" className="st-pulse" /><Bk><At y={44}><Podium t="1" w={64} h={34} /></At></Bk><g className="st-bob"><Bk><At y={-2} s={1.5}><Star5 r={16} /></At></Bk></g></g>}
  </Stage>;
}

// ---------- ห้องรอ: ตัวอย่างฉากของเกม (ดูก่อนเล่นว่าเกมเป็นยังไง) ----------
export function LobbyStage({ gid, ids = [], av, Cake }) {
  if (gid === 'spyfall' || gid === 'spy') return <SpyStage game={gid} mode="talk" ids={ids} av={av} speaker={gid === 'spy' ? ids[0] : null} />;
  if (gid === 'werewolf') return <WolfStage mode="night" />;
  if (gid === 'explore') return <ExploreStage mode="mission" stage={1} hist={[{ stage: 0, ok: true }]} />;
  if (gid === 'headword') return <HeadStage mode="ask" a={av?.(ids[0])} word="ส้มตำ" others={ids.slice(1)} av={av} />;
  if (gid === 'cake' && Cake) return <Cake mode="vanish" hour={3} />;
  return null;
}
