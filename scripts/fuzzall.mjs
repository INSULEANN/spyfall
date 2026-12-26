// เทสสุ่มทุกเกม: สร้างรอบ แล้วปล่อยให้หมดเวลา/บังคับข้ามตาไปเรื่อย ๆ ดูว่าเกมจบได้ ไม่พัง ไม่ค้าง
// ข้อมูลผ่าน "จำลอง Firebase" ทุกก้าว (ค่าว่าง/อาร์เรย์ว่าง/null หายไป) เหมือนของจริง
// เร่ง: ใส่ชื่อเกมกับ ส่วนที่/จำนวนส่วน แล้วรันพร้อมกันหลายหน้าต่าง เช่น node scripts/.fuzz.out.mjs สีไรวะ 1/3
// รัน: npx esbuild scripts/fuzzall.mjs --bundle --platform=node --format=esm --alias:firebase/database=./scripts/fbstub.js --loader:.css=empty --outfile=scripts/.fuzz.out.mjs && node scripts/.fuzz.out.mjs
import * as dig from '../src/dig.jsx';
import * as tam from '../src/tam.jsx';
import * as boom from '../src/boom.jsx';
import * as deal from '../src/deal.jsx';
import * as cp from '../src/checkpoint.jsx';
import * as clue from '../src/clue.jsx';
import * as uc from '../src/undercover.jsx';
import * as ins from '../src/insider.jsx';
import * as sn from '../src/snake.jsx';
import * as pic from '../src/pics.jsx';
import * as tk from '../src/taak.jsx';
import * as nt from '../src/niti.jsx';
import { RED, BLUE, MAIN, EXTRA, boardOf, HAS_SHAPE } from '../src/niti/cards.jsx';
import * as hu from '../src/sirai.jsx';
import { COLS as HC, ROWS as HR, CELLS as HN, COLORS as HX, LAB as HL, dist as hd } from '../src/sirai/colors.js';
import * as yd from '../src/yadong.jsx';

const fb = v => { // จำลองการเก็บใน Firebase
  if (v === null || v === undefined) return undefined;
  if (Array.isArray(v)) { const a = v.map(fb); if (a.every(x => x === undefined)) return undefined; return a.map(x => x === undefined ? null : x); }
  if (typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { const y = fb(x); if (y !== undefined) o[k] = y; } return Object.keys(o).length ? o : undefined; }
  if (typeof v === 'number' && !Number.isFinite(v)) return undefined;
  return v;
};
const W = (prep, f) => (c, n) => { prep(c); return f(c, n); };
const rnd = a => a[Math.floor(Math.random() * a.length)], ri = n => Math.floor(Math.random() * n);
// บอทสุ่มกด (เกมที่ต้องมีคนเล่นถึงจะจบ) — คืนรายการฟังก์ชัน (c, now) => cur|undefined
const UC_ACTS = ids => [(c, n) => (uc.ucNorm(c.round), uc.ucDoneSpeaking(c, rnd(ids), n, true)), (c, n) => (uc.ucNorm(c.round), uc.ucVote(c, rnd(ids), rnd(ids), n))];
const CLUE_ACTS = ids => [(c, n) => clue.clueApply(c, x => clue.giveClue(x, rnd(ids), 'ทดสอบ', 1 + ri(3), n)), (c, n) => clue.clueApply(c, x => clue.guessCard(x, rnd(ids), ri(25), n)), (c, n) => clue.clueApply(c, x => clue.endTurn(x, rnd(ids), n))];
// ของจริงทุกเครื่องเรียก tick เมื่อถึงเวลา → ถึงเวลาแล้วต้องให้ tick มาก่อนการกดของบอท
const TK_ACTS = ids => [(c, n) => (tk.tkFix(c.round), tk.tkPick(c, rnd(ids), ri(2), n)), (c, n) => (tk.tkFix(c.round), tk.tkMove(c, rnd(ids), rnd(ids), rnd(ids), rnd(ids), n)), (c, n) => (tk.tkFix(c.round), tk.tkReady(c, rnd(ids), true, n))].map(f => (c, n) => (tk.tkDue({ ...c, round: tk.tkFix(c.round) }, n) ? tk.tkTick(c, n) : f(c, n)));
// นิติฯ: บอทสุ่มกด + คนออกกลางเกม + ตรวจกฎทุกก้าว (คำตอบเดียวจากไพ่ฆาตกร, ความลับ, ผลชนะ)
function ntCheck(c) {
  const r = c.round, A = Object.values(r.hands).flatMap(h => h.r), B = Object.values(r.hands).flatMap(h => h.b), fail = m => { throw new Error('นิติ: ' + m); };
  if (new Set(A).size !== A.length || new Set(B).size !== B.length || A.length !== Object.keys(r.hands).length * 4 || B.length !== A.length) fail('ไพ่ซ้ำหรือไม่ครบ');
  const n = k => Object.values(r.roles).filter(x => x === k).length; if (n('sci') !== 1 || n('killer') !== 1 || n('wit') > 1 || n('aid') > 2) fail('จำนวนบทบาทผิด');
  if (r.phase !== 'pick' && (!r.ans || r.ans.who !== r.killer || !r.hands[r.killer].r.includes(r.ans.r) || !r.hands[r.killer].b.includes(r.ans.b))) fail('คำตอบไม่ใช่ไพ่ของฆาตกร');
  for (const id of Object.keys(r.roles)) { const s = nt.ntSecret(r, id), k = r.roles[id]; if (r.phase === 'hunt') { if (s.wit || s.aid) fail('บอกตัวพยานตอนชี้ตัว'); continue; } if (s.ans && !['sci', 'killer', 'aid'].includes(k)) fail('ไพ่จริงรั่ว'); if (s.killer && k === 'inv') fail('ฆาตกรรั่ว'); if (k === 'killer' && JSON.stringify(Object.keys(s)) !== '["role","ans","killer"]') fail('ฆาตกรรู้เกิน'); }
  if (c.status !== 'result') return; const team = Object.keys(r.roles).filter(id => ['inv', 'wit'].includes(r.roles[id]));
  const right = team.filter(id => { const v = r.votes?.[id]; return v && v.t === r.killer && v.r === r.ans.r && v.b === r.ans.b; }).length; const w = c.result.winner; NT_WIN[w] = (NT_WIN[w] || 0) + 1;
  const H = c.result.hunt; if (H) NT_WIN[H.hit ? 'พลิก' : 'ชี้พลาด'] = (NT_WIN[H.hit ? 'พลิก' : 'ชี้พลาด'] || 0) + 1; if (H && (right < c.result.need || !!H.hit !== (r.roles[H.t] === 'wit'))) fail('ชี้ตัวพยานผิดกฎ');
  if (w !== 'void' && (w === 'team') !== (right >= c.result.need && !H?.hit)) fail('ผลชนะผิด');
  Object.entries(c.result.points).forEach(([id, p]) => { const k = r.roles[id], good = ['sci', 'inv', 'wit'].includes(k), bad = ['killer', 'aid'].includes(k); if ((p > 0) !== ((w === 'team' && good) || (w === 'killer' && bad))) fail('แต้มผิดฝั่ง'); });
}
const NT_WIN = {};
const NT_ACTS = ids => { const live = c => ids.filter(id => c.players[id]); const h = (c, id) => c.round.hands[id];
  const F = [(c, n) => { const k = c.round.killer; return nt.ntPick(c, rnd(ids), rnd(h(c, k).r), rnd(h(c, k).b), n); }, c => nt.ntMark(c, rnd(ids), ri(c.round.boards.length), ri(7)), c => nt.ntMark(c, c.round.sci, ri(c.round.boards.length), ri(6)), (c, n) => nt.ntSend(c, c.round.sci, n), (c, n) => nt.ntReady(c, rnd(live(c)), Math.random() < .8, n),
    (c, n) => { const t = rnd(ids); return nt.ntVote(c, rnd(ids), t, rnd(h(c, t).r), rnd(h(c, t).b), n); }, (c, n) => { const a = c.round.ans; return a && nt.ntVote(c, rnd(ids), a.who, a.r, Math.random() < .3 ? a.b : rnd(h(c, a.who).b), n); },
    (c, n) => nt.ntHunt(c, rnd(ids), rnd(ids), n), (c, n) => nt.ntHunt(c, c.round.killer, rnd(ids), n),
    c => { if (Math.random() > .06 || live(c).length < 2) return; delete c.players[rnd(live(c))]; return c; }, c => { if (Math.random() > .1) return; const p = c.players[rnd(live(c))]; p.online = !p.online; return c; }];
  return F.map(f => (c, n) => { nt.ntFix(c.round); const o = nt.ntDue(c, n - 60000) ? nt.ntTick(c, n) : f(c, n); if (o) ntCheck(o); return o; }); };
{ const all = [...RED, ...BLUE], names = all.map(x => x.n); if (new Set(names).size !== names.length || RED.length < 96 || BLUE.length < 72 || all.some(x => !x.c || !HAS_SHAPE(x.s))) throw new Error('คลังไพ่นิติฯ ซ้ำ/ไม่ครบ/ไม่มีภาพ: ' + names.filter((x, i) => names.indexOf(x) !== i) + all.filter(x => !HAS_SHAPE(x.s)).map(x => x.n)); if ([...Array(MAIN.length * 3).keys(), ...EXTRA.map((_, i) => 100 + i)].some(b => new Set(boardOf(b).o).size !== 6)) throw new Error('กระดานนิติฯ ไม่ครบ 6 ช่อง'); console.log(`คลังนิติฯ: แดง ${RED.length} น้ำเงิน ${BLUE.length} กระดาน ${MAIN.length * 3 + EXTRA.length}`); }
// ไพ่เนียนซาลูน: ใครก็จับได้ บอกอะไรก็ได้ โดนจับ = ดื่ม + ไพ่กลับเข้ามือ
const YD_SEEN = {};
const ydBad = m => { throw new Error('ซาลูน: ' + m); }, seen = k => { YD_SEEN[k] = (YD_SEEN[k] || 0) + 1; };
const ydNext = (c, n) => { const r = c.round, s = r.phase === 'shot' && r.shot, h = s && s.lie && !r.out[s.by] ? r.hands[s.by].length : -1, d = r.deal, o = yd.ydTick(c, n);
  if (o && h >= 0 && !s.ko) { if (r.hands[s.by].length !== h + s.cards.length || r.deal !== d) ydBad('ไพ่ไม่กลับเข้ามือ'); seen('ไพ่กลับมือ'); }
  if (o && s && s.redeal && c.status === 'playing' && r.deal !== d + 1) ydBad('หมดมือแล้วไม่แจกใหม่'); return o; };
const YD_ACTS = ids => [
  (c, n) => { const r = c.round, h = r.hands[r.turn].length; return yd.ydPlay(c, r.turn, [0, 1, 2].slice(0, 1 + ri(Math.min(3, h))), ri(4), n); },
  (c, n) => { const r = c.round, p = r.lastPlay, me = rnd(ids); if (Math.random() < .5 || !p) return; const next = r.turn === me, o = yd.ydCall(c, me, p.at, n);
    if (o) { if (me === p.by) ydBad('จับตัวเอง'); const s = r.shot; if (s.lie !== p.cards.some(k => k !== p.claim && k !== yd.WILD) || s.who !== (s.lie ? p.by : me)) ydBad('คนดื่มผิด'); seen(next ? 'คนถัดไปจับ' : 'คนอื่นจับ'); } return o; },
  (c, n) => { if (Math.random() > .01) return; const id = rnd(ids); if (!c.players[id]) return; delete c.players[id]; return yd.kickYd(c, id, n); },
].map(f => c => { yd.fix(c.round); const n = c.round.at + ri(c.round.until - c.round.at + 3000); if (n >= c.round.until) return ydNext(c, n); if (c.round.phase === 'last') seen('ช่วงหมดมือ'); const o = f(c, n), r = c.round;
  if (o && c.status === 'playing') { if (r.phase !== 'shot' && r.out[r.turn]) ydBad('ตาของคนที่ออกแล้ว'); if (r.phase === 'play' && !r.hands[r.turn].length) ydBad('ถึงตาแต่ไม่มีไพ่'); } return o; });
// สีไรวะ: ช่องไม่ซ้ำ จำนวนหมาก คะแนน 3/2/1 (คิดซ้ำอีกวิธี ด้วยการไล่ช่องรอบคำตอบ) รวมช่องเฉลยติดขอบ • สุ่มวิธีวาง/ความเร็ว/เป้า • คนออก/หลุดกลางเกม
const HU_SEEN = {}, huBad = m => { throw new Error('สีไรวะ: ' + m); }, huSee = k => { HU_SEEN[k] = (HU_SEEN[k] || 0) + 1; };
{ const near = (c, d) => { const o = []; for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++) { const r = Math.floor(c / HC) + y, k = c % HC + x; if (r >= 0 && k >= 0 && r < HR && k < HC) o.push(r * HC + k); } return o; };
  for (let t = 0; t < HN; t++) for (let c = 0; c < HN; c++) { const want = c === t ? 3 : near(t, 1).includes(c) ? 2 : near(t, 2).includes(c) ? 1 : 0; if (hu.ptsOf(c, t) !== want) huBad(`คะแนนช่อง ${c} เฉลย ${t}`); }
  if (near(0, 1).length !== 4 || near(HN - 1, 2).length !== 9 || hu.ptsOf(HC, HC - 1) !== 0) huBad('ขอบกระดาน'); if (new Set(HX).size !== HN) huBad('สีซ้ำ');
  for (let i = 0; i < 3000; i++) { const u = Array.from({ length: 40 }, () => ri(HN)), k = hu.makeCard(u); if (new Set(k).size !== 4 || k.some(c => u.includes(c) || c < 0 || c >= HN)) huBad('การ์ด'); if (k.some((a, x) => k.some((b, y) => x < y && hd(HL[a], HL[b]) < .15))) huBad('สีบนการ์ดใกล้กันไป'); }
  ['C7', 'สีช่อง c 12', 'ช่อง ก L-3', 'D๕'].forEach(w => hu.clueBad(w) || huBad('พิกัดหลุด ' + w)); ['สีเหลืองบับเบิ้ลบี', 'PS5', 'iPhone 15', 'Pepsi 7'].forEach(w => hu.clueBad(w) && huBad('ห้ามเกิน ' + w)); }
function huCheck(c, b) {
  const r = hu.huFix(c.round), all = [...Object.values(r.t1), ...Object.values(r.t2)]; if (new Set(all).size !== all.length) huBad('สองตัวช่องเดียวกัน'); if (all.some(x => !Number.isInteger(x) || x < 0 || x >= HN)) huBad('ช่องนอกกระดาน');
  // ท้าชิง: ปิดสวิตช์ = ไม่มีดวลเลย • 1 คนอยู่ได้ดวลเดียว • สิทธิ์ไม่เกิน 1 • ช่องที่ล็อกไม่ถูกท้าซ้ำ • ช่วงวางไม่จบทั้งที่ยังค้าง • หมากไม่หาย
  const D = Object.values(r.duels), E = Object.keys(r.evict); if (!r.duelOn && (D.length || E.length || Object.keys(r.dared).length)) huBad('ปิดสวิตช์แต่ท้าได้'); if (!hu.slotOf(r) && c.status === 'playing' && (D.length || E.length)) huBad('จบช่วงทั้งที่ดวลค้าง');
  const inD = D.flatMap(d => [d.by, d.own]); if (new Set(inD).size !== inD.length || E.some(id => inD.includes(id))) huBad('คนเดียวหลายดวล'); if (r.mode === 'turn' && D.length > 1) huBad('วางทีละคนแต่ดวลซ้อน');
  D.forEach(d => { if (!r.order.includes(d.by) || !r.order.includes(d.own)) huBad('ดวลกับคนที่ออก'); if (r[d.ok][d.own] !== d.cell) huBad('เจ้าของหายจากช่องระหว่างดวล'); if (r[hu.slotOf(r)][d.by] != null) huBad('คนท้าวางไปแล้ว'); if (r.locked['c' + d.cell]) huBad('ท้าช่องที่ล็อก'); if (!r.dared[d.by]) huBad('ไม่หักสิทธิ์'); });
  E.forEach(id => { if (r[r.evict[id].k][id] != null) huBad('ย้ายแล้วยังค้าง'); }); if (r.no === b.round.no) Object.keys(b.round.dared || {}).forEach(id => { if (!r.dared[id]) huBad('สิทธิ์คืนมาเอง'); });
  if (r.no === b.round.no && c.status === 'playing') ['t1', 't2'].forEach(k => Object.keys(b.round[k] || {}).forEach(id => { if (r.order.includes(id) && r[k][id] == null && r.evict[id]?.k !== k) huBad('หมากหาย ' + k); }));
  if (r.t1[r.giver] != null || r.t2[r.giver] != null) huBad('คนใบ้วางหมาก'); if ([...Object.keys(r.t1), ...Object.keys(r.t2)].some(id => !r.order.includes(id))) huBad('หมากของคนที่ออกแล้ว');
  if (['pick', 'clue1'].includes(r.phase) && all.length || ['place1', 'clue2'].includes(r.phase) && Object.keys(r.t2).length) huBad('หมากมาก่อนเวลา'); if (r.phase !== 'pick' && r.phase !== 'done' && !r.card.includes(r.target)) huBad('คำตอบไม่อยู่บนการ์ด');
  if (r.phase === 'reveal' && b.round.phase === 'place2') { let n = 0; const T = r.target, tr = Math.floor(T / HC), tc = T % HC; huSee('เฉลย'); if (!tr || !tc || tr === HR - 1 || tc === HC - 1) huSee('เฉลยติดขอบ');
    r.order.forEach(id => { if (id === r.giver) return; let p = 0; [r.t1[id], r.t2[id]].forEach(x => { if (x == null) return; const y = Math.abs(Math.floor(x / HC) - tr), z = Math.abs(x % HC - tc); if (y + z === 0) p += 3; else if (y < 2 && z < 2) p += 2; else if (y < 3 && z < 3) p += 1; if (y < 2 && z < 2) n++; }); if (r.gain[id] !== p) huBad('คะแนนคนทาย'); if (r.pts[id] !== (b.round.pts?.[id] || 0) + p) huBad('แต้มสะสม'); });
    if (r.order.includes(r.giver) && r.gain[r.giver] !== n) huBad('คะแนนคนใบ้'); }
  if (b.round.phase === 'reveal' && c.status === 'playing' && r.phase === 'pick' && Object.values(b.round.pts || {}).some(p => p >= r.goal) && b.round.order.every(id => r.order.includes(id))) huBad('ถึงเป้าแล้วไม่จบ');
  if (c.status === 'result') { const top = Math.max(0, ...r.order.map(id => r.pts[id] || 0)); r.order.forEach(id => { if ((c.result.points[id] > 0) !== (top > 0 && r.pts[id] === top)) huBad('ผู้ชนะผิด'); }); huSee(c.result.win.length > 1 ? 'ชนะร่วม' : 'จบ ' + r.mode); }
}
const huMake = (ids, s, n, t) => hu.makeHuRound(ids, { mode: rnd(['fast', 'turn']), goal: rnd([15, 15, 15, 25, 25, 50]), speed: rnd(Object.keys(hu.SPEED)), duel: Math.random() < .65 }, n, t);
const huRun = f => (c, n) => { const b = JSON.parse(JSON.stringify(c)); hu.huFix(c.round); const o = f(c, n); if (o) { huCheck(o, b); if (Object.values(o.round.duels).some(d => n >= d.until) || Object.values(o.round.evict).some(e => n >= e.until)) huBad('ดวลเลยเวลาแล้วไม่ปิด'); huFate(o, b); } return o; };
function huFate(o, b) { if (o.round.no !== b.round.no) return; Object.values(b.round.duels || {}).forEach(d => { const e = o.round.duels['c' + d.cell]; if (d.st === 'play' && e?.st === 'show') { huSee('ดวล ' + d.game + (e.win === d.by ? ' คนท้าชนะ' : ' เจ้าของอยู่')); if (e.win !== hu.duelWin({ ...d, m: d.m || {} })) huBad('ผลดวลผิด'); }
  if (d.st === 'show' && !e && o.round.order.includes(d.by) && o.round.order.includes(d.own)) { const w = o.round.t1[d.by] === d.cell || o.round.t2[d.by] === d.cell; if (w !== (d.win === d.by)) huBad('ผลดวลไม่ตรงกับช่อง'); if (!o.round.locked['c' + d.cell]) huBad('ไม่ล็อกช่อง'); } }); }
{ const T = (game, a, b) => hu.duelWin({ game, by: 'a', own: 'b', m: { ...(a != null && { a: { v: a } }), ...(b != null && { b: { v: b } }) } });   // เสมอ/ไม่เล่น = เจ้าของ (b)
  [['rps', 'r', 'r', 'b'], ['rps', 'r', 's', 'a'], ['rps', 'r', 'p', 'b'], ['rps', 'p', 'r', 'a'], ['rps', 's', 'p', 'a'], ['rps', null, null, 'b'], ['rps', 'r', null, 'a'], ['rps', null, 'r', 'b'], ['odd', 900, 900, 'b'], ['odd', 800, 900, 'a'], ['odd', 900, 800, 'b'], ['odd', null, null, 'b'], ['odd', 900, null, 'a'], ['tug', 9, 9, 'b'], ['tug', 9, 8, 'a'], ['tug', 0, null, 'b'], ['tug', null, null, 'b'], ['tug', 1, null, 'a']].forEach(([g, a, b, w]) => { if (T(g, a, b) !== w) huBad(`ตัดสิน ${g} ${a} ${b}`); }); }
const HU_ACTS = ids => { const near = c => { const T = c.round.target; return Math.random() < .75 && T != null ? Math.max(0, Math.min(HN - 1, T + ri(5) - 2 + HC * (ri(5) - 2))) : ri(HN); };
  const F = [(c, n) => hu.huPick(c, rnd(ids), rnd(c.round.card), n), (c, n) => hu.huClue(c, rnd(ids), rnd(['', 'ฟ้าทะเล', 'B3']), n), (c, n) => hu.huClue(c, c.round.giver, 'พีช', n), c => hu.huLate(c, rnd(ids), 'ส้ม'),
    (c, n) => { const me = rnd(ids), x = near(c), had = hu.taken(c.round).has(x), o = hu.huPlace(c, me, x, n); if (o) { if (had) huBad('ชิงช่องที่มีคนแล้วได้'); const o2 = hu.huPlace(JSON.parse(JSON.stringify(o)), rnd(ids), x, n); if (o2 && slot(o) === slot(o2)) huBad('สองคนได้ช่องเดียวกัน'); } return o; },
    // ท้าชิง: สองคนท้าช่องเดียวกัน = คนแรกได้
    (c, n) => { const on = [...hu.taken(c.round)]; if (!on.length) return; const me = rnd(ids), x = rnd(on), w = hu.whyDare(c.round, me, x, n), o = hu.huDare(c, me, x, n); if (!!o !== !w) huBad('whyDare ไม่ตรง'); if (o) { huSee('ท้า ' + c.round.mode); if (ids.some(id => hu.huDare(JSON.parse(JSON.stringify(o)), id, x, n))) huBad('ท้าช่องเดียวกันซ้อน'); if (hu.huPlace(JSON.parse(JSON.stringify(o)), me, ri(HN), n)) huBad('วางระหว่างดวล'); } else if (w !== 'off') huSee('ท้าไม่ได้ ' + w); return o; },
    (c, n) => { const d = rnd(Object.values(c.round.duels)); if (!d) return; const v = d.game === 'rps' ? rnd(['r', 'p', 's']) : d.game === 'tug' ? ri(30) : 1000 + ri(4) * 500; return hu.huDuelMove(c, rnd([d.by, d.own, rnd(ids)]), d.n, v, Math.random() < .5, n); },
    (c, n) => { const id = rnd(Object.keys(c.round.evict)); return id && hu.huPlace(c, id, near(c), n); },
    c => { const l = ids.filter(id => c.players[id]); if (Math.random() > .004 || l.length < 2) return; delete c.players[rnd(l)]; huSee('คนออก'); return c; }, c => { const p = c.players[rnd(ids)]; if (Math.random() > .05 || !p) return; p.online = !p.online; return c; }], slot = c => hu.slotOf(c.round);
  const FIT = { pick: [0], clue1: [1, 2], clue2: [1, 2], place1: [3, 4, 4, 5, 5, 6, 6, 7, 8, 9], place2: [3, 4, 4, 5, 5, 6, 6, 7, 8, 9], reveal: [8, 9] };   // ส่วนใหญ่เลือกปุ่มที่ตรงช่วง (ไว) บางครั้งกดมั่ว
  return [(c, n) => { hu.huFix(c.round); const hot = !hu.settled(c.round), t0 = Math.max(c.round.at, c._m || 0), m = c.round.phase === 'reveal' && Math.random() < .9 ? c.round.until : t0 + (hu.slotOf(c.round) ? ri(hot ? 2500 : 5000) : ri(c.round.until - c.round.at + 4000)); c._m = m; if (hu.huDue(c, m)) return huRun(hu.huTick)(c, m);
    const f = F[Math.random() < .12 ? ri(F.length) : rnd(FIT[c.round.phase])], b = JSON.parse(JSON.stringify(c)), o = f(c, m); if (o && o.round.order.every(id => o.players[id])) huCheck(o, b); return o; }]; };
const G = [
  ['สีไรวะ', huMake, huRun(hu.huTick), huRun(hu.huForce), 3, 10, HU_ACTS],
  ['นิติ', nt.makeNtRound, nt.ntTick, nt.ntForce, 4, 12, NT_ACTS],
  ['ขุดสมบัติ', dig.makeDigRound, dig.digTick, (c, n) => dig.digBot(c, dig.current(c.round), n), 3, 10],
  ['สี่สีป่วน', tam.makeTamRound, tam.tamTick, tam.forceMove, 2, 10],
  ['กล่องแมวโมโห', boom.makeBoomRound, boom.boomTick, boom.forceDraw, 2, 10],
  ['ปิดดีล', deal.makeDealRound, deal.dealTick, deal.forceDeal, 3, 6],
  ['ด่านตรวจ', cp.makeCpRound, (c, n) => cp.cpApply(c, x => cp.cpTick(x, n)), (c, n) => cp.cpApply(c, x => cp.forceCp(x, n)), 3, 8],
  ['ข้อมูลลับ', clue.makeClueRound, (c, n) => clue.clueApply(c, x => clue.clueTick(x, n)), (c, n) => clue.clueApply(c, x => clue.forceClue(x, n)), 4, 10, CLUE_ACTS],
  ['SPY', uc.makeUcRound, W(c => uc.ucNorm(c.round), uc.ucTick), W(c => uc.ucNorm(c.round), uc.ucForce), 3, 10, UC_ACTS],
  ['Insider', ins.makeInsRound, ins.insTick, ins.insForce, 4, 8],
  ['งูพิษ', sn.makeSnakeRound, sn.snTick, sn.snSkip, 4, 10],
  ['ภาพ', (ids, s, n, t) => pic.makePicRound(ids, n, t), W(c => pic.picFix(c.round), pic.picTick), W(c => pic.picFix(c.round), pic.picForce), 3, 8],
  ['ตากผ้า', tk.makeTkRound, tk.tkTick, tk.tkForce, 3, 12, TK_ACTS],
  ['ยาดอง', yd.makeYdRound, ydNext, yd.ydForce, 2, 6, YD_ACTS],
];
const ENDK = ['result', 'res', 'winner', 'over', 'done', 'end', 'ended', 'finished'];
const ended = r => !r || ENDK.some(k => r[k]) || ['end', 'result', 'over', 'done', 'finished'].includes(r.phase) || ['end', 'result', 'over', 'done'].includes(r.status);
const GAMES = process.argv[2] ? G.filter(g => g[0].includes(process.argv[2])) : G;
let bad = 0; const [PART, OF] = (process.argv[3] || '1/1').split('/').map(Number);
for (const [name, make, tick, force, mn, mx, acts] of GAMES) {
  const stats = { ok: 0, stuck: 0, crash: 0, noend: 0 }; const errs = new Map();
  for (let t = PART - 1; t < 300; t += OF) {
    const n = mn + (t % (mx - mn + 1)); const ids = Array.from({ length: n }, (_, i) => 'p' + i);
    let now = 1_700_000_000_000 + t * 1e7;
    let cur;
    try { cur = fb({ status: 'playing', players: Object.fromEntries(ids.map(id => [id, { id, name: id, online: true }])), round: make(ids, {}, 1, now, []) }); }
    catch (e) { stats.crash++; errs.set('make: ' + e.message, (errs.get('make: ' + e.message) || 0) + 1); continue; }
    let same = 0, steps = 0, fin = false;
    for (; steps < 4000; steps++) {
      if (ended(cur.round) || cur.status !== 'playing') { fin = true; break; }
      const before = JSON.stringify(cur);
      now += 30_000 + (steps % 7) * 13_000;
      try {
        let c, o;
        if (acts) { const A = acts(ids); for (let k = 0; k < 40 && !o; k++) { c = JSON.parse(before); o = rnd(A)(c, now); if (o && JSON.stringify(fb(o)) === before) o = undefined; } }
        if (!o) { c = JSON.parse(before); o = tick(c, now); }
        if (!o || JSON.stringify(fb(o)) === before) { c = JSON.parse(before); o = force(c, now); }
        if (o) cur = fb(o);
      } catch (e) { const k = String(e.message).slice(0, 120); errs.set(k, (errs.get(k) || 0) + 1); stats.crash++; break; }
      if (JSON.stringify(cur) === before) { if (++same > 40) break; } else same = 0;
    }
    if (!fin && !errs.size && t < 2) console.log('     ตัวอย่างที่ไม่จบ:', name, 'phase=', cur.round?.phase, 'keys=', Object.keys(cur.round || {}).join(','));
    if (fin) stats.ok++; else if (same > 40) stats.stuck++; else if (!stats.crash) stats.noend++;
  }
  const flag = stats.crash || stats.stuck || stats.noend; if (flag) bad++;
  console.log(`${flag ? '❌' : '✅'} ${name}: จบ ${stats.ok}/${Math.ceil((300 - PART + 1) / OF)} ค้าง ${stats.stuck} พัง ${stats.crash} ไม่จบใน 4000 ก้าว ${stats.noend}`);
  for (const [k, c] of errs) console.log('    ', c + '×', k);
}
if (Object.keys(NT_WIN).length) console.log('ผลนิติฯ', NT_WIN);
if (Object.keys(HU_SEEN).length) console.log('สีไรวะ', HU_SEEN);
if (Object.keys(YD_SEEN).length) console.log('ซาลูน', YD_SEEN);
console.log(bad ? `\nมีปัญหา ${bad} เกม` : '\nผ่านทุกเกม');
