// หน้าปกเกม (หน้ารวม + หัวห้อง) 400×260 — ชิ้นส่วนจาก scenery.jsx + ตัวละครชุดเดียวกับในเกม
// ป้ายชื่อเกมทับมุมล่างซ้าย ปุ่มลูกศรทับมุมล่างขวา → ของสำคัญอยู่เหนือ y≈215
import React from 'react';
import { Char, HAIRS, HATS, FITS, ACCS, EYES, MOUTHS, HOLDS } from './char.jsx';
import { castLook, Wolf, Mouse } from './beasts.jsx';
import * as K from './scenery.jsx';
import { Chalk, Tent as Mark, Tape, Shade } from './niti/scene.jsx';
const { OL, N, Ink, At, Sh, Li, Ln, Haze, Drop, Glow, Beam, Tree, Pine, Palm, DeadTree, Bush, Grass, Rock, Hill, Moon, Sun, Cloud, Stars, Spk, House, Chedi, Tower, Lamp, Fence, Boat, Bunting, Table, Win, Clock, Pendant, CakeS, Fridge, Cabinet, Magnify, Say, Curtain, Valance, Bulbs, Podium, Frame, Scape, Candle, Box, Shelf, Bottle, Barrel, Cactus, Case, BillP, CoinP, Stack, Card, TamCard, Felt, Tomb, Chest, ShovelP, LanternP, Ruin, Tent, Fire, Cone, Barrier, Booth, Bike, Easel, BrushP, Palette, Bolt, Watch, Phone, Folder, Mug, Note, Photo, Pin, Cork, SnakeP, CatHead, Cloth, Basket, Bulb, Bomb, CrownP, Star5 } = K;

const S = ({ id, label, w = 2.4, sky, children }) => <svg className="scene" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} data-scene={id}>
  <defs><linearGradient id={'cv-' + id} x2="0" y2="1">{sky.map((c, i) => <stop key={i} offset={i / (sky.length - 1)} stopColor={c} />)}</linearGradient></defs>
  <rect width="400" height="260" fill={`url(#cv-${id})`} /><Ink w={w}>{children}</Ink></svg>;
const ix = (L, n) => Math.max(0, L.findIndex(v => v.n === n));
// ตัวละครบนปก: who = ตัวประกอบสำเร็จรูป หรือกำหนดเอง {c, hair, hc, hat, fit, acc, eyes, mouth, hold} ด้วยชื่อ • x,y = เท้า • เขียน on ที่พิกัดเท้า = 0,0
const MEMO = {};
export function Guy({ x, y, s = 60, f, mood = 'idle', on, who, ...o }) {
  const key = who || JSON.stringify(o);
  const { c, look } = MEMO[key] ||= who ? castLook(who) : { c: o.c || 0, look: { hair: ix(HAIRS, o.hair), hc: o.hc || 0, hat: ix(HATS, o.hat), fit: ix(FITS, o.fit), acc: ix(ACCS, o.acc), eyes: ix(EYES, o.eyes || 'กลมโต'), mouth: ix(MOUTHS, o.mouth), hold: ix(HOLDS, o.hold) } };
  return <g transform={`translate(${x} ${y})${f ? ' scale(-1 1)' : ''}`} stroke="none"><Char look={look} color={c} full size={s} x={-s / 2} y={-s * 1.365} mood={mood} on={on} /></g>;
}
const Torch = <Ink w={2}><path d="M0 9V-20" strokeWidth="7" /><path d="M0 9V-20" stroke="#a0673a" strokeWidth="3.4" /><path d="M0 -44C11 -33 9 -21 0 -19C-9 -21 -11 -33 0 -44Z" fill="#ff9a3c" /><path d="M0 -34C5 -29 5 -22 0 -21C-5 -22 -5 -29 0 -34Z" fill="#ffe27a" stroke="none" /></Ink>;

const PATCH = ['#ff9cb6', '#ff6a4a', '#ffa53a', '#ffe04a', '#a6ec4a', '#3fd58a', '#38d6d0', '#4aa8ff', '#5a6cf5', '#9a5cf0', '#e05ce8', '#ff5ca0'];
const COVERS = {
  werewolf: () => <S id="werewolf" label="หมาป่าหอนใต้พระจันทร์ ชาวบ้านถือคบเพลิงตัวสั่น" sky={['#1c2358', '#3b4590', '#6a68b4']}>
    <Stars p={[[24, 22], [70, 50], [118, 18], [168, 44], [206, 16], [372, 30], [388, 84], [40, 88], [148, 82]]} />
    <At x={284} y={74}><Moon r={50} /></At>
    <g className="drift"><At x={214} y={50} s={.7}><Cloud c="#8a8fd0" /></At></g><At x={366} y={106} s={.6}><Cloud c="#7d82c6" /></At>
    <Ink w={1.6} c="#2f3570"><Hill d="M-6 152Q60 118 130 142T270 132T406 146V270H-6Z" c="#454e96" />{[[16, .7], [44, .85], [150, .62], [172, .8], [384, .8]].map(([x, s], i) => <At key={i} x={x} y={150 - (i % 2) * 3} s={s}><Pine c="#4a5a9c" t="#4d4a80" /></At>)}</Ink>
        <At x={92} y={182} s={1.02}><House c="#b98a78" r="#7d4a6c" /></At><At x={164} y={178} s={.8} f><House c="#a88496" r="#5f5290" /></At>
    <Hill d="M176 270C190 204 232 152 296 150C348 150 382 176 406 186V270Z" c="#4c7a68" /><Sh d="M318 152C360 156 384 178 406 186V270H330C350 230 346 180 318 152Z" /><Li d="M214 200C232 172 262 156 292 154C262 164 240 182 226 206Z" o={.18} />
    <Hill d="M-6 186Q80 174 176 188T406 204V270H-6Z" c="#3f6b5c" />
    <At x={206} y={194} s={.8}><Fence n={4} c="#8d6a68" /></At>
    {[[190, 212], [262, 196], [352, 192], [24, 200], [146, 200]].map(([x, y], i) => <At key={i} x={x} y={y} s={.9}><Grass c="#5b9474" /></At>)}
    <At x={372} y={196}><Rock c="#8088b0" /></At>
    <g stroke="none"><Wolf pose="howl" tone="night" size={150} x={222} y={60} /></g>
    <Glow x={76} y={148} r={52} c="#ffb45c" o={.6} />
    <Guy who="farmer" x={46} y={218} s={62} mood="shock" on={{ hand: Torch }} /><Guy who="lady" x={116} y={222} s={56} mood="shock" f />
  </S>,
  cake: () => <S id="cake" label="หนูโจรแอบกินเค้กหน้าตู้เย็นตอนตี 3 เจ้าของบ้านมาเห็น" sky={['#4a3f86', '#6a5aa6', '#7a68b2']}>
    <g strokeWidth="1.2" stroke="#8a7cc4" opacity=".55">{N(11, i => <path key={i} d={`M${i * 40} 0V190`} />)}</g>
    <At x={66} y={70} s={.95}><Win sky="#26306e" curt="#e8788c"><Stars p={[[-26, -20], [-12, 14], [26, -24], [30, 10]]} /><At x={16} y={-8}><Moon r={12} /></At></Win></At>
    <At x={344} y={52}><Clock h={3} m={0} /></At>
    <path d="M-6 182H406V194H-6Z" fill="#c99a72" /><path d="M-6 194H406V270H-6Z" fill="#a8785a" /><Ln d="M-6 214H406M-6 238H406M60 194v20M180 194v20M300 194v20M120 214v24M250 214v24M370 214v24" c="#7f5644" />
    <At x={-6} y={192}><Cabinet w={118} /></At>
    <At x={24} y={138} s={.9}><g><path d="M-10 0V-14H10V0Z" fill="#ff9d5c" /><path d="M-12 -14H12V-18H-12Z" fill="#fff" /><path d="M10 -11q8 0 7 5q0 5 -7 4" fill="none" /></g></At>
    <At x={88} y={138} s={.7}><g><path d="M-9 0L-7 -16H7L9 0Z" fill="#7ad1c0" /><path d="M0 -16C-14 -22 -10 -34 -4 -36C-2 -28 0 -28 0 -16C2 -30 6 -34 12 -34C12 -24 8 -18 0 -16Z" fill="#5fb06a" /></g></At>
    <Beam x={196} y={128} w1={36} w2={150} h={140} c="#fff3b0" o={.24} />
    <At x={206} y={200} s={1.16}><Fridge cake={0} /></At>
    <ellipse cx="236" cy="222" rx="96" ry="13" fill="#e8788c" /><ellipse cx="236" cy="221" rx="80" ry="9" fill="none" stroke="#ffc2cc" strokeWidth="2" strokeDasharray="7 6" />
    <g transform="translate(262 222) scale(1.62)" stroke="none"><Mouse pose="munch" item={<g transform="translate(-26 -20) scale(.62)"><Ink w={3}><CakeS /></Ink></g>} /></g>
    <Guy who="sleeper" x={354} y={222} s={66} mood="shock" />
    <Say x={330} y={106} w={62} h={26} t="เฮ้ย!!" fs={15} tail={1} />
    <g fill="#ffe2a8" strokeWidth="1.2"><path d="M208 224l5 -3l3 4zM222 230l4 -3l3 4zM196 218l3 -3l4 3z" /></g>
  </S>,
  spyfall: () => <S id="spyfall" label="สายลับแฝงตัวริมน้ำหน้าวัดยามเย็น เพื่อน ๆ เริ่มสงสัย" sky={['#b8436a', '#f0785c', '#ffc36e']}>
    <At x={196} y={104}><Sun r={34} c="#ffe48a" /></At>
    <g className="drift"><At x={96} y={62} s={.75}><Cloud c="#ffc9a4" /></At></g><At x={300} y={40} s={.6}><Cloud c="#ffb48e" /></At>
    <Ink w={1.5} c="#a84a56"><At x={42} y={160} s={.62}><Chedi c="#f3a878" g="#f08e58" /></At><At x={250} y={158} s={.7}><Chedi c="#f3a878" g="#f08e58" /></At><At x={290} y={160} s={.5}><Palm c="#d9785c" t="#b85a50" /></At><At x={18} y={160} s={.6}><Palm c="#d9785c" t="#b85a50" /></At></Ink>
    <path d="M-6 158H406V200H-6Z" fill="#e8785e" /><g stroke="#ffd98c" strokeWidth="2.4" opacity=".8"><path d="M176 166h44M184 173h32M170 180h52M192 187h22M60 170h20M320 176h26M36 184h16M274 168h14" /></g>
    <At x={114} y={106}><g /></At>
    <At x={124} y={172} s={1.16}><Chedi c="#ffe6b4" g="#f3b340" /></At>
    <At x={262} y={176} s={.72}><Boat /></At>
    <At x={372} y={196} s={1.3}><Palm /></At>
    <path d="M-6 196Q90 184 200 194T406 192V270H-6Z" fill="#c98a5c" /><Ln d="M20 208h26M88 204h20M170 208h30M250 206h22M330 210h24M130 236h30M220 240h20" c="#8f5a40" /><At x={196} y={200} s={.9}><Grass c="#7da25a" /></At><At x={18} y={204}><Grass c="#7da25a" /></At>
    <Bunting x1={-8} x2={408} y={4} n={10} sag={13} lantern />
    <Guy c={6} hair="หางม้า" hc={2} fit="ชุดนักเรียน" x={56} y={220} s={58} mood="think" />
    <Guy c={8} hair="กะลาครอบ" hc={0} hat="หมวกแก๊ป" fit="เสื้อฮาวาย" x={232} y={216} s={52} mood="talk" />
    <Guy who="spy" x={310} y={226} s={82} mood="idle" on={{ hand: <At x={2} y={-14} s={.62} r={-14}><Magnify /></At> }} />
    <Say x={204} y={128} w={84} h={24} t="ที่นี่ที่ไหน?" fs={12.5} tail={1} />
  </S>,
  spy: () => <S id="spy" label="นักสืบส่องแฟ้มลับ สายลับยืนอมยิ้มอยู่ข้างหลัง" sky={['#2f5f66', '#3f7a7c', '#4d8a86']}>
    <g stroke="#2a5058" strokeWidth="1.4" opacity=".7">{N(9, i => <path key={i} d={`M${20 + i * 46} 0V170`} />)}</g><path d="M-6 150H406V160H-6Z" fill="#a86f42" /><path d="M-6 160H406V270H-6Z" fill="#3a5a66" />
    <At x={118} y={76} s={.98}><Cork w={176} h={104} /></At>
    <At x={262} y={0}><Pendant l={34} c="#ffb84d" beam={96} o={.22} /></At>
    <Guy who="spy" x={344} y={206} s={74} mood="still" />
    <Guy c={4} hair="แสกข้าง" hc={1} hat="ไม่ใส่" fit="สูทผูกไท" acc="แว่นกลม" x={252} y={212} s={76} mood="think" />
    <path d="M-6 190H406V204H-6Z" fill="#b8784a" /><path d="M-6 204H406V270H-6Z" fill="#96593a" /><Li d="M-6 192H406V195H-6Z" /><Ln d="M20 222h50M120 230h60M250 220h40M320 236h50" o={.35} />
    <At x={150} y={184} s={.86} r={-4}><Folder t="TOP SECRET" /></At>
    <At x={226} y={190} s={.95} r={8}><Magnify /></At><At x={314} y={203}><Mug /></At><At x={50} y={196} s={.9} r={-12}><Photo /></At>
  </S>,
  headword: () => <S id="headword" label="สามคนแปะกระดาษคำบนหน้าผากบนเวที" sky={['#6b3fb0', '#9a4fc0', '#d868b8']}>
    <Beam x={90} y={-10} w1={14} w2={70} h={230} o={.2} /><Beam x={310} y={-10} w1={14} w2={70} h={230} o={.2} />
    {N(18, i => <path key={i} transform={`translate(${(i * 67 + 30) % 390} ${(i * 41) % 130 + 34}) rotate(${i * 40})`} d="M-4 -2.4H4V2.4H-4Z" fill={['#ffd15c', '#5cc9a7', '#6aa8ff', '#ff8fa8'][i % 4]} strokeWidth="1.2" />)}
    <Curtain w={64} h={210} c="#e0485e" /><g transform="translate(400 0) scale(-1 1)"><Curtain w={64} h={210} c="#e0485e" /></g><Valance h={22} c="#e0485e" />
    <ellipse cx="200" cy="212" rx="210" ry="34" fill="#7a4a9c" /><ellipse cx="200" cy="205" rx="210" ry="32" fill="#b77ad0" /><Bulbs x1={30} x2={370} y={230} n={15} />
    <Guy c={6} hair="แกละ" hc={2} fit="เอี๊ยมยีนส์" mouth="ยิ้มกว้าง" x={96} y={208} s={72} mood="talk" on={{ head: <Ink w={2}><At x={0} y={-82} r={-5}><Note c="#ffe27a" w={52} h={26} t="ช้าง" fs={15} /></At></Ink> }} />
    <Guy c={4} hair="หนามตั้ง" hc={1} fit="เสื้อยืดดาว" x={200} y={214} s={82} mood="think" on={{ head: <Ink w={2}><At x={0} y={-94} r={3}><Note c="#ff9fb8" w={56} h={28} t="???" fs={18} /></At></Ink> }} />
    <Guy c={1} hair="บ็อบ" hc={0} fit="ชุดกระโปรง" mouth="หัวเราะ" x={302} y={208} s={72} mood="talk" f on={{ head: <g transform="scale(-1 1)"><Ink w={2}><At x={0} y={-82} r={5}><Note c="#8fe0d0" w={52} h={26} t="ส้มตำ" fs={14} /></At></Ink></g> }} />
    <Say x={200} y={64} w={100} h={26} t="ฉันกินได้ไหม?" fs={13} />
  </S>,
  explore: () => <S id="explore" label="คณะสำรวจหน้าวิหารโบราณกลางป่า มีคนหนึ่งคิดไม่ซื่อ" sky={['#2f7d72', '#6bb58a', '#d9dc8c']}>
    <At x={318} y={52}><Sun r={22} /></At><g className="drift"><At x={84} y={40} s={.7}><Cloud c="#e4f2c8" /></At></g>
    <Ink w={1.5} c="#3f8068"><Hill d="M-6 150L50 84L92 122L150 62L214 130L276 92L330 128L372 100L406 124V270H-6Z" c="#7fbf94" /><At x={40} y={150} s={.9}><Tree c="#6fb488" t="#7a9a70" /></At><At x={352} y={150} s={.95}><Tree c="#6fb488" t="#7a9a70" /></At></Ink>
    <Haze c="#cfe6a0" o={.2} w={400} />
    <At x={206} y={176} s={.98}><Ruin /></At>
    <At x={22} y={196} s={1.35}><Palm c="#3f9a5c" /></At><At x={388} y={194} s={1.3} f><Palm c="#3f9a5c" /></At>
    <path d="M-6 176Q100 166 200 176T406 174V270H-6Z" fill="#5fa25a" /><path d="M176 176Q150 204 60 270H250Q240 200 236 176Z" fill="#dcb878" strokeWidth="2" /><Sh d="M226 176H236Q240 200 250 270H220Q232 210 226 176Z" />
    {[[60, 186], [300, 190], [372, 206], [128, 184]].map(([x, y], i) => <At key={i} x={x} y={y}><Grass c="#7cc26a" /></At>)}<At x={266} y={186} s={.8}><Rock c="#b0a88a" /></At>
    <Guy who="exA" x={92} y={218} s={66} mood="walk" on={{ hand: LanternP }} /><Guy who="exC" x={172} y={222} s={64} mood="walk" />
    <Guy c={13} hair="หัวโล้น" hat="หมวกคาวบอย" fit="ผ้าพันคอ" acc="หน้ากากโจร" eyes="ชำเลือง" mouth="ยิ้มมุมปาก" x={300} y={220} s={66} mood="idle" on={{ hand: <Ink w={2}><g transform="translate(2 6)"><path d="M-7 -2H7V20H-7Z" fill="#e0485e" /><path d="M-7 4H7M-7 14H7" strokeWidth="1.4" /><path d="M0 -2Q2 -10 8 -10" fill="none" /><path d="M8 -17l2 5l5 1l-4 3l1 5l-4 -3l-4 3l1 -5l-4 -3l5 -1z" fill="#ffd34d" strokeWidth="1.3" /></g></Ink> }} />
  </S>,
  boom: () => <S id="boom" label="แมวโมโหกระโดดออกจากกล่องพัสดุ คนสองคนตกใจ" sky={['#6a4a8c', '#9a5f86', '#c9826c']}>
    <At x={-10} y={176}><Shelf w={132} h={150} k={0} /></At><At x={280} y={176}><Shelf w={132} h={150} k={2} /></At>
    <path d="M-6 176H406V270H-6Z" fill="#a8694a" /><Ln d="M-6 196H406M-6 222H406M50 176v20M150 176v20M270 176v20M100 196v26M330 196v26" c="#7a4636" />
    {N(12, i => <path key={i} transform={`translate(200 106) rotate(${i * 30})`} d="M-11 -58L0 -112L11 -58Z" fill={i % 2 ? '#ffd15c' : '#ff9d5c'} stroke="none" opacity=".75" />)}
    <At x={200} y={0}><Pendant l={16} beam={0} c="#ffcf5a" /></At>
    <Drop x={200} y={214} rx={62} ry={7} />
    <path d="M146 158L128 138L178 146ZM254 158L272 138L222 146Z" fill="#e0aa6c" /><path d="M152 146H248V160H152Z" fill="#8a5230" />
    <g><path d="M172 154C168 128 180 112 200 112C220 112 232 128 228 154Z" fill="#ff9a3c" /><path d="M172 142C160 138 152 126 150 112C158 106 168 112 170 122L182 130M228 142C240 138 248 126 250 112C242 106 232 112 230 122L218 130" fill="#ff9a3c" /><Ln d="M152 116l5 5M157 111l4 6M248 116l-5 5M243 111l-4 6" w={2} /><At x={200} y={96} s={1.12}><CatHead mad /></At></g>
    <path d="M148 212V152H252V212Z" fill="#d79a5c" /><Sh d="M226 152H252V212H226Z" /><path d="M192 152H210V172H192Z" fill="#f3dcb0" strokeWidth="1.8" /><path d="M160 200v-14M155 191l5 -5l5 5M174 200v-14M169 191l5 -5l5 5" fill="none" /><path d="M218 184h26v18h-26z" fill="#fff" strokeWidth="1.8" /><Ln d="M222 190h18M222 196h12" />
    <Guy c={6} hair="ทรงนักเรียน" hc={0} fit="ชุดช่างซ่อม" x={90} y={218} s={68} mood="shock" /><Guy c={10} hair="หางม้า" hc={4} fit="ผ้ากันเปื้อน" x={312} y={218} s={68} mood="shock" f />
    <Say x={296} y={54} w={80} h={28} t="เมี้ยววว!!" fs={15} tail={-3} c="#ffe27a" r={6} />
  </S>,
  tam: () => <S id="tam" label="ไพ่ +10 กลางโต๊ะ สองคนลุ้น" sky={['#4a2f8c', '#7a45b0', '#b05fc0']}>
    <Beam x={200} y={-20} w1={20} w2={150} h={240} o={.2} />
    {N(16, i => <path key={i} transform={`translate(${(i * 71 + 20) % 394} ${(i * 37) % 120 + 10}) rotate(${i * 47})`} d="M-4 -2.6H4V2.6H-4Z" fill={['#e5484d', '#2fa56a', '#f0b429', '#3b82f6'][i % 4]} strokeWidth="1.2" />)}
    <Guy c={8} hair="ปอยแหลมอนิเมะ" hc={0} fit="ฮู้ดดี้" x={70} y={196} s={84} mood="happy" /><Guy c={1} hair="แกละ" hc={6} fit="สเวตเตอร์" x={330} y={196} s={84} mood="shock" />
    <At x={200} y={206}><Felt rx={206} ry={58} /></At>
    <At x={74} y={192}>{[['#e5484d', '5'], ['#f0b429', '9'], ['#2fa56a', '3']].map(([c, t], i) => <At key={i} x={(i - 1) * 20} y={Math.abs(i - 1) * 4} r={(i - 1) * 16} s={.8}><TamCard c={c} t={t} /></At>)}</At>
    <At x={328} y={192}>{[['#3b82f6', '1'], ['#e5484d', '7'], ['#f0b429', '2'], ['#2fa56a', '8']].map(([c, t], i) => <At key={i} x={(i - 1.5) * 17} y={Math.abs(i - 1.5) * 4} r={(i - 1.5) * 14} s={.8}><TamCard c={c} t={t} /></At>)}</At>
    <At x={186} y={190} r={-14} s={.95}><TamCard c="#2fa56a" t="+2" /></At><At x={216} y={190} r={12} s={.95}><TamCard c="#f0b429" t="6" /></At>
    <Glow x={200} y={98} r={90} c="#ffe08a" o={.7} />
    <g className="bob"><At x={200} y={104} r={-6} s={1.7}><g><path d="M-14 -28H14Q20 -28 20 -22V22Q20 28 14 28H-14Q-20 28 -20 22V-22Q-20 -28 -14 -28Z" fill="#fff" /><path d="M-13 -24H13Q16 -24 16 -21V21Q16 24 13 24H-13Q-16 24 -16 21V-21Q-16 -24 -13 -24Z" fill="#2f2a44" stroke="none" />{['#e5484d', '#f0b429', '#2fa56a', '#3b82f6'].map((c, i) => <path key={i} d="M0 0V-14A14 14 0 0 1 14 0Z" transform={`rotate(${i * 90})`} fill={c} strokeWidth="1.4" />)}<text textAnchor="middle" y="4.6" fontSize="14" fontWeight="900" fill="#fff" stroke={OL} strokeWidth="3" paintOrder="stroke" fontFamily="Kanit,sans-serif">+10</text></g></At></g>
    <Spk x={150} y={60} s={1.2} /><Spk x={258} y={74} /><Spk x={248} y={140} s={.8} />
  </S>,
  deal: () => <S id="deal" label="นักธุรกิจสองคนปิดดีลกลางเมืองยามค่ำ" sky={['#2a2f78', '#5a4aa0', '#e08a8c']}>
    <Stars p={[[30, 24], [90, 44], [160, 18], [250, 30], [330, 16], [380, 56]]} /><At x={330} y={48}><Moon r={20} /></At>
    <Ink w={1.4} c="#3f3a86">{N(11, i => <At key={i} x={i * 40} y={176}><Tower w={36} h={70 + (i * 37) % 60} c="#6a62b4" lit="#ffc98a" k={i} /></At>)}</Ink><Haze c="#e08a8c" o={.14} w={400} />
    {[[40, 104, 46, 2], [94, 130, 40, 1], [304, 122, 44, 1], [360, 146, 48, 2]].map(([x, h, w, t], i) => <At key={i} x={x} y={182}><Tower w={w} h={h} top={t} k={i} c="#5a78b8" /></At>)}
    <path d="M-6 180H406V270H-6Z" fill="#7a4a6c" /><path d="M-6 180H406V186H-6Z" fill="#e3a63e" /><Ln d="M40 206h40M130 236h50M300 214h50M230 240h40" o={.35} />
    <Guy c={4} hair="เสยหลัง" hc={0} hat="หมวกทรงสูง" fit="ทักซิโด้" acc="แว่นข้างเดียว" mouth="ยิ้มมุมปาก" x={134} y={214} s={84} mood="idle" on={{ hand: <Ink w={2.2}><g transform="translate(2 -2)">{[-26, -4, 18].map((r, i) => <At key={i} r={r} y={-4}><g transform="translate(0 -9)"><BillP c={i % 2 ? '#5fc07a' : '#7ed08c'} /></g></At>)}</g></Ink> }} />
    <Guy c={9} hair="บ็อบ" hc={0} fit="สูทผูกไท" mouth="ยิ้มกว้าง" x={266} y={214} s={82} mood="happy" />
    <At x={200} y={222} s={.95}><Case open c="#9a5b36" w={56} /></At><At x={190} y={184}><BillP /></At><At x={208} y={186}><BillP c="#5fc07a" /></At>
    <g className="float"><At x={62} y={74} r={-16}><BillP /></At><At x={206} y={48} r={12}><BillP /></At><At x={104} y={42}><CoinP /></At><At x={290} y={84}><CoinP r={9} /></At><At x={164} y={86}><CoinP r={7} /></At><At x={352} y={104} r={18}><BillP c="#5fc07a" /></At></g>
    <Spk x={230} y={132} /><Spk x={170} y={120} s={.8} />
  </S>,
  checkpoint: () => <S id="checkpoint" label="ตำรวจโบกรถที่ด่าน วัยรุ่นซ้อนมอเตอร์ไซค์พร้อมกระเป๋าใบโต" sky={['#1f2a68', '#3d4590', '#7a62a8']}>
    <Stars p={[[120, 20], [180, 46], [230, 14], [300, 34], [380, 20]]} /><At x={352} y={44}><Moon r={18} /></At>
    <Ink w={1.4} c="#2f3576">{N(10, i => <At key={i} x={i * 44 + 8} y={166}><Tower w={40} h={56 + (i * 43) % 66} c="#565fae" k={i} /></At>)}</Ink>
    <At x={176} y={178} s={1.1}><Lamp /></At>
    <path d="M-6 172H406V270H-6Z" fill="#565a7c" /><path d="M-6 172H406V182H-6Z" fill="#a3a8bd" /><g fill="#ffd34d" strokeWidth="1.6">{N(6, i => <path key={i} d={`M${i * 76 - 20} 236H${i * 76 + 18}L${i * 76 + 12} 244H${i * 76 - 26}Z`} />)}</g>
    <At x={48} y={186} s={1.08}><Booth /></At>
    <Beam x={150} y={150} r={-82} w1={6} w2={46} h={140} c="#fff3b0" o={.26} />
    <Guy c={9} hair="หัวโล้น" hat="หมวกตำรวจ" fit="ชุดตำรวจ" eyes="ขึงขัง" x={124} y={220} s={78} mood="idle" on={{ hand: <Ink w={2}><g transform="rotate(8)"><path d="M0 8V-30" strokeWidth="9" /><path d="M0 8V-2" stroke="#3a3f55" strokeWidth="5" /><path d="M0 -6V-30" stroke="#ff7a2e" strokeWidth="5.4" /><path d="M-1 -10V-27" stroke="#ffe0b0" strokeWidth="1.6" /></g></Ink> }} />
    <At x={176} y={214} s={.95}><Cone /></At>
    <At x={286} y={216} s={1.12} f><Bike><g transform="translate(-20 -44)" stroke="none"><Char look={{ hair: 9, hc: 5, eyes: 23, mouth: 23, hat: 0, fit: 15, acc: 0, hold: 0 }} color={6} full size={42} x={-21} y={-50} mood="ride" /></g><g transform="translate(6 -34)" stroke="none"><Char look={{ hair: 0, hc: 0, eyes: 1, mouth: 9, hat: 4, fit: 1, acc: 0, hold: 0 }} color={2} full size={46} x={-23} y={-55} mood="ride" /></g></Bike></At>
    <At x={334} y={166} r={8}><g><path d="M-20 14V-12Q-20 -24 -6 -24H8Q22 -24 22 -12V14Q22 18 18 18H-16Q-20 18 -20 14Z" fill="#5fa65a" /><Sh d="M8 -24Q22 -24 22 -12V14Q22 18 18 18H4Q14 0 8 -24Z" /><path d="M-13 -2H14V12H-13Z" fill="#7cc26a" strokeWidth="1.8" /><path d="M-6 -24Q0 -34 8 -24" fill="none" /><text textAnchor="middle" x="1" y="10" fontSize="14" fontWeight="900" fill={OL} stroke="none">?</text></g></At>
    <At x={222} y={222} s={.9}><Cone /></At>
    <Say x={280} y={84} w={92} h={26} t="หมูปิ้งครับจ่า!" fs={13} tail={1} />
  </S>,
  clue: () => <S id="clue" label="สองทีมแข่งกันทายคำจากกระดาน 25 ช่อง" sky={['#3a2f86', '#5a45a8', '#8a5fc0']}>
    <Beam x={40} y={-10} w1={14} w2={90} h={240} c="#ff6b7a" o={.3} /><Beam x={360} y={-10} w1={14} w2={90} h={240} c="#5a9aff" o={.32} />
    <path d="M112 14H288Q296 14 296 22V152Q296 160 288 160H112Q104 160 104 152V22Q104 14 112 14Z" fill="#ffcf5a" /><path d="M114 22H286V152H114Z" fill="#2f2a5c" />
    <g strokeWidth="1.6">{N(25, i => <g key={i}><path d={`M${120 + (i % 5) * 33} ${28 + Math.floor(i / 5) * 24.4}h28v19h-28z`} fill={{ 1: '#ff5f6d', 5: '#4f9bff', 8: '#ff5f6d', 10: '#ff5f6d', 14: '#4f9bff', 17: '#4f9bff', 19: '#ff5f6d', 12: '#2a2340' }[i] || '#fff3dc'} />{![1, 5, 8, 10, 12, 14, 17, 19].includes(i) && <Ln d={`M${126 + (i % 5) * 33} ${37.5 + Math.floor(i / 5) * 24.4}h16`} w={2.4} o={.4} />}</g>)}</g><At x={200} y={92} s={.5}><Bomb /></At>
    <ellipse cx="200" cy="216" rx="220" ry="34" fill="#4a3a92" /><ellipse cx="200" cy="208" rx="214" ry="30" fill="#7a68c8" />
    <Guy c={1} hair="ควิฟ" hc={5} fit="เสื้อบอล" x={34} y={214} s={60} mood="happy" /><Guy c={2} hair="หางม้า" hc={2} fit="ชุดนักเรียน" hat="มงกุฎ" x={98} y={222} s={70} mood="talk" />
    <Guy c={8} hair="ผมชี้โด่" hc={6} fit="เสื้อยืดดาว" x={366} y={214} s={60} mood="think" f /><Guy c={9} hair="บ็อบ" hc={0} fit="ฮู้ดดี้" hat="มงกุฎ" x={300} y={222} s={70} mood="talk" f />
    <At x={200} y={222} s={1.05}><Bulb /></At>
    <Say x={62} y={112} w={78} h={28} t="“ทะเล” 2" fs={15} tail={2} />
  </S>,
  draw: () => <S id="draw" label="ศิลปินวาดแมวครึ่งเส้นครึ่งสี" sky={['#2f8a8c', '#5fb8a0', '#c9e0a0']}>
    <At x={66} y={66} s={.9}><Win sky="#a9e0ff" curt="#ffcf5a"><At x={20} y={-14} s={.6}><Sun r={14} /></At><path d="M-42 20Q-10 4 42 22V37H-42Z" fill="#6fb86a" strokeWidth="1.8" /></Win></At>
    <At x={346} y={56} r={4} s={.85}><Frame w={50} h={44} bg="#ffd9b0"><Scape w={50} h={44} /></Frame></At>
    <path d="M-6 176H406V270H-6Z" fill="#d9a36c" /><Ln d="M-6 200H406M-6 232H406M80 176v24M210 176v24M330 176v24M140 200v32M280 200v32" c="#a8744a" />
    <At x={196} y={216} s={1.18}><Easel w={126} h={96}><path d="M0 -109H62V-21H0Z" fill="#a9e0ff" stroke="none" /><path d="M0 -40Q30 -52 62 -38V-21H0Z" fill="#7cc26a" stroke="none" /><circle cx="48" cy="-94" r="8" fill="#ffe27a" strokeWidth="1.8" />
      <g strokeWidth="2.6"><path d="M0 -30C24 -30 28 -56 16 -66C26 -74 24 -90 20 -100L8 -90H0Z" fill="#ff9a3c" stroke="none" /><path d="M20 -36Q40 -40 38 -56Q36 -66 44 -70" fill="none" stroke={OL} strokeWidth="8" /><path d="M20 -36Q40 -40 38 -56Q36 -66 44 -70" fill="none" stroke="#ff9a3c" strokeWidth="4" /><path d="M0 -30C24 -30 28 -56 16 -66C26 -74 24 -90 20 -100L8 -90H-8L-20 -100C-24 -90 -26 -74 -16 -66C-28 -56 -24 -30 0 -30Z" fill="none" /><circle cx="-9" cy="-78" r="2.6" fill={OL} /><circle cx="9" cy="-78" r="2.6" fill={OL} /><path d="M-4 -70Q-2 -67 0 -70Q2 -67 4 -70M-14 -72l-12 -2M-14 -69l-11 3M14 -72l12 -2M14 -69l11 3" fill="none" strokeWidth="1.8" /></g><path d="M0 -108V-22" stroke="#e0485e" strokeDasharray="5 5" strokeWidth="1.8" /></Easel></At>
    <Guy c={4} hair="ยาวประบ่า" hc={1} hat="เบเร่ต์" fit="ผ้ากันเปื้อน" mouth="ยิ้มกว้าง" x={80} y={220} s={80} mood="idle" on={{ hand: BrushP({}) }} />
    <Guy c={11} hair="ดังโงะ" hc={4} fit="เสื้อยืดดาว" x={326} y={218} s={70} mood="think" />
    <At x={136} y={226} s={.8}><Palette /></At><Say x={326} y={108} w={50} h={24} t="แมว?" fs={13} />
  </S>,
  taak: () => <S id="taak" label="ผ้าหลากลายบนราวตาก ลุงกับป้ากำลังตากผ้า" sky={['#5fb4e6', '#a5dcf2', '#fff0c4']}>
    <At x={336} y={48}><Sun r={24} /></At><g className="drift"><At x={96} y={34} s={.85}><Cloud /></At></g><At x={220} y={24} s={.6}><Cloud /></At>
    <Ink w={1.5} c="#5a9a6c"><Hill d="M-6 158Q80 124 170 146T330 138T406 148V270H-6Z" c="#a9d98a" /><At x={56} y={154} s={.72}><House c="#e0b88a" r="#cf8a6a" lit="#fff3c4" /></At><At x={300} y={148} s={.7}><Palm c="#7cbf78" t="#a8946a" /></At><At x={96} y={152} s={.6}><Palm c="#7cbf78" t="#a8946a" /></At></Ink>
    <path d="M-6 172Q100 158 210 170T406 166V270H-6Z" fill="#7cc26a" /><Sh d="M-6 200Q200 180 406 204V270H-6Z" o={.1} />
    <At x={20} y={206} s={1.05}><g><path d="M-5 0V-150H5V0Z" fill="#a86f42" /><path d="M-16 -140H16V-132H-16Z" fill="#a86f42" /></g></At><At x={384} y={206} s={1.05}><g><path d="M-5 0V-150H5V0Z" fill="#a86f42" /><path d="M-16 -140H16V-132H-16Z" fill="#a86f42" /></g></At>
    <path d="M20 62Q200 82 384 62" fill="none" strokeWidth="2.6" />
    {[[78, 68, '#4f86d6', '#ffb03a', 0], [140, 72, '#e0485e', '#fff', 1], [202, 73, '#ff9a3c', '#3a3048', 4], [264, 72, '#8a5fc0', '#ffe27a', 2], [326, 68, '#ff9cc2', '#e0315b', 3]].map(([x, y, c, c2, k], i) => <At key={i} x={x} y={y} s={1.04}><Cloth c={c} c2={c2} k={k} /></At>)}
    <Guy who="farmer" x={110} y={222} s={74} mood="talk" /><Guy who="lady" x={292} y={222} s={72} mood="happy" />
    <At x={202} y={222} s={1.1}><Basket /></At>
    {[[50, 212], [350, 214], [238, 200]].map(([x, y], i) => <At key={i} x={x} y={y}><Grass c="#a5d982" /></At>)}
  </S>,
  sirai: () => <S id="sirai" label="กระดานสีแผ่นใหญ่ ตัวละครแย่งกันยืนบนช่องสี คนใบ้ชูการ์ด 4 สี" sky={['#2c1f5e', '#5a3f98', '#b0588f']}>
    <Bunting x1={-10} x2={410} y={6} n={11} sag={9} />
    <path d="M-6 196H406V270H-6Z" fill="#8a5a78" /><Ln d="M-6 214H406M-6 240H406M70 196v18M210 196v18M340 196v18M140 214v26M280 214v26" c="#643c5c" />
    <path d="M60 200L74 40M286 200L272 40" strokeWidth="8" /><path d="M60 200L74 40M286 200L272 40" strokeWidth="4" stroke="#b0703c" />
    <path d="M36 34H310V180H36Z" fill="#17122b" /><g strokeWidth="1.2">{N(60, i => { const x = i % 10, y = Math.floor(i / 10); return <path key={i} d={`M${43 + x * 26} ${40 + y * 22.5}h24v20.5h-24z`} fill={PATCH[x]} />; })}</g>
    <g stroke="none">{N(60, i => { const y = Math.floor(i / 10); return y === 2 ? null : <path key={i} d={`M${43 + i % 10 * 26} ${40 + y * 22.5}h24v20.5h-24z`} fill={y < 2 ? '#fff' : '#120c26'} opacity={y < 2 ? (2 - y) * .3 : (y - 2) * .19} />; })}</g>
    <path d="M28 180H318V190H28Z" fill="#b0703c" /><Li d="M32 182H280V184.5H32Z" />
    <path d="M119 60h28v26h-28z" fill="none" stroke="#fff" strokeWidth="3" />
    <Guy c={8} hair="กะลาครอบ" hc={0} x={133} y={84} s={29} mood="happy" /><Guy c={2} hair="ดังโงะ" hc={4} x={185} y={107} s={29} mood="shock" /><Guy c={6} hair="แสกกลาง" hc={1} x={237} y={152} s={29} mood="idle" />
    <Guy c={4} hair="ยาวประบ่า" hc={1} hat="เบเร่ต์" fit="ผ้ากันเปื้อน" mouth="ยิ้มกว้าง" x={346} y={226} s={86} mood="talk" on={{ handL: <Ink w={2}><At x={-20} y={-18} r={-12}><path d="M-21 -30H21V30H-21Z" fill="#fff8e6" />{[['#ffe04a', -17, -26], ['#ff5ca0', 1, -26], ['#38d6d0', -17, 1], ['#9a5cf0', 1, 1]].map(([c, x, y]) => <path key={c} d={`M${x} ${y}h16v25h-16z`} fill={c} strokeWidth="1.4" />)}</At></Ink> }} />
    <Guy c={11} hair="หัวโล้น" x={76} y={230} s={58} mood="shock" />
    <Say x={318} y={78} w={108} h={27} t="เหลืองบับเบิ้ลบี!" fs={12.5} tail={2} /><Say x={88} y={136} w={58} h={24} t="สีไรวะ?" fs={12.5} tail={-2} />
    <At x={216} y={230} s={.95}><Palette /></At>
  </S>,
  insider: () => <S id="insider" label="มาสเตอร์สวมมงกุฎตอบคำถาม มีคนวงในแอบจุ๊ปาก" sky={['#1f5a52', '#2f7a68', '#4f9a7c']}>
    <Curtain w={70} h={214} c="#2f8a6c" /><g transform="translate(400 0) scale(-1 1)"><Curtain w={70} h={214} c="#2f8a6c" /></g>
    <At x={200} y={0}><Pendant l={16} c="#ffcf5a" beam={130} o={.24} /></At>
    <path d="M-6 180H406V270H-6Z" fill="#8a5a4a" /><Ln d="M-6 200H406M60 180v20M340 180v20" c="#653c34" />
    <Guy c={6} hair="กะลาครอบ" hc={0} fit="เสื้อลายขวาง" x={78} y={206} s={70} mood="talk" /><Guy c={13} hair="หัวโล้น" fit="เสื้อโค้ตนักสืบ" acc="หน้ากากโจร" eyes="ชำเลือง" mouth="ยิ้มมุมปาก" x={326} y={206} s={74} mood="still" on={{ handL: <Ink w={2}><path d="M0 -2V-12" strokeWidth="6.5" /><path d="M0 -2V-12" stroke="#a5a8b8" strokeWidth="3" /></Ink> }} />
    <Guy c={4} hair="แสกกลาง" hc={1} hat="มงกุฎ" fit="ผ้าคลุมฮีโร่" x={200} y={188} s={82} mood="idle" />
    <ellipse cx="200" cy="216" rx="118" ry="30" fill="#6b3a30" /><ellipse cx="200" cy="208" rx="118" ry="28" fill="#b8784a" /><Li d="M96 200Q120 184 176 181Q130 190 108 206Z" />
    <At x={200} y={208} s={.92}><g><path d="M-30 -8H30V26H-30Z" fill="#fff0d0" transform="translate(0 -12)" /><path d="M-20 -34H20V-6H-20Z" fill="#fffdf6" /><text textAnchor="middle" y="-15" fontSize="15" fontWeight="900" fill="#e0364e" stroke="none" fontFamily="Kanit,sans-serif">???</text><path d="M-30 -20L0 0L30 -20V14H-30Z" fill="#ffe2a8" /><path d="M-30 14L-6 -4M30 14L6 -4" fill="none" /><circle cy="2" r="7" fill="#e0364e" /></g></At>
    <Say x={74} y={86} w={92} h={26} t="มันกินได้ไหม?" fs={12.5} tail={1} /><Say x={252} y={72} w={40} h={24} t="ใช่!" fs={13} tail={-3} c="#8fe8b8" /><Say x={334} y={88} w={42} h={24} t="จุ๊ ๆ" fs={13} c="#d9c6ff" />
  </S>,
  niti: () => <S id="niti" label="หมอนิติถือกระดานผลตรวจ นักสืบส่องแว่นขยาย เงาฆาตกรแอบอยู่หลังม่าน" sky={['#2c2060', '#5a3f98', '#9a6fc4']}>
    <g fill="#fff" opacity=".05" stroke="none">{N(6, i => <path key={i} d={`M${i * 70} 0h35V180h-35z`} />)}</g><At x={200} y={76}><Win w={104} h={90} sky="#2b2f72" curt="#b8508a"><At x={18} y={-12} s={.5}><Moon r={24} /></At></Win></At>
    <Curtain w={66} h={186} c="#8a3f7c" /><g transform="translate(400 0) scale(-1 1)"><Curtain w={66} h={186} c="#8a3f7c" /></g><At x={200} y={0}><Pendant l={4} c="#ffcf5a" beam={150} o={.22} /></At>
    <path d="M-6 178H406V270H-6Z" fill="#7a4f7c" /><Ln d="M-6 202H406M60 178v24M300 178v24" c="#563458" /><ellipse cx="204" cy="210" rx="92" ry="16" fill="#e2ccff" opacity=".25" stroke="none" /><At x={204} y={208}><Chalk s={.95} /></At>
    <At x={52} y={182} s={.86}><Shade /></At><path d="M0 0H30Q36 96 20 184H0Z" fill="#8a3f7c" />
    <Guy c={0} hair="มวยข้าง" hc={1} fit="เสื้อกาวน์หมอ" acc="แว่นกลม" mouth="เฉย ๆ" x={118} y={206} s={88} mood="idle" on={{ hand: <Ink w={2}><g transform="translate(15 -16) rotate(8)"><path d="M-19 -26H19V24H-19Z" fill="#b8784a" /><path d="M-15 -20H15V20H-15Z" fill="#fffdf6" /><path d="M-7 -30H7V-22H-7Z" fill="#c5cbe0" /><path d="M-10 -11H-3V-5H-10ZM-10 0H-3V6H-10Z" fill="#fff" strokeWidth="1.5" /><path d="M-10 0H-3V6H-10Z" fill="#a06be8" strokeWidth="1.5" /><path d="M1 -8H11M1 3H11M-9 13H9" fill="none" strokeWidth="1.8" /></g></Ink> }} />
    <Guy c={3} hair="แสกข้าง" hc={1} hat="หมวกเฟดอร่า" fit="เสื้อโค้ตนักสืบ" eyes="ขึงขัง" x={296} y={208} s={90} f mood="think" on={{ hand: <g transform="scale(.8) translate(0 -14)"><Magnify /></g> }} />
    <At x={246} y={222}><Mark n="1" c="#ff7f8a" /></At><At x={160} y={224}><Mark n="2" c="#6fb7ff" /></At><Say x={300} y={62} w={78} h={26} t="ว่าไงหมอ?" fs={13} tail={-1} /><Say x={122} y={64} w={38} h={24} t="…" fs={18} />
    <Tape x1={336} y1={226} x2={410} y2={188} n={1} h={17} /><Tape x1={-10} y1={194} x2={74} y2={232} n={1} h={17} />
  </S>,
  kwai: () => <S id="kwai" label="สองคนตะโกนคำตอบแข่งกับนาฬิกา" sky={['#5a2fa8', '#a03fb8', '#ff6fa0']}>
    <path d="M250 -10L150 116H206L120 270H-6V-10Z" fill="#ffb03a" opacity=".9" strokeWidth="3" /><path d="M250 -10L150 116H206L120 270H160L262 98H204L296 -10Z" fill="#ffe27a" />
    <g stroke="#fff" strokeWidth="2.6" opacity=".55"><path d="M300 40h60M330 58h46M286 150h30M340 170h50M20 40h40M8 60h36M20 190h26" /></g>
    <path d="M-6 200Q200 186 406 200V270H-6Z" fill="#6a3a9c" />
    <Guy c={2} hair="ผมชี้โด่" hc={2} fit="เสื้อบอล" eyes="ขึงขัง" mouth="ตะโกน" x={78} y={220} s={86} mood="wave" /><Guy c={8} hair="หางม้าข้าง" hc={6} fit="สเวตเตอร์" eyes="ตาหยีแน่น" mouth="ตะโกน" x={322} y={220} s={86} mood="wave" f />
    <At x={200} y={112} s={1.3}><Watch /></At>
    <At x={200} y={214} s={.96}><g><path d="M-62 -17H62Q70 -17 70 -9V9Q70 17 62 17H-62Q-70 17 -70 9V-9Q-70 -17 -62 -17Z" fill="#ff4f86" /><path d="M-60 -12H60M-60 12H60" stroke="#fff" strokeWidth="1.6" strokeDasharray="5 5" /><path d="M-55 -7A17 17 0 0 0 -21 -7Z" fill="#5fb06a" /><path d="M-51 -7A13 13 0 0 0 -25 -7Z" fill="#ff8f9a" strokeWidth="1.4" /><path d="M-43 -2v2M-38 1v2M-33 -2v2" strokeWidth="1.8" /><text x="16" y="8" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fff" stroke={OL} strokeWidth="4" paintOrder="stroke" fontFamily="Kanit,sans-serif">ผลไม้</text></g></At>
    <Say x={62} y={70} w={74} h={28} t="มะม่วง!" fs={15} tail={1} r={-5} /><Say x={334} y={66} w={74} h={28} t="ทุเรียน!" fs={15} tail={-1} r={5} />
  </S>,
  dig: () => <S id="dig" label="สุสานกลางคืน นักขุดเจอสมบัติ อีกคนแอบขวาง" sky={['#2a2f68', '#4a4a92', '#7f78b4']}>
    <Stars p={[[30, 26], [96, 14], [150, 40], [210, 20], [370, 90], [386, 24]]} /><At x={304} y={52}><Moon r={28} /></At><g className="drift"><At x={254} y={66} s={.6}><Cloud c="#8a88c4" /></At></g>
    <Ink w={1.5} c="#3a3a80"><Hill d="M-6 154Q90 118 180 142T406 132V270H-6Z" c="#5f5fa6" />{[[120, 142], [156, 146], [236, 140], [352, 136]].map(([x, y], i) => <At key={i} x={x} y={y} s={.6}><Tomb c="#8a8cc4" k={i % 2} /></At>)}<At x={196} y={146} s={.8}><DeadTree t="#6a64a4" /></At></Ink><Haze c="#a59ad0" o={.14} w={400} />
    <At x={40} y={184} s={1.25}><DeadTree /></At>
    <path d="M-6 176Q120 160 230 174T406 168V270H-6Z" fill="#5f8a6c" /><path d="M120 270Q130 232 190 220T300 206Q330 204 350 210Q360 230 300 238T240 270Z" fill="#a8784e" /><Ln d="M170 246l10 -4M230 226l12 -2M206 256l10 -3M280 226l10 -3" />
    <At x={110} y={188} s={.95}><Tomb /></At><At x={372} y={190} s={1.05}><Tomb k={1} /></At><At x={206} y={184} s={.85}><Tomb /></At>
    <ellipse cx="292" cy="216" rx="46" ry="9" fill="#4a3444" /><At x={292} y={214} s={1.15}><Chest /></At>
    <Guy c={2} hair="รองทรงสั้น" hc={1} hat="หมวกโรบินฮู้ด" fit="เอี๊ยมยีนส์" mouth="ยิ้มกว้าง" x={216} y={224} s={72} mood="happy" on={{ hand: <g transform="rotate(20)">{ShovelP}</g> }} />
    <Guy c={13} hair="หัวโล้น" hat="หมวกไหมพรม" fit="ผ้าพันคอ" acc="หน้ากากโจร" eyes="ชำเลือง" mouth="ยิ้มมุมปาก" x={74} y={222} s={70} mood="idle" on={{ hand: LanternP }} />
    <Spk x={262} y={164} /><Spk x={326} y={168} s={1.2} />
  </S>,
  snake: () => <S id="snake" label="งูเลื้อยในคฤหาสน์ นักสืบกับแม่บ้านตกใจ" sky={['#2f6a5c', '#3f8068', '#5a9a74']}>
    <g fill="#35745f" strokeWidth="0">{N(10, i => <path key={i} d={`M${i * 42} 0h20V170h-20z`} opacity=".7" />)}</g>
    <At x={92} y={72}><Frame w={58} h={74} bg="#6fa8c9"><g strokeWidth="1.8"><path d="M-22 37C-22 10 22 10 22 37Z" fill="#30489a" /><path d="M0 -20C12 -20 15 -8 15 2C15 14 8 20 0 20C-8 20 -15 14 -15 2C-15 -8 -12 -20 0 -20Z" fill="#ffe17d" /><path d="M-15 -4Q-14 -22 0 -22Q14 -22 15 -4Q0 -14 -15 -4Z" fill="#6b4a30" /><path d="M-5 0v3M5 0v3M-4 9q4 3 8 0" /></g></Frame></At>
    <At x={200} y={64}><Frame w={62} h={82} bg="#8a2f45"><g strokeWidth="1.8"><path d="M-24 41C-24 14 24 14 24 41Z" fill="#4a4060" /><path d="M0 -20C13 -20 16 -8 16 3C16 15 9 22 0 22C-9 22 -16 15 -16 3C-16 -8 -13 -20 0 -20Z" fill="#d9dce8" /><path d="M-8 -2l5 5m0 -5l-5 5M3 -2l5 5m0 -5l-5 5M-5 13q5 -4 10 0" /></g></Frame></At>
    <At x={308} y={72}><Frame w={58} h={74} bg="#b98cff"><g strokeWidth="1.8"><path d="M-22 37C-22 10 22 10 22 37Z" fill="#e0485e" /><path d="M0 -18C12 -18 15 -6 15 4C15 14 8 20 0 20C-8 20 -15 14 -15 4C-15 -6 -12 -18 0 -18Z" fill="#ffb3c4" /><path d="M-16 6Q-20 -22 0 -24Q20 -22 16 6Q12 -8 0 -10Q-12 -8 -16 6Z" fill="#8a4a2a" /><path d="M-5 2v3M5 2v3M-4 11q4 3 8 0" /></g></Frame></At>
    <At x={148} y={100} s={.8}><Candle /></At><At x={254} y={100} s={.8}><Candle /></At>
    <path d="M-6 160H406V172H-6Z" fill="#c98f4e" /><path d="M-6 172H406V270H-6Z" fill="#8a4f3c" /><path d="M40 190H360L400 270H0Z" fill="#a8364e" /><path d="M54 196H346L378 270H22Z" fill="none" stroke="#ffcf5a" strokeWidth="2.2" />
    <Guy who="spy" x={92} y={218} s={78} mood="think" /><Guy c={1} hair="มวยกลางหัว" hc={0} fit="ผ้ากันเปื้อน" x={322} y={218} s={74} mood="shock" f />
    <At x={204} y={214} s={1.35}><g><Drop rx={56} ry={5} y={5} /><SnakeP /></g></At>
    <Say x={252} y={142} w={60} h={26} t="กรี๊ด!!" fs={14} tail={3} />
  </S>,
  yadong: () => <S id="yadong" label="คาวบอยดวลไพ่ในซาลูน จับโกหกกัน" sky={['#8a4f36', '#b8703f', '#e0a05a']}>
    <g stroke="#7a4430" strokeWidth="1.6" opacity=".7">{N(7, i => <path key={i} d={`M0 ${20 + i * 24}H400`} />)}</g>
    <At x={58} y={70} s={.92}><Win sky="#ffb86a" frame="#6b3f2a" curt={0}><At x={-14} y={2} s={.7}><Sun r={16} /></At><path d="M-42 20L-20 4H0L8 20H42V37H-42Z" fill="#c96a4a" strokeWidth="1.8" /><At x={24} y={37} s={.6}><Cactus /></At></Win></At>
    <At x={286} y={62}><g><path d="M-86 0H112V8H-86Z" fill="#7a4a30" />{[['#6fb36a', -72], ['#e0a05a', -52], ['#c9586c', -32], ['#6aa8d8', -12], ['#e0a05a', 40], ['#6fb36a', 60], ['#b98cff', 80], ['#c9586c', 100]].map(([c, x], i) => <At key={i} x={x} y={0} s={.95}><Bottle c={c} h={32 + (i % 3) * 5} /></At>)}</g></At>
    <At x={150} y={52} r={-3}><g><path d="M-20 -28H20V30H-20Z" fill="#f3dcb0" /><text y="-16" textAnchor="middle" fontSize="7.4" fontWeight="900" fill={OL} stroke="none" fontFamily="sans-serif">WANTED</text><path d="M-12 -11H12V13H-12Z" fill="#c9a878" strokeWidth="1.6" /><path d="M-9 13C-9 -4 9 -4 9 13Z" fill="#6b4a3a" strokeWidth="1.6" /><path d="M-11 -2H11Q6 -10 0 -9Q-6 -10 -11 -2Z" fill="#3a2f40" strokeWidth="1.4" /><text y="25" textAnchor="middle" fontSize="9" fontWeight="900" fill="#c0364e" stroke="none" fontFamily="sans-serif">฿500</text></g></At>
    <path d="M-6 176H406V270H-6Z" fill="#96593a" />
    <Guy c={12} hair="หัวโล้น" hat="หมวกคาวบอย" fit="ผ้าพันคอ" mouth="หนวดเฟิ้ม" eyes="ชำเลือง" x={96} y={210} s={86} mood="idle" /><Guy c={4} hair="หางม้า" hc={5} hat="หมวกคาวบอย" fit="ชุดคาวบอย" eyes="ขึงขัง" mouth="ตะโกน" x={306} y={210} s={84} mood="talk" f />
    <At x={200} y={222}><Felt rx={196} ry={44} c="#3f9a62" /></At>
    <At x={92} y={204}>{[-1, 0, 1].map(i => <At key={i} x={i * 15} y={Math.abs(i) * 3} r={i * 14} s={.8}><Card back c="#8a4a2f" /></At>)}</At><At x={304} y={206}>{[-.5, .5].map(i => <At key={i} x={i * 20} r={i * 16} s={.8}><Card back c="#8a4a2f" /></At>)}</At>
    <At x={200} y={206} r={-6} s={.86}><Card r="K" s="S" /></At>
    <g strokeWidth="1.8">{[150, 168, 236].map((x, i) => <g key={x} transform={`translate(${x} 212)`}><path d="M-6 -14H6L4.4 0H-4.4Z" fill="#fff" fillOpacity=".7" /><path d="M-5 -8H5L4.4 0H-4.4Z" fill={i ? '#e09a3a' : '#c9743a'} /></g>)}</g>
    <Say x={238} y={104} w={76} h={30} t="โกหก!!" fs={18} tail={3} c="#fff" tc="#e0364e" r={-4} />
  </S>,
  quiz: () => <S id="quiz" label="เวทีเกมโชว์ สามคนแย่งกดตอบ" sky={['#3f2f9c', '#6a45c0', '#b05fd0']}>
    {[60, 200, 340].map((x, i) => <Beam key={i} x={x} y={-10} w1={14} w2={76} h={230} r={(i - 1) * -8} o={.2} />)}
    <path d="M110 18H290Q300 18 300 28V108Q300 118 290 118H110Q100 118 100 108V28Q100 18 110 18Z" fill="#ff6fa8" /><path d="M112 28H288V108H112Z" fill="#2f2a5c" />
    <text x="152" y="87" textAnchor="middle" fontSize="54" fontWeight="900" fill="#ffd34d" stroke={OL} strokeWidth="7" paintOrder="stroke" fontFamily="Kanit,sans-serif">?</text>
    <g strokeWidth="1.8">{[['#ff5f6d', 0, 'ก'], ['#4f9bff', 1, 'ข'], ['#ffb03a', 2, 'ค'], ['#3fc08a', 3, 'ง']].map(([c, i, t]) => <g key={i} transform={`translate(${188 + (i % 2) * 48} ${42 + Math.floor(i / 2) * 30})`}><path d="M0 0H42V22H0Z" fill={c} /><circle cx="10" cy="11" r="6.4" fill="#fff" strokeWidth="1.3" /><text x="10" y="14.4" textAnchor="middle" fontSize="9" fontWeight="900" fill={OL} stroke="none" fontFamily="Kanit,sans-serif">{t}</text><path d="M21 11h14" stroke="#fff" strokeWidth="3" /></g>)}</g>
    <Bulbs x1={106} x2={294} y={22} n={14} /><Bulbs x1={106} x2={294} y={113} n={14} />
    <At x={48} y={64} s={1.05}><Bolt /></At><At x={352} y={64} s={1.05} f><Bolt /></At>
    <path d="M-6 196Q200 178 406 196V270H-6Z" fill="#5a3aa0" /><Ln d="M-6 200Q200 182 406 200" c="#ffd34d" w={3} />
    <Guy c={6} hair="กะลาครอบ" hc={0} acc="แว่นกลม" x={88} y={196} s={72} mood="think" /><Guy c={4} hair="ควิฟ" hc={5} mouth="ยิ้มกว้าง" x={200} y={190} s={76} mood="happy" /><Guy c={1} hair="แกละ" hc={2} x={312} y={196} s={72} mood="shock" />
    <At x={88} y={228} s={.98}><Podium c="#ff5f6d" t="1200" w={66} /></At><At x={200} y={226} s={1.05}><Podium c="#4f9bff" t="2750" w={70} /></At><At x={312} y={228} s={.98}><Podium c="#3fc08a" t="900" w={66} /></At>
    {[88, 200, 312].map(x => <path key={x} d={`M${x - 11} 176a11 7 0 0 1 22 0z`} fill="#ff4d5e" />)}
  </S>,
  pics: () => <S id="pics" label="แกลเลอรีภาพ คนดูจับพิรุธภาพที่แปลก" sky={['#8a2f4a', '#a83f58', '#c95f6a']}>
    <g fill="#96364e" stroke="none">{N(10, i => <path key={i} d={`M${i * 42} 0h20V176h-20z`} opacity=".8" />)}</g>
    {[80, 200, 320].map((x, i) => <Beam key={i} x={x} y={-6} w1={10} w2={52} h={170} o={.22} />)}
    <At x={78} y={82}><Frame w={76} h={86} bg="#a9e0ff"><Scape w={76} h={86} /></Frame></At><At x={200} y={78}><Frame w={84} h={96} bg="#ffd9b0"><At x={0} y={14} s={1.1}><CatHead /></At></Frame></At><At x={322} y={82}><Frame w={76} h={86} bg="#c9b8f0"><text textAnchor="middle" y="20" fontSize="56" fontWeight="900" fill="#ffd34d" stroke={OL} strokeWidth="7" paintOrder="stroke" fontFamily="Kanit,sans-serif">?</text></Frame></At>
    <path d="M-6 172H406V182H-6Z" fill="#e3a63e" /><path d="M-6 182H406V270H-6Z" fill="#8a4f3c" /><Ln d="M-6 206H406M80 182v24M210 182v24M330 182v24" c="#653428" />
    <Guy c={8} hair="ดังโงะ" hc={0} fit="ชุดนักเรียน" x={110} y={222} s={70} mood="think" /><Guy c={2} hair="เสยหลัง" hc={0} fit="สูทผูกไท" acc="แว่นข้างเดียว" x={276} y={222} s={74} mood="talk" />
    <path d="M150 226V192M236 226V192M150 196Q193 224 236 196" fill="none" strokeWidth="6" /><path d="M150 226V194M236 226V194" stroke="#ffcf5a" strokeWidth="2.6" /><path d="M150 196Q193 224 236 196" fill="none" stroke="#e0364e" strokeWidth="2.8" />
  </S>,
  pokdeng: () => <S id="pokdeng" label="วงป๊อกเด้งใต้โคมไฟ เจ้ามือกับลูกค้าลุ้นไพ่" sky={['#7a3448', '#a84a4a', '#e0885a']}>
    <Bunting x1={-8} x2={408} y={6} n={9} sag={12} lantern />
    <Ink w={1.5} c="#8a3f48"><At x={56} y={150} s={1.05}><House c="#d98a6a" r="#b85a50" /></At><At x={350} y={150} s={1.05} f><House c="#d98a6a" r="#b85a50" /></At><At x={118} y={150} s={.9}><Palm c="#c9785c" t="#a85a50" /></At></Ink><path d="M-6 148H406V270H-6Z" fill="#9a5a4a" />
    <Guy who="farmer" x={72} y={194} s={78} mood="happy" /><Guy who="lady" x={200} y={174} s={78} mood="idle" /><Guy c={9} hair="รองทรงสั้น" hc={0} fit="เสื้อฮาวาย" mouth="ฟันหลอ" x={328} y={194} s={78} mood="shock" />
    <At x={200} y={200}><Felt rx={206} ry={56} /></At>
    <At x={186} y={196} r={-9}><Card r="4" s="H" /></At><At x={220} y={196} r={8}><Card r="5" s="H" /></At>
    <At x={92} y={192} r={-20} s={.86}><Card back /></At><At x={116} y={196} r={-6} s={.86}><Card back /></At><At x={292} y={196} r={8} s={.86}><Card back /></At><At x={316} y={192} r={22} s={.86}><Card back /></At>
    <At x={146} y={222}><Stack n={3} /></At><At x={262} y={224}><Stack n={4} c="#4f86d6" /></At><At x={246} y={212} s={.9}><CoinP /></At>
    <At x={200} y={148}><g className="bob"><path d="M-50 -12H50L42 0L50 12H-50L-42 0Z" fill="#e0364e" /><text y="6" textAnchor="middle" fontSize="17" fontWeight="900" fill="#ffe27a" stroke={OL} strokeWidth="3.4" paintOrder="stroke" fontFamily="Kanit,sans-serif">ป๊อก 9!</text></g></At>
  </S>,
  poker: () => <S id="poker" label="โต๊ะโป๊กเกอร์ในคาสิโน ไพ่รอยัลฟลัช" sky={['#22357a', '#3a4fa0', '#6a6ac0']}>
    <g fill="#2f4590" stroke="none">{N(6, i => <path key={i} d={`M${i * 72 + 8} 160V60Q${i * 72 + 32} 20 ${i * 72 + 56} 60V160Z`} />)}</g>
    <Curtain w={52} h={190} c="#a8364e" /><g transform="translate(400 0) scale(-1 1)"><Curtain w={52} h={190} c="#a8364e" /></g>
    <At x={200} y={0}><Pendant l={8} c="#ffcf5a" beam={150} o={.22} /></At><path d="M-6 158H406V270H-6Z" fill="#5a3a7c" />
    <Guy c={13} hair="หัวโล้น" hat="หมวกเฟดอร่า" fit="สูทผูกไท" acc="แว่นดำ" x={78} y={196} s={80} mood="still" /><Guy c={11} hair="ยาวลอน" hc={5} fit="ชุดเจ้าหญิง" eyes="ขนตางอน" x={322} y={196} s={80} mood="happy" /><Guy c={0} hair="เสยหลัง" hc={0} fit="ทักซิโด้" x={200} y={176} s={78} mood="idle" />
    <At x={200} y={202}><Felt rx={206} ry={58} c="#2f7ab0" rim="#7a4a30" /></At>
    {['10', 'J', 'Q', 'K', 'A'].map((r, i) => <At key={r} x={200 + (i - 2) * 35} y={196 + Math.abs(i - 2) * 1.5} r={(i - 2) * 3} s={.92}><Card r={r} s="S" /></At>)}
    <At x={84} y={204}><Stack n={5} /></At><At x={64} y={212}><Stack n={3} c="#3fa56a" /></At><At x={316} y={206}><Stack n={4} c="#8a5fc0" /></At><At x={338} y={212}><Stack n={2} c="#ffb03a" /></At>
    <Spk x={128} y={150} /><Spk x={274} y={148} s={1.2} />
  </S>,
};
export default COVERS;
