// อนิเมชันเหตุการณ์ในแวร์วูฟ ใช้ตัวละครของผู้เล่นจริง — เด้งกลางจอพร้อมกันทุกเครื่อง แตะเพื่อข้าม
//   bite  : หมาป่าวิ่งมากัดคอ → ล้มลง (4.7 วิ)
//   save  : หมาป่าพุ่งมา แต่แพทย์วิ่งมาฉีดยาช่วยไว้ (4.8 วิ) — ไม่บอกว่าใครถูกกัด (กันข้อมูลรั่ว) ใช้ตัวปริศนาแทน
//   vote  : ค้อนตุลาการทุบ → ถูกประหาร (3.9 วิ)
//   shot  : นายพรานยิงธนู → ล้มลง (3.5 วิ)
//   heart : หัวใจแตก ตรอมใจตายตามคู่รัก (3 วิ)
//   peek  : บาริสต้าโผล่หลังพุ่มไม้แอบฟังหมาป่าซุบซิบ → หมาป่าหันมาเจอ จับได้! (5.4 วิ) — เห็นเฉพาะคนที่รู้ตัวบาริสต้า
//   calm  : เช้านี้ไม่มีใครตาย / ไม่มีใครถูกประหาร = ทุกคนหลับอยู่ในบ้านตัวเอง ไม่มีอะไรเกิดขึ้น (3.8 วิ)
import React, { useEffect, useRef, useState } from 'react';
import { Char } from './char.jsx';
import { Wolf, Extra } from './beasts.jsx';
import { NightBack, DayBack, DuskBack, CalmBack } from './stageback.jsx';
import { Ink, At, Sh, Ln, Bush as BushP } from './scenery.jsx';
import './wolffx.css';

export const FX_MS = { bite: 4700, save: 4800, vote: 3900, shot: 3500, heart: 3000, calm: 3800, peek: 5400 };
const OL = '#2a2340';


const Syringe = <g transform="rotate(4)"><path d="M-16 0 H-30" stroke={OL} strokeWidth="2" /><rect x="-18" y="-6" width="30" height="12" rx="2.5" fill="#e8f6ff" stroke={OL} strokeWidth="2.2" /><rect x="-15.5" y="-3.6" width="16" height="7.2" fill="#6cd4a0" /><path d="M12 0 H20 M20 -7 V7" stroke={OL} strokeWidth="3" strokeLinecap="round" /></g>;
const NurseCap = <g transform="translate(-46 -129) scale(.92) translate(0 8)"><path d="M32 6 C40 -6 60 -6 68 6 L66 14 C56 10 44 10 34 14 Z" fill="#fff" stroke={OL} strokeWidth="2.2" strokeLinejoin="round" /><path d="M47 1 h6 v3 h3 v6 h-3 v3 h-6 v-3 h-3 v-6 h3 z" fill="#ff4d5e" /></g>;
// ค้อนตั้งตรง: ปลายด้ามบน = จุดหมุน (แขวนที่ .wfx-gvarm) หัวค้อนอยู่ล่าง
const Gavel = () => <svg viewBox="0 0 100 290" className="wfx-gavel" aria-hidden="true"><rect x="44" y="0" width="12" height="236" rx="6" fill="#a0673a" stroke={OL} strokeWidth="2.6" /><rect x="8" y="226" width="84" height="54" rx="12" fill="#8a5530" stroke={OL} strokeWidth="3" /><rect x="8" y="238" width="84" height="8" fill="#c99a62" /><rect x="8" y="260" width="84" height="8" fill="#c99a62" /></svg>;
const Arrow = () => <svg viewBox="0 0 80 16" className="wfx-arrow-svg" aria-hidden="true"><path d="M4 8 L66 8" stroke="#7a4b25" strokeWidth="4" strokeLinecap="round" /><path d="M64 2 L78 8 L64 14 Z" fill="#c9ced8" stroke={OL} strokeWidth="1.6" /><path d="M2 2 L10 8 L2 14 M8 2 L16 8 L8 14" fill="none" stroke="#ff5d6c" strokeWidth="2" /></svg>;

// บ้านของผู้เล่นหนึ่งคน: เห็นเจ้าของนอนในหน้าต่างใหญ่ (day = ตื่นมายิ้มตอนฟ้าสาง)
const HOME = [['#c98f5e', '#a4503c'], ['#a98a9c', '#5a4c84'], ['#d0a878', '#4f7a78'], ['#b98272', '#74486a']];
const Home = ({ a, i, day }) => { const [c, r] = HOME[i % 4]; const id = 'wfxh' + i, d = -(i * .7 % 3) + 's'; return <g>
  <ellipse cy="1" rx="44" ry="6" fill="#000" opacity=".2" stroke="none" /><path d="M17 -62V-88H28V-54Z" fill="#8f7f86" />
  <path d="M-36 0V-50H36V0Z" fill={c} /><Sh d="M26 -50H36V0H30Z" />
  <path d="M-43 -47L-5 -84H5L43 -47Z" fill={r} /><Sh d="M2 -84H5L43 -47H28Z" /><Ln d="M-28 -55H14M-17 -66H8" w={1.3} o={.5} />
  <clipPath id={id}><rect x="-23" y="-43" width="46" height="35" rx="5" /></clipPath>
  <rect x="-23" y="-43" width="46" height="35" rx="5" fill="#ffd98a" /><g clipPath={`url(#${id})`}><g className="wfx-doze" style={{ animationDelay: d }}>
    <g className={day ? 'wfx-asleep' : ''}><Char look={a?.look} color={a?.c ?? 13} size={42} x={-21} y={-49} mood="sleep" /></g>
    {day && <g className="wfx-awake"><Char look={a?.look} color={a?.c ?? 13} size={42} x={-21} y={-49} mood="wave" /></g>}</g>
    <path d="M-26 -12Q-13 -17 0 -13T26 -13V-4H-26Z" fill="#7fb0e8" strokeWidth="2" /></g>
  <rect x="-23" y="-43" width="46" height="35" rx="5" fill="none" /><path d="M-27 -8H27V-3H-27Z" fill="#e9d6b4" strokeWidth="1.8" />
  <g className={day ? 'wfx-asleep' : ''} stroke="none"><text className="wfx-zz" x="16" y="-50" style={{ animationDelay: d }}>z</text><text className="wfx-zz b" x="26" y="-60" style={{ animationDelay: `calc(${d} - 1.1s)` }}>Z</text></g></g>; };
// แถวละไม่เกิน 6 หลัง คนเยอะขึ้นแถวหลังบนเนิน
const Village = ({ ids, av, day }) => { const n = ids.length, back = n > 6 ? Math.floor(n / 2) : 0; const per = Math.max(n - back, back);
  const s = Math.min(1.45, 520 / per / 92); const row = (list, y, k, off) => list.map((id, i) => <At key={id} x={280 + (i - (list.length - 1) / 2) * Math.min(150, 530 / list.length)} y={y} s={s * k}><Home a={av(id)} i={i + off} day={day} /></At>);
  return <svg className="wfx-back" viewBox="0 0 560 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><Ink w={2.2}>{row(ids.slice(0, back), 182, .88, 0)}{row(ids.slice(back), back ? 264 : 254, 1, back)}</Ink></svg>; };

// ตัวละครในฉาก: who = id ผู้เล่น (ใช้หน้าตาจริง) หรือ null = ตัวปริศนา
// โครง: .wfx-actor (ตำแหน่ง + ล้ม) > .wfx-body (โยก/สั่น/บี้) — แยกชั้นเพื่อให้ท่าซ้อนกันได้ไม่ทับกัน
// เหยื่อที่ตาย: ตัวยืนเข่าอ่อนแล้วล้ม (victim) → ตอนกระแทกพื้นสลับเป็นตัวนอนที่ปั้นแยก (.lie) ห้ามใช้ท่ายืนหมุน
function Actor({ who, av, cls = '', lie, on, children }) {
  const a = who ? av(who) : { look: { hair: 0, hc: 0, eyes: 13, mouth: 3 }, c: 13 };
  return <>{lie && <div className="wfx-actor lie"><Char look={a.look} color={a.c} full size={92} mood="dead" />{lie !== true && lie}</div>}<div className={'wfx-actor ' + cls}><i className="wfx-shadow" /><div className="wfx-body"><Char look={a.look} color={a.c} full size={92} mood={cls.includes('victim') ? 'shock' : undefined} on={on} />{!who && <b className="wfx-q">?</b>}{children}</div></div></>;
}

// ---------- ชิ้นส่วนฉาก (วาดเอง SVG) ----------
const Soul = () => <div className="wfx-soul"><svg viewBox="0 0 40 52" aria-hidden="true">
  <path d="M20 2 C33 2 37 14 37 27 C37 38 34 45 30 48 C28 44 25 48 22 46 C19 48 16 44 13 48 C8 45 3 38 3 27 C3 14 7 2 20 2 Z" fill="#fff" fillOpacity=".88" stroke="#cdd5ff" strokeWidth="2" />
  <path d="M12 23 q3 3 6 0 M22 23 q3 3 6 0" stroke={OL} strokeWidth="2" fill="none" strokeLinecap="round" />
  <ellipse cx="20" cy="31" rx="2.4" ry="2" fill={OL} opacity=".7" />
  <ellipse cx="20" cy="-4" rx="10" ry="3" fill="none" stroke="#ffd23f" strokeWidth="2.4" />
</svg></div>;
const Alert = ({ cls = '' }) => <svg viewBox="0 0 34 40" className={'wfx-alert ' + cls} aria-hidden="true">
  <path d="M17 2 C27 2 32 8 32 16 C32 24 27 29 20 30 L17 38 L14 30 C7 29 2 24 2 16 C2 8 7 2 17 2 Z" fill="#fff" stroke={OL} strokeWidth="2.2" strokeLinejoin="round" />
  <path d="M17 8 L17 19" stroke="#ff4d5e" strokeWidth="4.4" strokeLinecap="round" /><circle cx="17" cy="24.5" r="2.6" fill="#ff4d5e" />
</svg>;
const Sweat = () => <svg viewBox="0 0 14 20" className="wfx-sweat" aria-hidden="true"><path d="M7 1 C10 7 13 10 13 13.5 C13 17 10.3 19 7 19 C3.7 19 1 17 1 13.5 C1 10 4 7 7 1 Z" fill="#8fd3ff" stroke={OL} strokeWidth="1.6" /><ellipse cx="5" cy="13" rx="1.6" ry="2.4" fill="#fff" opacity=".8" /></svg>;
const Claws = () => <svg viewBox="0 0 80 80" className="wfx-claws" aria-hidden="true">
  {[0, 1, 2].map(i => <path key={i} className={'wfx-claw c' + i} pathLength="1" d={`M${14 + i * 18} 8 C${22 + i * 18} 30 ${20 + i * 18} 52 ${10 + i * 18} 74`} stroke="#ff2d4a" strokeWidth="7" fill="none" strokeLinecap="round" />)}
</svg>;
const Dizzy = () => <div className="wfx-dizzy"><div className="wfx-dizzy-ring">{[0, 1, 2, 3].map(i => <svg key={i} viewBox="0 0 20 20" style={{ '--a': i * 90 + 'deg' }} aria-hidden="true"><path d="M10 1 L12.6 7.2 L19 7.6 L14 11.8 L15.7 18.4 L10 14.8 L4.3 18.4 L6 11.8 L1 7.6 L7.4 7.2 Z" fill="#ffd23f" stroke={OL} strokeWidth="1.4" strokeLinejoin="round" /></svg>)}</div></div>;
const Dust = ({ cls = '' }) => <div className={'wfx-dust ' + cls}>{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--i': i }} />)}</div>;

// ลานหมู่บ้านกลางวัน: ฝูงชนชูคราด/คบเพลิง
const Fork = <g strokeLinecap="round" fill="none"><path d="M0 12 V-62 M-9 -62 V-74 M-9 -64 Q0 -56 9 -64 V-74 M0 -60 V-78" stroke={OL} strokeWidth="6.4" /><path d="M0 12 V-62" stroke="#8a5a34" strokeWidth="3" /><path d="M-9 -62 V-74 M-9 -64 Q0 -56 9 -64 V-74 M0 -60 V-78" stroke="#b9c0d0" strokeWidth="3" /></g>;
const Brand = <g><path d="M0 12 V-50" stroke={OL} strokeWidth="7.4" strokeLinecap="round" /><path d="M0 12 V-50" stroke="#8a5a34" strokeWidth="3.6" strokeLinecap="round" /><path className="wfx-flame" d="M0 -80 C12 -68 10 -54 0 -51 C-10 -54 -12 -68 0 -80 Z" fill="#ff9a3c" stroke={OL} strokeWidth="2" /><path className="wfx-flame" d="M0 -68 C6 -62 5 -55 0 -53 C-5 -55 -6 -62 0 -68 Z" fill="#ffe27a" /></g>;
const Mob = ({ x, who, tool, d, flip }) => <g className="wfx-mob" style={{ '--md': d + 's' }}><Extra who={who} x={x + 20} y={256} size={46} mad flip={flip} on={{ hand: tool === 'fork' ? Fork : Brand }} /></g>;
const Mobs = () => <><Mob x={74} who="farmer" tool="fork" d={0} /><Mob x={134} who="lady" tool="torch" d={.15} /><Mob x={372} who="cook" tool="torch" d={.3} flip /><Mob x={432} who="hunter" tool="fork" d={.08} flip /></>;

const Hat = <g transform="translate(-46 -135) scale(.92) translate(0 8)"><path d="M14 12 C30 6 70 6 86 12 L82 18 C66 14 34 14 18 18 Z" fill="#6b4a2b" stroke={OL} strokeWidth="2.2" strokeLinejoin="round" /><path d="M28 12 C30 -6 70 -6 72 12 Z" fill="#7d5a35" stroke={OL} strokeWidth="2.2" strokeLinejoin="round" /><path d="M66 2 C76 -10 84 -6 86 -2 C80 -2 72 2 68 6 Z" fill="#ff5d6c" stroke={OL} strokeWidth="1.6" /></g>;
const Bow = <g strokeLinecap="round" strokeLinejoin="round"><path className="wfx-string" d="M-6 -46 L-6 46" stroke="#efe6d2" strokeWidth="1.8" fill="none" /><path d="M-6 -46 C16 -28 16 28 -6 46" fill="none" stroke={OL} strokeWidth="8" /><path d="M-6 -46 C16 -28 16 28 -6 46" fill="none" stroke="#a0673a" strokeWidth="4" />
  <g className="wfx-nock"><path d="M-30 0 H30" stroke={OL} strokeWidth="5" /><path d="M-30 0 H30" stroke="#a0673a" strokeWidth="2.6" /><path d="M28 -6 L41 0 L28 6 Z" fill="#c9ced8" stroke={OL} strokeWidth="1.8" /><path d="M-32 -5 L-25 0 L-32 5 M-26 -5 L-19 0 L-26 5" fill="none" stroke="#ff5d6c" strokeWidth="2.2" /></g></g>;

const Bush = () => <svg viewBox="0 0 180 96" className="wfx-bush" style={{ overflow: 'visible' }} aria-hidden="true"><Ink w={2.8}><At x={46} y={92} s={1.7}><BushP c="#3f7f58" /></At><At x={134} y={92} s={1.7} f><BushP c="#3f7f58" /></At><At x={90} y={95} s={3.1}><BushP c="#4b9360" /></At></Ink></svg>;
const Cup = <g transform="translate(-16 -30) scale(.9)"><path className="wfx-steam" d="M14 14 q-4 -5 0 -10 M24 14 q-4 -5 0 -10" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  <path d="M6 18 H32 L29 42 Q28 46 24 46 H14 Q10 46 9 42 Z" fill="#fff" stroke={OL} strokeWidth="2.2" strokeLinejoin="round" /><path d="M32 23 q9 0 9 7 q0 7 -10 7" stroke={OL} strokeWidth="2.6" fill="none" />
  <rect x="8" y="27" width="22" height="7" fill="#8a5a3a" /></g>;

function Scene({ ev, av, nameOf }) {
  const name = ev.who ? nameOf(ev.who) : '';
  // กัด: คืนมืด → ตาเรืองแสงในพุ่มไม้ → เหยื่อสะดุ้ง → หมาป่าวิ่งฝุ่นตลบ → กระโจน (กล้องดันเข้า) → งับ! แฟลช+รอยข่วน → ล้ม → วิญญาณลอย → หมาป่าหนี
  if (ev.kind === 'bite') return <div className="wfx-scene bite"><div className="wfx-cam"><div className="wfx-shk">
    <NightBack />
    <Actor who={ev.who} av={av} cls="victim" lie><Alert /><Claws /></Actor><Soul />
    <Dust cls="run" />
    <div className="wfx-wolf"><Wolf /></div>
    <b className="wfx-pop chomp">งับ!</b>
  </div></div><i className="wfx-flash" /><i className="wfx-vignette" />
    <p className="wfx-cap">🩸 <b>{name}</b> ถูกหมาป่ากัดตายเมื่อคืน{ev.role ? ` (${ev.role})` : ''}</p></div>;
  if (ev.kind === 'save') return <div className="wfx-scene save">
    <NightBack />
    <Actor who={null} av={av} cls="victim" />
    <div className="wfx-wolf"><Wolf /></div>
    <div className="wfx-doc"><Char look={{ hair: 0, hc: 0, eyes: 2, mouth: 0 }} color={0} full size={92} x={-46} y={-129} on={{ hat: NurseCap, handL: Syringe }} /></div>
    <b className="wfx-pop poke">ฉึก! 💉</b>
    <span className="wfx-sparkle">✨</span>
    <p className="wfx-cap">💉 หมาป่ามาจู่โจม แต่<b>แพทย์ช่วยไว้ทัน!</b> เมื่อคืนไม่มีใครตาย</p>
  </div>;
  // โหวต: ฝูงชนโห่ → เหยื่อเหงื่อตก → ค้อนยักษ์ง้างแล้วเหวี่ยงโค้งลงมา → โป๊ก! จอสั่น ฝุ่นกระจาย ตัวแบน → ดาวหมุนรอบหัว → ล้ม → วิญญาณ
  if (ev.kind === 'vote') return <div className="wfx-scene vote"><div className="wfx-cam"><div className="wfx-shk">
    <DayBack><Mobs /></DayBack>
    <b className="wfx-shout s1">ออกไป!</b><b className="wfx-shout s2">โหวต!</b>
    <Actor who={ev.who} av={av} cls="victim" lie><Sweat /><Dizzy /></Actor><Soul />
    <Dust cls="ring" />
    <div className="wfx-gvarm"><Gavel /></div>
    <b className="wfx-pop bonk">โป๊ก!</b>
  </div></div><i className="wfx-flash" />
    <p className="wfx-cap">⚖️ หมู่บ้านโหวตประหาร <b>{name}</b>{ev.role ? ` (${ev.role})` : ''}</p></div>;
  // ธนู: นายพรานง้างสาย → ปล่อย (ตึ๋ง) → ลูกธนูพุ่งมีเส้นความเร็ว → ฉึก! ปักติดตัว → เซถอย → ล้มหงาย → วิญญาณ
  if (ev.kind === 'shot') return <div className="wfx-scene shot"><div className="wfx-cam"><div className="wfx-shk">
    <DuskBack />
    <div className="wfx-hunter"><Char look={{ hair: 0, hc: 1, eyes: 4, mouth: 6 }} color={12} full size={92} x={-46} y={-129} mood="aim" on={{ hat: Hat, hand: Bow }} /></div>
    <b className="wfx-twang">ตึ๋ง!</b>
    <Actor who={ev.who} av={av} cls="victim" lie={<div className="wfx-stuck on"><Arrow /></div>}><Alert cls="late" /><div className="wfx-stuck"><Arrow /></div></Actor><Soul />
    <div className="wfx-arrow"><Arrow /><i className="wfx-trail" /></div>
    <b className="wfx-pop thwack">ฉึก!</b>
  </div></div><i className="wfx-flash" />
    <p className="wfx-cap">🏹 นายพรานยิงพา <b>{name}</b> ไปด้วย{ev.role ? ` (${ev.role})` : ''}</p></div>;
  // แอบฟัง: หมาป่า 2 ตัวซุบซิบ → บาริสต้าค่อย ๆ โผล่หลังพุ่มไม้ถือกาแฟ → หมาป่าตัวหลังหันขวับ ❗ → จับได้! บาริสต้าสะดุ้ง → ป้ายชื่อเด้ง
  if (ev.kind === 'peek') return <div className="wfx-scene peek"><div className="wfx-cam"><div className="wfx-shk">
    <NightBack />
    <div className="wfx-wolfp w1"><Wolf pose="stand" /></div><div className="wfx-wolfp w2"><Wolf pose="stand" /><b className="wfx-excl">❗</b></div>
    <b className="wfx-whis a">ซุบซิบ…</b><b className="wfx-whis b">คืนนี้กัดใครดี?</b>
    <Actor who={ev.who} av={av} cls="spy" on={{ hand: Cup }}><Sweat /></Actor>
    <Bush />
    <b className="wfx-eyespop">👀</b>
    <b className="wfx-pop caught">จับได้!</b>
    <b className="wfx-tag">☕ {name}</b>
  </div></div><i className="wfx-vignette" />
    <p className="wfx-cap">☕ <b>{name}</b> คือบาริสต้า! เมื่อคืนดื่มกาแฟตาค้าง <b>แอบดูหมาป่าอยู่</b></p></div>;
  if (ev.kind === 'heart') return <div className="wfx-scene heart">
    <DuskBack />
    <Actor who={ev.who} av={av} cls="victim" lie />
    <span className="wfx-hrt l">💔</span>
    <p className="wfx-cap">💔 <b>{name}</b> ตรอมใจตายตามคู่รัก</p>
  </div>;
  return <div className="wfx-scene calm"><CalmBack />{ev.day && <div className="wfx-dawn"><CalmBack day /></div>}<Village ids={ev.folk || []} av={av} day={ev.day} /><p className="wfx-cap">{ev.text}</p></div>;
}

// items = [{ key, events }] — key ใหม่ที่ไม่เคยเห็น = ต่อคิวเล่น (ตอนเปิดหน้า/รีเฟรช ไม่เล่นย้อนของเก่า) แล้วเล่นทีละฉาก
export function WolfFx({ items, av, nameOf, onSound }) {
  const [q, setQ] = useState([]); const seen = useRef(null);
  const sig = items.map(x => x.key).join('|');
  useEffect(() => {
    if (!seen.current) { seen.current = new Set(items.map(x => x.key)); return; }
    const fresh = items.filter(x => x.key && !seen.current.has(x.key)); if (!fresh.length) return;
    fresh.forEach(x => seen.current.add(x.key));
    setQ(cur => [...cur, ...fresh.flatMap(x => x.events.map((e, i) => ({ ...e, k: x.key + ':' + i })))]);
  }, [sig]);
  const cur = q[0];
  useEffect(() => { if (!cur) return; onSound?.(cur.kind); const t = setTimeout(() => setQ(x => x.slice(1)), FX_MS[cur.kind] || 3000); return () => clearTimeout(t); }, [cur?.k]);
  if (!cur) return null;
  return <div className="wfx" onClick={() => setQ(x => x.slice(1))} role="status"><div className="wfx-stage" key={cur.k}>
    <div className={'wfx-sky ' + (cur.kind === 'vote' || cur.kind === 'shot' || cur.day ? 'day' : 'dawn')} />
    <div className="wfx-ground" />
    <Scene ev={cur} av={av} nameOf={nameOf} />
    <small className="wfx-skip">แตะเพื่อข้าม{q.length > 1 ? ` • อีก ${q.length - 1} ฉาก` : ''}</small>
  </div></div>;
}
