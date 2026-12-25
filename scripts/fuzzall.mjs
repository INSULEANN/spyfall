// เทสสุ่มทุกเกม: สร้างรอบ แล้วปล่อยให้หมดเวลา/บังคับข้ามตาไปเรื่อย ๆ ดูว่าเกมจบได้ ไม่พัง ไม่ค้าง
// ข้อมูลผ่าน "จำลอง Firebase" ทุกก้าว (ค่าว่าง/อาร์เรย์ว่าง/null หายไป) เหมือนของจริง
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
const G = [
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
  ['ยาดอง', yd.makeYdRound, yd.ydTick, yd.ydForce, 2, 8],
];
const ENDK = ['result', 'res', 'winner', 'over', 'done', 'end', 'ended', 'finished'];
const ended = r => !r || ENDK.some(k => r[k]) || ['end', 'result', 'over', 'done', 'finished'].includes(r.phase) || ['end', 'result', 'over', 'done'].includes(r.status);
const GAMES = process.argv[2] ? G.filter(g => g[0].includes(process.argv[2])) : G;
let bad = 0;
for (const [name, make, tick, force, mn, mx, acts] of GAMES) {
  const stats = { ok: 0, stuck: 0, crash: 0, noend: 0 }; const errs = new Map();
  for (let t = 0; t < 300; t++) {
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
  console.log(`${flag ? '❌' : '✅'} ${name}: จบ ${stats.ok}/300 ค้าง ${stats.stuck} พัง ${stats.crash} ไม่จบใน 4000 ก้าว ${stats.noend}`);
  for (const [k, c] of errs) console.log('    ', c + '×', k);
}
if (Object.keys(NT_WIN).length) console.log('ผลนิติฯ', NT_WIN);
console.log(bad ? `\nมีปัญหา ${bad} เกม` : '\nผ่านทุกเกม');
