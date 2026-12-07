// นิทานลูกเต๋า — กติกาทั้งหมด (pure functions, ไม่แตะ Firebase)
// หลัก: โค้ดคุมตัวเลขทุกอย่าง (ทอย HP ศัตรู ของ) • AI แค่เล่าเรื่อง + เสนอ spawn/loot/จบฉาก ซึ่งโค้ดตรวจก่อนใช้
import { CLASSES, CLASS_IDS, ITEMS, MONSTERS, SEEDS, PERSONAS, TWISTS, SCENES, ACT_MS, CREATE_MS, STATS, RACES, RACE_IDS, BACKGROUNDS, BG_IDS, BG_BONUS, STAT_MIN, STAT_MAX, BUILD_TXT } from './data.js';
import { LINKS, NODE_SCENE, endingOf, storyOf, pickStory, doomStage, DOOM_FX, cruelOf } from './story.js';
export const WIN_PTS = 3;

export const AI_PHASES = ['intro', 'resolve', 'narrate', 'ending'];
export const JOB_STALE = 75000;            // งาน AI ค้างนานเกินนี้ = คนอื่นรับช่วงได้
const LOG_MAX = 40;

const pickRand = (a, rng) => a[Math.floor(rng() * a.length)];
export const roll = (n, s, rng = Math.random) => { let t = 0; for (let i = 0; i < n; i++) t += 1 + Math.floor(rng() * s); return t; };
const mod = (ch, st) => ch.st?.[st] ?? CLASSES[ch.cls]?.[st] ?? 0;
const SK = Object.keys(STATS);
const classSum = cls => SK.reduce((t, k) => t + (CLASSES[cls]?.[k] || 0), 0);
// แต้มที่จัดเองใช้ได้ถ้าผลรวมเท่าของอาชีพ และแต่ละตัวอยู่ใน −1..+3
export const validStats = (cls, st) => !!st && SK.every(k => Number.isInteger(st[k]) && st[k] >= STAT_MIN && st[k] <= STAT_MAX) && SK.reduce((t, k) => t + st[k], 0) === classSum(cls);
export const raceStat = (race, base) => { const R = RACES[race]; if (!R) return null; return R.st === 'low' ? SK.reduce((lo, k) => base[k] < base[lo] ? k : lo, SK[0]) : R.st; };
// สเตตสุดท้าย = แต้มที่จัด (หรือค่าอาชีพ) + เผ่า +1 แต่ไม่เกิน +3
export function finalStats(cls, b = {}) {
  const base = validStats(cls, b.stats) ? { ...b.stats } : Object.fromEntries(SK.map(k => [k, CLASSES[cls]?.[k] || 0]));
  const rs = raceStat(b.race, base); if (rs) base[rs] = Math.min(STAT_MAX, base[rs] + 1);
  return base;
}
// ศัตรูถึกขึ้นเล็กน้อย ชดเชยเผ่า/ภูมิหลัง/ของเริ่มต้น (จำลอง 2,000 เกม ให้อัตราชนะใกล้ v2.26)
export const FOE_HP = 1.15;
export const HERO = 2; // โบนัสฮีโร่ บวกทุกการทอย d20 ของผู้เล่น (เหมือนโบนัสความชำนาญ) — ไม่บวกดาเมจ

export function fixR(r) {
  r.chars = r.chars || {}; r.picks = r.picks || {}; r.ready = r.ready || {}; r.enemies = r.enemies || {};
  r.acts = r.acts || {}; r.cname = r.cname || {}; r.build = r.build || {}; r.port = r.port || {}; r.lookEn = r.lookEn || {}; r.flags = r.flags || {}; r.node = r.node || 'a'; r.rel = r.rel || {}; r.dead = r.dead || {}; r.known = r.known || { a: true }; r.visited = r.visited || { a: true }; r.log = r.log || []; r.recent = r.recent || []; r.gone = r.gone || {}; r.sp = r.sp || {}; r.doom = r.doom || 0;
  Object.values(r.chars).forEach(c => { c.items = c.items || {}; });
  return r;
}
const push = (r, e) => { r.log = [...(r.log || []), { ...e, t: e.t || Date.now() }].slice(-LOG_MAX); };
export const alive = r => Object.keys(r.chars).filter(id => !r.gone[id] && r.chars[id].hp > 0);
export const actors = r => alive(r);
export const liveEnemies = r => Object.keys(r.enemies).filter(u => r.enemies[u].hp > 0);
export const enemyName = (r, u) => { const e = r.enemies[u]; return e ? (e.label || MONSTERS[e.m]?.n || '?') : '?'; };
// หาศัตรูจากข้อความ: ชื่อตรงเป๊ะก่อน → ชื่อยาวสุดที่อยู่ในข้อความ (กัน "หมาป่าเงา 2" ไปโดนตัวแรก "หมาป่าเงา")
export function enemyIn(r, text) {
  const t = String(text || '').trim(); if (!t) return null; const L = liveEnemies(r);
  const ex = L.find(u => enemyName(r, u) === t); if (ex) return ex;
  const hit = L.filter(u => t.includes(enemyName(r, u))).sort((a, b) => enemyName(r, b).length - enemyName(r, a).length)[0]; if (hit) return hit;
  return L.find(u => enemyName(r, u).includes(t)) || L.find(u => t.includes(MONSTERS[r.enemies[u].m].n)) || null;
}
// เพื่อนที่ถูกเอ่ยชื่อในข้อความ (ชื่อยาวสุดก่อน) — ใช้เลือกคนรับยา/แสงรักษา
function friendIn(r, text, nameOf) {
  const t = String(text || ''); if (!t) return null;
  return Object.keys(r.chars).filter(x => !r.gone[x]).map(x => [x, String(nameOf(x) || '')]).filter(([, n]) => n && t.includes(n)).sort((a, b) => b[1].length - a[1].length)[0]?.[0] || null;
}

// ---------- เริ่มรอบ ----------
export function makeRpgRound(ids, set = {}, number = 1, t0 = Date.now(), rng = Math.random) {
  const persona = 'fun'; // คนเล่าคนเดียว (คุณตา) — เตรียมใช้เสียงพากย์เสียงเดียว
  const seed = SEEDS[set.seed] ? set.seed : pickRand(Object.keys(SEEDS), rng);
  const picks = {}; ids.forEach((id, i) => { picks[id] = CLASS_IDS[i % CLASS_IDS.length]; });
  const actMs = +set.act === -1 ? 0 : Math.max(30, Math.min(300, +set.act || ACT_MS / 1000)) * 1000; // 0 = ไม่จำกัดเวลา
  const twist = Math.floor(rng() * TWISTS.length);
  const { sv, sp } = pickStory(seed, rng); // สุ่มตัวการ/ที่ซ่อนเบาะแสต่อเกม
  return { kind: 'rpg', number, phase: 'create', at: t0, until: t0 + CREATE_MS, persona, seed, twist, sv, sp, doom: 0, actMs, ids, node: 'a', flags: {}, rel: {}, known: { a: true }, visited: { a: true },
    picks, ready: {}, chars: {}, enemies: {}, eseq: 0, scene: 1, sceneRounds: 0, waves: 0, turn: 0,
    acts: {}, job: null, log: [], summary: '', recent: [], win: null, startedAt: t0 };
}

export function rpgPick(cur, me, cls) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'create' || !CLASSES[cls] || !r.ids.includes(me)) return;
  if (r.picks[me] !== cls && r.build[me]) r.build = { ...r.build, [me]: { ...r.build[me], stats: null } }; // เปลี่ยนอาชีพ = จัดแต้มใหม่
  r.picks = { ...r.picks, [me]: cls }; if (r.ready) delete r.ready[me]; return cur;
}
// ปรับแต่งตัวละคร: race / bg / stats / look (รูปลักษณ์) / pers (นิสัย) / skn (ชื่อท่าไม้ตาย)
const cleanTxt = (s, n) => String(s || '').replace(/[\u0000-\u001f<>{}"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
export function rpgBuild(cur, me, patch = {}) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'create' || !r.ids.includes(me)) return;
  const b = { ...(r.build[me] || {}) };
  if ('race' in patch) b.race = RACES[patch.race] ? patch.race : null;
  if ('bg' in patch) b.bg = BACKGROUNDS[patch.bg] ? patch.bg : null;
  if ('stats' in patch) b.stats = patch.stats && validStats(r.picks[me], patch.stats) ? Object.fromEntries(SK.map(k => [k, patch.stats[k]])) : null;
  if ('look' in patch) b.look = cleanTxt(patch.look, BUILD_TXT) || null;
  if ('pers' in patch) b.pers = cleanTxt(patch.pers, BUILD_TXT) || null;
  if ('skn' in patch) b.skn = cleanCname(patch.skn) || null;
  r.build = { ...r.build, [me]: b }; return cur;
}
// ชื่อตัวละคร (ตั้งได้ตอนเลือกอาชีพ) — AI และหน้าจอใช้ชื่อนี้แทนชื่อผู้ใช้
export const cleanCname = s => String(s || '').replace(/[\u0000-\u001f<>{}"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
export function rpgCname(cur, me, name) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'create' || !r.ids.includes(me)) return;
  const n = cleanCname(name); r.cname = { ...r.cname }; if (n) r.cname[me] = n; else delete r.cname[me]; return cur;
}
export function rpgReady(cur, me, on, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'create' || !r.ids.includes(me)) return;
  r.ready = { ...(r.ready || {}), [me]: on || null };
  if (r.ids.filter(id => !r.gone[id]).every(id => r.ready[id])) startIntro(r, now);
  return cur;
}
function startIntro(r, now, rng = Math.random) {
  r.chars = {};
  const ids = r.ids.filter(id => !r.gone[id]); const n = ids.length;
  const boost = n === 1 ? 2.5 : n === 2 ? 1.4 : 1;   // ปาร์ตี้เล็ก = ตัวละครถึกขึ้น
  ids.forEach(id => {
    const cls = CLASSES[r.picks[id]] ? r.picks[id] : 'warrior'; const c = CLASSES[cls];
    const b = { ...(r.build[id] || {}) }; // ไม่ได้เลือกเผ่า/ภูมิหลัง = สุ่มให้
    if (!RACES[b.race]) b.race = pickRand(RACE_IDS, rng); if (!BACKGROUNDS[b.bg]) b.bg = pickRand(BG_IDS, rng);
    r.build = { ...r.build, [id]: b };
    const hp = Math.round(c.hp * boost) + (b.race === 'dwarf' ? 3 : 0);
    const items = { potion: n <= 2 ? 3 : 2 }; const bi = BACKGROUNDS[b.bg].item; items[bi] = (items[bi] || 0) + 1;
    r.chars[id] = { cls, race: b.race, bg: b.bg, st: finalStats(cls, b), hp, max: hp, ac: c.ac + (b.race === 'kinnari' ? 1 : 0), cd: 0, items };
  });
  r.phase = 'intro'; r.at = now; r.until = 0; r.job = null;
}

// ภาพหน้าตัวละคร (เจ้าของห้องเจนแล้วบันทึก key)
export function rpgPort(cur, id, key) {
  const r = cur.round && fixR(cur.round); if (!r || !r.chars[id] || !/^[a-z0-9]{1,20}$/.test(String(key))) return;
  r.port = { ...r.port, [id]: key }; return cur;
}

// ---------- แอ็กชันผู้เล่น ----------
// act = { q: 'attack'|'skill'|'defend'|'item'|'explore'|'talk'|'free', text, target, item }
export function rpgAct(cur, me, act, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'act' || !alive(r).includes(me)) return;
  const q = ['attack', 'skill', 'defend', 'item', 'explore', 'talk', 'free'].includes(act?.q) ? act.q : 'free';
  const text = String(act?.text || '').trim().slice(0, 160);
  if (q === 'free' && !text) return;
  r.acts = { ...r.acts, [me]: { q, text: text || null, target: r.enemies[act?.target] ? act.target : null, item: ITEMS[act?.item] ? act.item : null } };
  if (alive(r).every(id => r.acts[id])) toResolve(r, now);
  return cur;
}
// ถาม GM (ไม่กินตา ไม่เปลี่ยนผลเกม) — คนละ ASK_N คำถามต่อรอบ • GM เลือกเองว่าจะตอบไหม (ok=false = ไม่ยอมบอก)
export const ASK_MAX = 120, ASK_N = 3;
// r.asked[id] = [รอบ, จำนวนที่ถามแล้วในรอบนั้น]
export const askLeft = (r, me) => { const a = (r.asked || {})[me]; return Array.isArray(a) && a[0] === r.turn ? Math.max(0, ASK_N - a[1]) : ASK_N; };
export const canAsk = (r, me) => r.phase === 'act' && alive(r).includes(me) && askLeft(r, me) > 0;
// out = { ok, answer } หรือ { roll: { stat, dc, pass, fail } } = GM ให้ทอยก่อน (โค้ดทอย แล้วเลือกคำตอบตามผล) — ไม่มีผลต่อเกม
export function rpgAsk(cur, me, q, out, now, rng = Math.random) {
  const r = cur.round && fixR(cur.round); if (!r || !canAsk(r, me)) return;
  const qq = cleanTxt(q, ASK_MAX); if (!qq) return;
  let aa, ok = out?.ok !== false, rl = null;
  if (out?.roll && STATS[out.roll.stat]) {
    const ch = r.chars[me]; const dc = Math.max(5, Math.min(20, Math.round(+out.roll.dc || 12)));
    const m = mod(ch, out.roll.stat) + HERO + (ch.race === 'elf' ? 1 : 0); const nat = roll(1, 20, rng); const tot = nat + m;
    let res = resOf(nat, tot, dc); if (res === 'FAIL' && tot >= dc - 2) res = 'PARTIAL';
    const pass = res === 'SUCCESS' || res === 'CRIT' || res === 'PARTIAL';
    rl = { stat: out.roll.stat, nat, mod: m, tot, dc, res }; ok = pass; aa = clean(pass ? out.roll.pass : out.roll.fail).slice(0, 500);
  } else aa = clean(out?.answer).slice(0, 500);
  if (!aa) return;
  r.asked = { ...(r.asked || {}), [me]: [r.turn, ASK_N - askLeft(r, me) + 1] };
  push(r, { k: 'ask', id: me, q: qq, a: aa, ok: !!ok, roll: rl, turn: r.turn, t: now });
  // ความจำ GM: เก็บคำถามล่าสุดแค่ 2 ข้อ ไม่ให้ดันเหตุการณ์จริงหลุด
  const qs = (r.recent || []).filter(x => x.startsWith('A player asked')); const drop = new Set(qs.slice(0, Math.max(0, qs.length - 1)));
  r.recent = [...(r.recent || []).filter(x => !drop.has(x)), `A player asked the GM "${qq}" and was told: ${aa.slice(0, 200)}`].slice(-6); // GM จำได้ เล่าให้ตรงกัน
  return cur;
}
export function rpgUnact(cur, me) { const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'act' || !r.acts[me]) return; const a = { ...r.acts }; delete a[me]; r.acts = a; return cur; }
function toResolve(r, now) { r.phase = 'resolve'; r.at = now; r.until = 0; r.job = null; }

export function rpgTick(cur, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (!r || r.kind !== 'rpg' || cur.status !== 'playing') return; fixR(r);
  if (r.phase === 'create' && now >= r.until) { startIntro(r, now); return cur; }
  if (r.phase === 'act' && r.until && now >= r.until) { toResolve(r, now); return cur; }
}
export function rpgForce(cur, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (cur.status !== 'playing' || r?.kind !== 'rpg') return; fixR(r);
  if (r.phase === 'create') { startIntro(r, now); return cur; }
  if (r.phase === 'act') { toResolve(r, now); return cur; }
  if (AI_PHASES.includes(r.phase)) { r.job = null; return cur; }   // ปลดงาน AI ที่ค้าง ให้เครื่องอื่นรับต่อ
}
export function kickRpg(cur, id, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (cur.status !== 'playing' || cur.players?.[id] || r.gone[id] || !r.ids.includes(id)) return;
  r.gone = { ...r.gone, [id]: true }; push(r, { k: 'sys', text: `🚪 {${id}} ออกจากการผจญภัย` });
  if (r.phase === 'create' && r.ids.filter(x => !r.gone[x]).every(x => r.ready[x])) startIntro(r, now);
  if (r.phase === 'act') { const a = { ...r.acts }; delete a[id]; r.acts = a; if (alive(r).length && alive(r).every(x => r.acts[x])) toResolve(r, now); }
  if (!alive(r).length && !['create', 'ending', 'done'].includes(r.phase)) toEnding(r, false, now);
  return cur;
}

// ---------- งาน AI (ทำบนเครื่องเดียว — ล็อกด้วย job) ----------
export function rpgClaim(cur, me, jobId, now) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (cur.status !== 'playing' || !AI_PHASES.includes(r.phase)) return;
  if (r.job && now - r.job.at < JOB_STALE) return;
  r.job = { id: jobId, by: me, at: now, phase: r.phase }; return cur;
}
const ownJob = (r, jobId) => r.job && r.job.id === jobId;

// ตัวจับคำสำรอง: ใช้เมื่อ AI ผู้ช่วยไม่ตอบ (ข้อความที่พิมพ์เอง → แอ็กชัน) — ตรงกับข้อความในแถบไอเดีย
const HAS = (t, re) => re.test(t);
export function guessAction(r, id, text) {
  const t = String(text || ''); const ch = r.chars[id]; const C = CLASSES[ch?.cls] || CLASSES.warrior; const L = liveEnemies(r);
  const skn = r.build?.[id]?.skn || C.skill.n;
  const foe = enemyIn(r, t);
  const ST = storyOf(r); const bare = ST ? Object.values(ST.npcs).reduce((x, n) => x.split(n.n).join(' '), t) : t; // ตัดชื่อ NPC ออกก่อน (เช่น "ขอให้ยาย…" ไม่ใช่ "ให้ยา")
  if (HAS(bare, /ยาฟื้น|ดื่มยา|ใช้ยา|กินยา|ป้อนยา|ให้ยา|กรอกยา|โพชั่น|potion/i)) return { type: 'item', item: 'potion' };
  const boss = L.find(u => MONSTERS[r.enemies[u].m].boss);
  if (boss && HAS(t, /ขอร้อง|เจรจา|โน้มน้าว|เกลี้ยกล่อม|ปลอบ|ให้อภัย|ขอโทษ|เข้าใจ|สงบ|หยุดเถอะ|คืนให้/)) return { type: 'check', stat: 'CHA', dc: 14, social: 'sway' };
  if (boss && HAS(t, /ด่า|เยาะ|ดูถูก|ล้อเลียน|ประจาน|สมเพช|ขี้แพ้|ไร้ค่า/)) return { type: 'check', stat: 'CHA', dc: 12, social: 'taunt' };
  if (ST && HAS(t, /^(เดินทางไป|มุ่งหน้าไป|ไปที่)/)) return { type: 'none' }; // เดินทาง = ไม่ต้องทอย (GM เป็นคนพาไป)
  if (ST && HAS(t, /^ค้นให้ทั่ว/)) return { type: 'check', stat: 'INT', dc: 11 };
  const npcHere = ST && Object.entries(ST.npcs).find(([k, n]) => !r.dead?.[k] && t.includes(n.n));
  if (npcHere && HAS(t, /ข่มขู่|ขู่|บังคับ/)) return { type: 'check', stat: 'CHA', dc: 12 };
  if (npcHere && HAS(t, /คุย|ถาม|ขอให้|ขอความช่วย|ช่วย|ปลอบ|ชวน/)) return { type: 'check', stat: 'CHA', dc: 11 };
  if (HAS(t, /ระเบิด/)) return { type: 'item', item: 'bomb', target: foe };
  if (HAS(t, /ตะกรุด|เครื่องราง/)) return { type: 'item', item: 'charm' };
  if (t.includes(skn) || HAS(t, /ท่าไม้ตาย|สกิล|ฟันกวาด|ลอบแทง|ลูกไฟ|แสงรักษา/)) return { type: 'skill', target: foe || L[0] || null };
  if (HAS(t, /ป้องกัน|ตั้งการ์ด|ตั้งรับ|ยกโล่|บังให้|คุ้มกัน/)) return { type: 'defend' };
  const hit = HAS(t, /ฟัน|ตี|แทง|ยิง|โจมตี|ฟาด|ต่อย|เตะ|ทุบ|สับ|จู่โจม|บุก/);
  if (hit && (foe || (L.length && HAS(t, /มัน|ศัตรู|ตัวนั้น|ใส่เลย/)))) return { type: 'attack', target: foe || L[0] };
  if (hit) return { type: 'check', stat: 'STR', dc: 11 };
  if (HAS(t, /คุย|ถาม|พูด|เจรจา|ต่อรอง|โน้มน้าว|ขอร้อง|หลอก|ขู่|ปลอบ/)) return { type: 'check', stat: 'CHA', dc: 11 };
  if (HAS(t, /ย่อง|แอบ|ซ่อน|หลบ|ปลดกับดัก|สะเดาะ|ล้วง/)) return { type: 'check', stat: 'DEX', dc: 11 };
  if (HAS(t, /ปีน|ดัน|ผลัก|ยก|พัง|งัด|กระโดด|ว่าย/)) return { type: 'check', stat: 'STR', dc: 11 };
  if (HAS(t, /สำรวจ|ค้น|หา|มอง|ดู|ตรวจ|อ่าน|จำ|คิด|ฟัง/)) return { type: 'check', stat: 'INT', dc: 11 };
  return { type: 'check', stat: C.atk, dc: 11 };
}

// ไอเท็มที่ตั้งใจใช้: รหัสจาก AI (อาจสะกดผิด เช่น fire_bomb / ระเบิดเพลิง) → ถ้าไม่ตรง ดูจากข้อความที่ผู้เล่นพิมพ์
const ITEM_RAW = [['bomb', /bomb|grenade|explos|ระเบิด/i], ['charm', /charm|amulet|talisman|ตะกรุด|เครื่องราง/i], ['potion', /potion|elixir|heal|ยา/i]];
const ITEM_TXT = [['bomb', /ระเบิด|bomb/i], ['charm', /ตะกรุด|เครื่องราง|amulet|charm/i], ['potion', /ยาฟื้น|ดื่มยา|ใช้ยา|กินยา|ป้อนยา|ให้ยา|กรอกยา|โพชั่น|potion/i]];
export function itemOf(raw, text) {
  if (ITEMS[raw]) return raw;
  const s = String(raw || ''); if (s) for (const [k, re] of ITEM_RAW) if (re.test(s)) return k;
  for (const [k, re] of ITEM_TXT) if (re.test(String(text || ''))) return k;
  return null;
}
// แปลงแอ็กชันเป็นแผนกลไก (ปุ่มลัด = โค้ดตัดสินเอง, พิมพ์อิสระ = ใช้ผลตีความจาก AI ผู้ช่วย)
export function planOf(r, id, parsed) {
  const a = r.acts[id]; if (!a) return { type: 'idle' };
  const ch = r.chars[id]; const hasEnemy = liveEnemies(r).length > 0;
  let p;
  if (a.q === 'free') {
    const x = parsed || guessAction(r, id, a.text); // AI ผู้ช่วยไม่ตอบ → เดาจากคำสำคัญ
    let type = ['attack', 'skill', 'defend', 'item', 'check', 'none'].includes(x.type) ? x.type : 'check';
    const boss = liveEnemies(r).find(u => MONSTERS[r.enemies[u].m].boss);
    if ((x.social === 'sway' || x.social === 'taunt') && boss) return { type: 'social', mode: x.social, stat: 'CHA', dc: x.social === 'sway' ? 15 : 13, target: boss, text: a.text };
    if (type !== 'skill' && String(a.text || '').includes(r.build?.[id]?.skn || CLASSES[ch.cls].skill.n)) type = 'skill'; // เอ่ยชื่อท่าไม้ตายตรง ๆ = ใช้ท่า
    const t = String(x.target || '').trim();
    const target = r.enemies[t] && r.enemies[t].hp > 0 ? t : enemyIn(r, t) || enemyIn(r, a.text);
    const dc = Math.max(5, Math.min(30, Math.round(+x.dc || 11)));
    p = { type, stat: STATS[x.stat] ? x.stat : 'INT', dc, target, item: type === 'item' ? itemOf(x.item, a.text) : null, text: a.text, open: type === 'none' && !!x.open, bg: !!x.bg };
    // พิมพ์เองว่าตี/ใช้สกิลใส่สิ่งที่ไม่ใช่ศัตรูในฉาก (NPC สัตว์ สิ่งของ) → เป็นการทดสอบ ไม่ไปโดนศัตรูตัวอื่นแทน
    if (!target && (type === 'attack' || (type === 'skill' && ch.cls !== 'cleric'))) p = { type: 'check', stat: STATS[x.stat] ? x.stat : CLASSES[ch.cls].atk, dc, text: a.text, note: 'not aimed at an enemy', bg: !!x.bg };
  } else if (a.q === 'explore') p = { type: 'check', stat: 'INT', dc: 12, text: a.text || 'explores the surroundings for clues', bg: !!BACKGROUNDS[ch.bg]?.q.includes('explore') };
  else if (a.q === 'talk') p = { type: 'check', stat: 'CHA', dc: 12, text: a.text || 'talks / negotiates', bg: !!BACKGROUNDS[ch.bg]?.q.includes('talk') };
  else p = { type: a.q, target: a.target, item: a.item, text: a.text };
  if ((p.type === 'attack') && !hasEnemy) p = { type: 'check', stat: CLASSES[ch.cls].atk, dc: 10, text: a.text || 'practices / breaks an obstacle' };
  if (p.type === 'skill' && (ch.cd > 0 || (!hasEnemy && ch.cls !== 'cleric'))) p = hasEnemy ? { ...p, type: 'attack', note: 'skill on cooldown' } : { type: 'check', stat: CLASSES[ch.cls].atk, dc: 10, text: a.text || 'uses a skill' };
  return p;
}

function pickTarget(r, want, rng) { const L = liveEnemies(r); if (!L.length) return null; return L.includes(want) ? want : pickRand(L, rng); }
function hurtEnemy(r, u, dmg) { const e = r.enemies[u]; e.hp = Math.max(0, e.hp - dmg); return e.hp === 0; }
function mostHurt(r) { const ids = Object.keys(r.chars).filter(id => !r.gone[id]); return ids.sort((a, b) => r.chars[a].hp / r.chars[a].max - r.chars[b].hp / r.chars[b].max)[0]; }
function heal(r, id, amt) { const c = r.chars[id]; const before = c.hp; c.hp = Math.min(c.max, c.hp + amt); return c.hp - before; }
// ดวงฮีโร่ (มนุษย์): ทอยได้ 1 ครั้งแรกของฉาก → ทอยใหม่
function d20(ch, rng) { let nat = roll(1, 20, rng), luck = false; if (nat === 1 && ch.race === 'human' && !ch.luck) { ch.luck = true; luck = true; nat = roll(1, 20, rng); } return { nat, luck }; }
const resOf = (nat, tot, dc) => nat === 20 ? 'CRIT' : nat === 1 ? 'FUMBLE' : tot >= dc ? 'SUCCESS' : 'FAIL';

// คำนวณผลทั้งรอบ (ผู้เล่น → ศัตรู) — คืน dice (ให้ UI) + lines (ให้ GM, ภาษาอังกฤษ)
export function applyRound(r, parsedMap = {}, rng = Math.random, nameOf = id => id) {
  const dice = [], lines = [], foes = [];
  const nm = id => nameOf(id);
  const plans = {}; alive(r).forEach(id => { plans[id] = planOf(r, id, parsedMap[id]); });
  // ป้องกันก่อน (มีผลกับการโจมตีของศัตรูรอบนี้)
  Object.entries(plans).forEach(([id, p]) => { if (p.type === 'defend') r.chars[id].def = true; });
  for (const id of Object.keys(plans)) {
    const p = plans[id]; const ch = r.chars[id]; const C = CLASSES[ch.cls]; const skn = r.build?.[id]?.skn || C.skill.n; const said = p.text ? ` ("${p.text}")` : '';
    if (p.type === 'idle') { lines.push(`${nm(id)} hesitates and does nothing.`); continue; }
    // ไม่ทำอะไร/ทำตัวเป็นเป้า (เช่น "ยืนให้มันฟัน") → ไม่ทอย; ถ้าเปิดตัวให้โดน ศัตรูจะเล็งและฟันโดนแน่ ๆ
    if (p.type === 'none') { if (p.open && liveEnemies(r).length) ch.open = true; dice.push({ id, kind: 'none', open: !!ch.open }); lines.push(`${nm(id)}${said} — no roll${ch.open ? '; they deliberately leave themselves wide open, so enemies target them and hit automatically' : ''}.`); continue; }
    if (p.type === 'defend') { dice.push({ id, kind: 'defend' }); lines.push(`${nm(id)} takes a defensive stance, guarding allies${said}.`); continue; }
    if (p.type === 'item') {
      const have = Object.keys(ch.items).filter(k => ch.items[k] > 0);
      // ตั้งใจใช้ไอเท็มไหนแล้วของหมด = ไม่สลับไปใช้ของอื่นเอง (เคยปาระเบิดแล้วกลายเป็นกินยา)
      if (p.item && !(ch.items[p.item] > 0)) { dice.push({ id, kind: 'noitem', item: p.item }); lines.push(`${nm(id)} reaches for a ${p.item === 'bomb' ? 'fire bomb' : p.item === 'charm' ? 'protective amulet' : 'healing potion'} but has none left.`); continue; }
      const it = p.item || (have.includes('potion') && ch.hp < ch.max ? 'potion' : have[0]);
      if (!it) { dice.push({ id, kind: 'noitem' }); lines.push(`${nm(id)} searches the bag but has no usable item.`); continue; }
      // ยา: คนที่ถูกเอ่ยชื่อก่อน → ตัวเอง (เลือด < 60%) → คนเจ็บสุด • ไม่มีใครต้องรักษา = ไม่เสียยา
      const pt = it === 'potion' ? friendIn(r, p.text, nameOf) || ((ch.hp < ch.max * 0.6 || (/ดื่ม|กิน|drink/i.test(p.text || '') && ch.hp < ch.max)) ? id : mostHurt(r)) : null;
      if (it === 'potion' && r.chars[pt].hp >= r.chars[pt].max) { dice.push({ id, kind: 'full', to: pt }); lines.push(`${nm(id)} wants to use a healing potion, but ${nm(pt)} is already at full health (potion kept).`); continue; }
      if (it === 'bomb' && !liveEnemies(r).length) { dice.push({ id, kind: 'notarget' }); lines.push(`${nm(id)} has nothing to throw a bomb at (bomb kept).`); continue; }
      ch.items = { ...ch.items, [it]: ch.items[it] - 1 };
      if (it === 'potion') { const t = pt; const amt = heal(r, t, roll(2, 4, rng) + 2); dice.push({ id, kind: 'heal', to: t, amt, item: it }); lines.push(`${nm(id)} uses a healing potion on ${nm(t)} (+${amt} HP).`); }
      else if (it === 'bomb') { const u = pickTarget(r, p.target, rng); if (!u) { ch.items[it]++; lines.push(`${nm(id)} has nothing to throw a bomb at.`); continue; } const dmg = roll(2, 6, rng); const dead = hurtEnemy(r, u, dmg); dice.push({ id, kind: 'bomb', target: u, tname: enemyName(r, u), dmg, dead }); lines.push(`${nm(id)} throws a fire bomb at ${enemyName(r, u)}: ${dmg} damage${dead ? ' — it is DEFEATED' : ''}.`); }
      else if (it === 'charm') { ch.ac += 2; dice.push({ id, kind: 'charm' }); lines.push(`${nm(id)} ties on a protective amulet (+2 armor, permanent).`); }
      continue;
    }
    if (p.type === 'skill' && ch.cls === 'cleric') {
      const t = friendIn(r, p.text, nameOf) || mostHurt(r);
      if (r.chars[t].hp >= r.chars[t].max) { dice.push({ id, kind: 'full', to: t, skill: true, skn }); lines.push(`${nm(id)} prepares "${skn}", but ${nm(t)} is not hurt — the skill is saved (no cooldown).`); continue; }
      const amt = heal(r, t, roll(1, 8, rng) + 3); ch.cd = C.skill.cd + 1;
      dice.push({ id, kind: 'heal', to: t, amt, skill: true, skn }); lines.push(`${nm(id)} casts their healing skill "${skn}" on ${nm(t)} (+${amt} HP${r.chars[t].hp === amt ? ', back on their feet' : ''}).`); continue;
    }
    if (p.type === 'attack' || p.type === 'skill') {
      const st = C.atk; const sm = mod(ch, st); const m = sm + HERO; const isSkill = p.type === 'skill';
      if (isSkill) ch.cd = C.skill.cd + 1;
      const first = pickTarget(r, p.target, rng); if (!first) continue;
      const targets = isSkill && ch.cls === 'warrior' ? [first, ...liveEnemies(r).filter(u => u !== first).slice(0, 1)] : [first];
      const { nat, luck } = d20(ch, rng); const tot = nat + m;
      for (const u of targets) {
        const e = r.enemies[u]; const ac = MONSTERS[e.m].ac - (e.shaken || 0); const res = resOf(nat, tot, ac);
        let dmg = 0, dead = false, splash = null;
        if (res === 'SUCCESS' || res === 'CRIT') {
          dmg = isSkill && ch.cls === 'mage' ? roll(2, 6, rng) + Math.max(0, sm) : roll(1, 8, rng) + Math.max(0, sm);
          if (isSkill && ch.cls === 'rogue') dmg *= 2;
          if (res === 'CRIT') dmg *= 2;
          if (ch.race === 'yaksha') dmg += 1;
          dead = hurtEnemy(r, u, dmg);
          if (isSkill && ch.cls === 'mage') { const o = liveEnemies(r).find(x => x !== u); if (o) { const s = roll(1, 6, rng); const sd = hurtEnemy(r, o, s); splash = { target: o, tname: enemyName(r, o), dmg: s, dead: sd }; } }
        }
        dice.push({ id, kind: isSkill ? 'skill' : 'attack', stat: st, nat, mod: m, tot, dc: ac, res, target: u, tname: enemyName(r, u), dmg, dead, splash, skill: isSkill ? skn : null, luck });
        lines.push(`${nm(id)} ${isSkill ? `uses their special skill "${skn}"` : 'attacks'} ${enemyName(r, u)}${said}: d20=${nat}${m >= 0 ? '+' : ''}${m}=${tot} vs armor ${ac} → ${res}${dmg ? `, ${dmg} damage` : ''}${dead ? ' — DEFEATED' : ''}${splash ? `; fire splashes ${splash.tname} for ${splash.dmg}${splash.dead ? ' — DEFEATED' : ''}` : ''}.`);
      }
      continue;
    }
    // คุยกับบอส: sway = โน้มน้าวให้ใจอ่อน, taunt = ด่าทอให้เสียขวัญ → ลด "ใจ" ของบอส หมดใจ = จบโดยไม่ต้องฆ่า
    if (p.type === 'social') {
      const e = r.enemies[p.target]; if (!e || e.hp <= 0) continue;
      const m = mod(ch, 'CHA') + HERO + (ch.race === 'elf' ? 1 : 0); const { nat, luck } = d20(ch, rng); const tot = nat + m;
      const dc = p.dc - (p.mode === 'sway' && r.flags.truth ? 2 : 0); let res = resOf(nat, tot, dc); if (res === 'FAIL' && tot >= dc - 2) res = 'PARTIAL';
      let hit = res === 'CRIT' ? 2 : res === 'SUCCESS' || res === 'PARTIAL' ? 1 : 0;
      if (p.mode === 'sway' && r.flags.truth && hit) hit *= 2;
      if (p.mode === 'taunt' && hit) e.shaken = Math.min(2, (e.shaken || 0) + 1);
      if (res === 'PARTIAL') ch.open = true;              // พูดแล้วโดนเพ่งเล็ง
      if (res === 'FUMBLE') e.rage = Math.min(2, (e.rage || 0) + 1);
      e.will = Math.max(0, (e.will ?? 3) - hit);
      const yielded = hit > 0 && e.will === 0;
      if (yielded) { e.hp = 0; e.yield = p.mode; r.bossEnd = p.mode === 'sway' ? 'mercy' : 'broken'; liveEnemies(r).forEach(o => { r.enemies[o].hp = 0; r.enemies[o].fled = true; }); }
      dice.push({ id, kind: 'social', mode: p.mode, stat: 'CHA', nat, mod: m, tot, dc, res, target: p.target, tname: enemyName(r, p.target), will: e.will, yielded, luck });
      lines.push(`${nm(id)} ${p.mode === 'sway' ? 'tries to reason with / soften' : 'taunts / demoralises'} ${enemyName(r, p.target)}${said}: CHA d20=${nat}+${m}=${tot} vs DC ${dc} → ${res}. ${hit ? `Its will drops to ${e.will}.` : 'It is not moved.'}${res === 'FUMBLE' ? ' It becomes ENRAGED.' : ''}${p.mode === 'taunt' && hit ? ' It is SHAKEN (weaker).' : ''}${yielded ? (p.mode === 'sway' ? ' IT GIVES UP THE FIGHT — its heart is softened (MERCY ending). All its minions flee.' : ' IT IS BROKEN — it loses all will to fight and yields in shame. All its minions flee.') : ''}`);
      continue;
    }
    // check
    const bonus = (p.bg ? BG_BONUS : 0) + (ch.race === 'elf' ? 1 : 0);
    const m = mod(ch, p.stat) + HERO + bonus; const { nat, luck } = d20(ch, rng); const tot = nat + m; let res = resOf(nat, tot, p.dc);
    if (res === 'FAIL' && tot >= p.dc - 2) res = 'PARTIAL'; // ขาดนิดเดียว = สำเร็จแต่มีราคาต้องจ่าย
    dice.push({ id, kind: 'check', stat: p.stat, nat, mod: m, tot, dc: p.dc, res, bg: p.bg || null, luck });
    lines.push(`${nm(id)} tries: ${p.text || 'an action'} — ${p.stat} check d20=${nat}${m >= 0 ? '+' : ''}${m}=${tot} vs DC ${p.dc}${p.bg ? ' (their background expertise helps)' : ''} → ${res}.`);
  }
  // พันธมิตร NPC ช่วยตีบอส
  const bossU = liveEnemies(r).find(u => MONSTERS[r.enemies[u].m].boss);
  const STa = storyOf(r);
  if (bossU && r.flags.ally && !r.dead?.[STa?.clues?.ally?.at]) { const dmg = roll(1, 4, rng) + 1; const dead = hurtEnemy(r, bossU, dmg); const an = STa?.npcs?.[STa?.clues?.ally?.at]?.n || 'ally';
    dice.push({ id: null, kind: 'ally', who: an, target: bossU, tname: enemyName(r, bossU), dmg, dead }); lines.push(`Ally ${an} strikes ${enemyName(r, bossU)} for ${dmg}${dead ? ' — DEFEATED' : ''}.`); }
  Object.values(r.enemies).forEach(e => { if (MONSTERS[e.m]?.boss && e.hp <= 0 && !r.bossEnd) { r.bossEnd = 'slain'; liveEnemies(r).forEach(o => { r.enemies[o].hp = 0; r.enemies[o].fled = true; }); lines.push('With the boss defeated, the remaining enemies flee.'); } });
  // ศัตรูโต้กลับ
  const n = alive(r).length;
  for (const u of liveEnemies(r)) {
    const e = r.enemies[u]; const M = MONSTERS[e.m]; const swings = M.boss ? (n >= 5 ? 3 : n >= 3 ? 2 : 1) : 1;
    for (let s = 0; s < swings; s++) {
      const L = alive(r); if (!L.length) break;
      const defs = L.filter(id => r.chars[id].def); const opens = L.filter(id => r.chars[id].open);
      const t = opens.length ? pickRand(opens, rng) : defs.length && rng() < 0.6 ? pickRand(defs, rng) : pickRand(L, rng);
      const c = r.chars[t]; const ac = c.ac + (c.def ? 4 : 0);
      const nat = roll(1, 20, rng); const tot = nat + M.atk + (e.rage || 0) - (e.shaken || 0); const hit = nat === 20 || (nat !== 1 && (tot >= ac || !!c.open));
      let dmg = 0; if (hit) { dmg = roll(M.dmg[0], M.dmg[1], rng) + M.dmg[2]; if (nat === 20) dmg += roll(M.dmg[0], M.dmg[1], rng); c.hp = Math.max(0, c.hp - dmg); }
      foes.push({ e: u, name: enemyName(r, u), to: t, nat, hit, dmg, down: hit && c.hp === 0 });
      lines.push(`${enemyName(r, u)} attacks ${nm(t)}: ${hit ? `HIT for ${dmg} damage${c.hp === 0 ? ` — ${nm(t)} falls UNCONSCIOUS` : ''}` : 'misses'}.`);
    }
  }
  Object.values(r.chars).forEach(c => { c.def = null; c.open = null; if (c.cd > 0) c.cd--; });
  return { dice, foes, lines };
}

// ---------- คอมมิต 1: ผลกลไก (ก่อนให้ GM เล่า) ----------
export function rpgCommitMech(cur, jobId, parsedMap, now, rng, nameOf) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (r.phase !== 'resolve' || !ownJob(r, jobId)) return; fixR(r);
  const acts = r.acts; const res = applyRound(r, parsedMap, rng, nameOf);
  push(r, { k: 'acts', list: Object.keys(acts).map(id => ({ id, q: acts[id].q, text: acts[id].text || null })) , t: now });
  push(r, { k: 'dice', list: res.dice, foes: res.foes, t: now });
  r.pending = { lines: res.lines };
  r.turn++; r.sceneRounds++; r.phase = 'narrate'; r.at = now; r.job.at = now;
  // นาฬิกาหายนะ: เดินทุกรอบก่อนถึงบอส (ค้างที่เดิมนาน = เดินเร็วขึ้น)
  if (storyOf(r) && !r.bossUp) { const s0 = doomStage(r.doom); r.doom += 1 + (r.sceneRounds > 5 ? 1 : 0); const s1 = doomStage(r.doom); if (s1 > s0) push(r, { k: 'doom', s: s1, t: now }); }
  return cur;
}

// ---------- คอมมิต 2: คำบรรยายของ GM + ผลที่ GM เสนอ (โค้ดตรวจ) ----------
// gm = { narration, npc:[{name,line}], spawn:[monsterId], loot:[{name,item}], hurt:[{name,amount,reason}], scene_end, options:[] }
export function rpgCommitGm(cur, jobId, gm, meta, now, idOfName = () => null) {
  const r = cur.round && fixR(cur.round); if (!r) return; if (!ownJob(r, jobId) || !['intro', 'narrate', 'ending'].includes(r.phase)) return; fixR(r);
  const S = SEEDS[r.seed];
  const narration = clean(gm?.narration).slice(0, 1400) || '...';
  const npc = (Array.isArray(gm?.npc) ? gm.npc : []).slice(0, 3).map(x => ({ name: String(x?.name || '').slice(0, 40), line: clean(x?.line).slice(0, 300) })).filter(x => x.line);
  const entry = { k: 'gm', text: narration, npc, by: meta?.provider || null, model: meta?.model || null, t: now };
  if (typeof meta?.pic === 'string' && /^[a-z0-9]{1,16}$/.test(meta.pic)) entry.pic = meta.pic; // ภาพสด (rpgpic/{ห้อง}/{key})
  if (r.phase === 'ending') {
    push(r, entry); r.phase = 'done'; r.at = now; r.job = null; cur.status = 'result';
    const pts = {}; const sc = { ...(cur.scores || {}) };
    Object.keys(cur.players || {}).forEach(id => { const p = r.win && r.chars[id] ? WIN_PTS : 0; pts[id] = p; sc[id] = (sc[id] || 0) + p; });
    cur.scores = sc; cur.result = { type: 'rpg', win: !!r.win, points: pts, ending: r.ending || null }; return cur;
  }
  const failed = new Set((r.log.slice().reverse().find(e => e.k === 'dice')?.list || []).filter(d => d.kind === 'check' && (d.res === 'FAIL' || d.res === 'FUMBLE' || d.res === 'PARTIAL')).map(d => d.id));
  // บาดเจ็บจากเรื่อง (กับดัก ฯลฯ) — เฉพาะคนที่ทอยพลาดรอบนี้ ไม่เกิน 4
  const hurts = [];
  const fought = (r.log.slice().reverse().find(e => e.k === 'dice')?.foes || []).length > 0; // มีศัตรูตีรอบนี้ = ดาเมจมาจากลูกเต๋าเท่านั้น
  if (r.phase === 'narrate' && !fought) for (const h of (Array.isArray(gm?.hurt) ? gm.hurt : []).slice(0, 6)) {
    const id = idOfName(h?.name); if (!id || !failed.has(id) || !r.chars[id] || r.chars[id].hp <= 0) continue;
    const amt = Math.max(1, Math.min(4, Math.round(+h.amount || 1))); r.chars[id].hp = Math.max(0, r.chars[id].hp - amt); failed.delete(id);
    hurts.push({ id, amt, reason: String(h.reason || '').slice(0, 80) });
  }
  // ของรางวัล — สูงสุด 1 ชิ้นต่อรอบ
  const loot = [];
  for (const l of (Array.isArray(gm?.loot) ? gm.loot : []).slice(0, 3)) {
    const id = idOfName(l?.name) || alive(r)[0]; if (!id || !ITEMS[l?.item] || loot.length) continue;
    r.chars[id].items = { ...r.chars[id].items, [l.item]: (r.chars[id].items[l.item] || 0) + 1 }; loot.push({ id, item: l.item });
  }
  entry.hurt = hurts.length ? hurts : null; entry.loot = loot.length ? loot : null;
  push(r, entry);
  // ความจำของ GM: สรุป (จาก AI ผู้ช่วย) + เหตุการณ์ล่าสุด
  r.recent = [...r.recent, `${r.phase === 'intro' ? 'Opening' : `Round ${r.turn} (scene ${r.scene})`}: ${(r.pending?.lines || []).join(' ')} GM said: ${narration.slice(0, 260)}`].slice(-6);
  if (meta?.summary) { r.summary = meta.summary; r.recent = r.recent.slice(-2); }
  if (meta?.looks && typeof meta.looks === 'object') Object.entries(meta.looks).forEach(([id, t]) => { if (r.chars[id] && typeof t === 'string') r.lookEn = { ...r.lookEn, [id]: t.slice(0, 220) }; });
  // ศัตรูใหม่ (เฉพาะฉาก 1–2 ไม่มีศัตรูค้าง ไม่เกิน 2 ระลอกต่อฉาก)
  const spawned = [];
  const dg = storyOf(r) ? storyOf(r).nodes[r.node]?.dg ?? 1 : 2; // 0 ปลอดภัย = ห้ามมีศัตรู • 1 = ≤ 2 ตัว 1 ระลอก • 2 = ≤ 4 ตัว 2 ระลอก
  if (r.phase === 'narrate' && dg > 0 && r.scene < SCENES && !liveEnemies(r).length && r.waves < dg && Array.isArray(gm?.spawn) && gm.spawn.length) {
    const want = gm.spawn.filter(m => S.pool.includes(m)); const cap = Math.min(dg === 1 ? 2 : 4, Math.max(1, alive(r).length));
    want.slice(0, cap).forEach(m => spawned.push(addEnemy(r, m)));
    if (spawned.length) r.waves++;
  }
  // เบาะแส (GM เสนอ โค้ดตรวจ: ต้องอยู่ถูกที่/เจอ NPC ถูกตัว และรอบนี้มีคนทอยผ่าน)
  const ST = storyOf(r); const clues = [];
  const passed = (r.log.slice().reverse().find(e => e.k === 'dice')?.list || []).some(d => (d.kind === 'check' || d.kind === 'social') && ['SUCCESS', 'CRIT', 'PARTIAL'].includes(d.res));
  // ความสัมพันธ์กับ NPC ที่อยู่ตรงนี้ (GM เสนอ ±1 ต่อรอบ: บวกต้องมีคนทอยผ่าน ลบได้เสมอ) • ข่าวลือระหว่าง NPC ให้ GM เล่า
  const rels = [];
  if (ST && r.phase === 'narrate') for (const x of (Array.isArray(gm?.npcs) ? gm.npcs : []).slice(0, 4)) {
    const id = String(x?.id || ''); const N = ST.npcs[id]; if (!N || (N.at !== r.node && !(r.flags.ally && ST.clues.ally.at === id)) || r.dead[id] || rels.some(q => q.id === id)) continue;
    const d = Math.sign(+x.change || 0); if (!d || (d > 0 && !passed)) continue;
    const before = r.rel[id] || 0; const after = Math.max(-3, Math.min(3, before + d)); if (after === before) continue;
    r.rel = { ...r.rel, [id]: after }; rels.push({ id, d, v: after });
  }
  // เปิดเส้นทาง: NPC บอกทาง / สอดแนม → รู้จุดที่อยู่ติดกัน (ต้องมีคนทอยผ่าน หรือมี NPC ที่ไว้ใจอยู่ตรงนี้)
  const revealed = [];
  const friendHere = ST && Object.entries(ST.npcs).some(([id, n]) => n.at === r.node && !r.dead[id] && (r.rel[id] || 0) >= 1);
  if (ST && r.phase === 'narrate' && (passed || friendHere)) for (const x of (Array.isArray(gm?.reveal) ? gm.reveal : []).slice(0, 3)) {
    if (LINKS[r.node]?.includes(x) && !r.known[x]) { r.known = { ...r.known, [x]: true }; revealed.push(x); }
  }
  // ฆ่า NPC (ต้องอยู่ตรงนั้นและมีคนทอยผ่าน) → NPC อื่นรู้ข่าว ไม่ไว้ใจพวกเราทุกคน −1
  const killed = [];
  if (ST && r.phase === 'narrate' && passed) for (const id of (Array.isArray(gm?.killed) ? gm.killed : []).slice(0, 2)) {
    const N = ST.npcs[id]; if (!N || N.at !== r.node || r.dead[id]) continue;
    r.dead = { ...r.dead, [id]: true }; killed.push(id);
    Object.keys(ST.npcs).filter(o => o !== id && !r.dead[o]).forEach(o => { r.rel = { ...r.rel, [o]: Math.max(-3, (r.rel[o] || 0) - 1) }; });
  }
  // เบาะแส: จาก NPC ได้ 3 ทาง — trust (ไว้ใจ ≥ 1) • fear (ข่มขู่/แบล็กเมล → เขาเกลียดเรา −1) • force (ฆ่า/ปล้น/ค้นศพ)
  //   พันธมิตร (ally) ได้ด้วยความไว้ใจเท่านั้น • GM เสนอ { id, how } และ AI ผู้ช่วยตรวจแล้ว
  if (ST && r.phase === 'narrate' && passed) for (const c of (Array.isArray(gm?.clues) ? gm.clues : []).slice(0, 4)) {
    const f = typeof c === 'string' ? c : c?.id; const how = typeof c === 'string' ? 'trust' : ['trust', 'fear', 'force'].includes(c?.how) ? c.how : 'trust';
    const C = ST.clues[f]; if (!C || r.flags[f] || clues.length >= 2) continue;
    const where = ST.nodes[C.at] ? C.at : ST.npcs[C.at]?.at; if (where !== r.node) continue;
    const npc = ST.npcs[C.at] ? C.at : null;
    if (npc) {
      if (f === 'ally' && (r.dead[npc] || (r.rel[npc] || 0) < 1)) continue;
      if (how === 'trust' && (r.dead[npc] || (r.rel[npc] || 0) < 1)) continue;
      if (how === 'force' && !r.dead[npc] && !killed.includes(npc)) { /* ปล้น/ทรมาน: ยังมีชีวิต แต่เกลียดสุด ๆ */ r.rel = { ...r.rel, [npc]: -3 }; rels.push({ id: npc, d: -1, v: -3 }); }
      if (how === 'fear' && !r.dead[npc]) { const v = Math.max(-3, Math.min(-1, (r.rel[npc] || 0) - 1)); r.rel = { ...r.rel, [npc]: v }; rels.push({ id: npc, d: -1, v }); }
    }
    r.flags = { ...r.flags, [f]: true }; r.how = { ...(r.how || {}), [f]: how }; clues.push(f);
    if (f === 'map') r.known = Object.fromEntries(Object.keys(LINKS).map(x => [x, true]));
    if (f === 'weak') { const b = liveEnemies(r).find(u => MONSTERS[r.enemies[u].m].boss); if (b) hurtEnemy(r, b, Math.round(r.enemies[b].max * 0.2)); }
  }
  // เดินทางตามแผนผังลับ (GM เสนอ move) • ค้างฉากนานเกินไป = เดินต่อเอง
  let next = false, moved = null;
  if (ST && r.phase === 'narrate' && !liveEnemies(r).length) {
    const want = String(gm?.move || '').trim();
    if (LINKS[r.node]?.includes(want)) moved = want;
    else if (r.sceneRounds >= 7 && r.scene < SCENES) moved = LINKS[r.node].find(x => NODE_SCENE[x] > NODE_SCENE[r.node]) || null;
    if (moved) { next = NODE_SCENE[moved] > NODE_SCENE[r.node]; r.node = moved; r.known = { ...r.known, [moved]: true }; r.visited = { ...r.visited, [moved]: true }; }
  } else if (!ST && !liveEnemies(r).length && r.phase === 'narrate' && ((gm?.scene_end && r.sceneRounds >= 2) || r.sceneRounds >= 8)) next = true;
  r.enemies = Object.fromEntries(Object.entries(r.enemies).filter(([, e]) => e.hp > 0));
  if (spawned.length) push(r, { k: 'spawn', list: spawned, t: now });
  killed.forEach(id => push(r, { k: 'kill', npc: id, t: now }));
  clues.forEach(f => push(r, { k: 'clue', id: f, how: r.how?.[f] || 'trust', t: now }));
  rels.forEach(x => push(r, { k: 'rel', npc: x.id, d: x.d, v: x.v, t: now }));
  if (revealed.length) push(r, { k: 'reveal', nodes: revealed, t: now });
  if (moved && !next) push(r, { k: 'move', node: moved, t: now });
  r.pending = null;
  // แพ้/ชนะ
  if (!alive(r).length) { toEnding(r, false, now); return cur; }
  if (r.scene === SCENES && r.bossUp && !liveEnemies(r).length) { toEnding(r, true, now); return cur; }
  if (r.phase === 'intro') r.node = r.node || 'a';
  if (next) {
    r.scene++; r.sceneRounds = 0; r.waves = 0;
    // พักระหว่างฉาก: ฟื้น 30% คนสลบลุกขึ้นมา
    const rest = []; Object.keys(r.chars).filter(id => !r.gone[id]).forEach(id => { const c = r.chars[id]; c.luck = null; const amt = Math.max(1, Math.round(c.max * (c.race === 'naga' ? 0.5 : 0.3))); const got = heal(r, id, amt); if (got) rest.push({ id, amt: got }); });
    push(r, { k: 'scene', n: r.scene, node: r.node, rest, t: now });
    if (r.scene === SCENES) spawnBoss(r, now);
  }
  r.options = (Array.isArray(gm?.options) ? gm.options : []).slice(0, 4).map(o => String(o).slice(0, 60));
  r.phase = 'act'; r.at = now; r.until = r.actMs ? now + r.actMs + readMs(narration, npc) : 0; r.acts = {}; r.job = null;
  return cur;
}
function addEnemy(r, m, boss) {
  const M = MONSTERS[m]; r.eseq = (r.eseq || 0) + 1; const u = 'e' + r.eseq;
  const same = Object.values(r.enemies).filter(e => e.m === m).length;
  const n = Math.max(1, alive(r).length);
  const hp = Math.round(FOE_HP * (boss ? M.hp * Math.max(0.6, (n + (n >= 5 ? 2.5 : 1.5)) / 4) : M.hp));
  r.enemies = { ...r.enemies, [u]: { m, hp, max: hp, label: same ? `${M.n} ${same + 1}` : null } };
  return u;
}
function spawnBoss(r, now) {
  const S = SEEDS[r.seed]; const list = [addEnemy(r, S.boss, true)]; const B = r.enemies[list[0]];
  B.will = 4 + alive(r).length;              // "ใจ" ของบอส — คุย/ด่าจนหมด = จบแบบไม่ต้องฆ่า
  const ST = storyOf(r); const ds = ST ? doomStage(r.doom) : 0; const fx = DOOM_FX[ds];
  if (fx.hp) B.hp = Math.round(B.hp * (1 + fx.hp)); B.will += fx.will;          // นาฬิกาหายนะ: บอสแข็งขึ้น
  B.max = B.hp; if (r.flags.weak) B.hp = Math.round(B.hp * 0.8);
  if (alive(r).length >= 4) list.push(addEnemy(r, S.pool[0]));
  // NPC ที่เกลียดพวกเรา (≤ −2) ไปเตือนบอส: ใจ +2 และลูกน้องเพิ่ม 1 ตัว
  const foes = ST ? Object.keys(ST.npcs).filter(id => !r.dead[id] && (r.rel[id] || 0) <= -2) : [];
  if (foes.length) { B.will += 2; list.push(addEnemy(r, S.pool[0])); r.warned = foes; }
  r.bossUp = true; push(r, { k: 'spawn', list, boss: true, doom: ds, warned: foes.length ? foes : null, t: now });
}
function toEnding(r, win, now) { const ST = storyOf(r); r.ending = ST ? endingOf(ST, win ? (r.bossEnd || 'slain') : 'lose', r.flags, cruelOf(r)) : null;
  if (r.ending) r.ending.npcs = Object.keys(ST.npcs).map(id => ({ id, v: r.rel[id] || 0, dead: !!r.dead[id], met: !!r.visited[ST.npcs[id].at] })); r.win = win; r.phase = 'ending'; r.at = now; r.until = 0; r.job = null; r.acts = {}; }

// ตัดตัวอักษรภาษาอื่นที่ AI หลุดมา (จอร์เจีย ซีริลลิก จีน ญี่ปุ่น เกาหลี ฮีบรู อาหรับ ฯลฯ)
// เวลาอ่านคำเล่า (คำขึ้นทีละคำ) บวกเพิ่มให้ตัวจับเวลา ไม่ให้กินเวลาคิด
const readMs = (text, npc = []) => Math.min(30000, 2000 + (String(text).length + npc.reduce((a, x) => a + (x.line || '').length, 0)) * 28);
const clean = t => String(t || '').replace(/[Ͱ-ۿऀ-෿຀-࿿Ⴀ-ჿ぀-ヿ㐀-鿿가-힯]+/g, '').replace(/[ 	]{2,}/g, ' ').trim();

// GM ล้มทุกเจ้า → เล่าแทนด้วยโค้ด เกมจะได้ไม่ค้าง
export function fallbackGm(r) {
  if (r.phase === 'intro') return { narration: `การผจญภัยเริ่มต้นที่ ${SEEDS[r.seed].n}… (ผู้เล่าเรื่องหลุดไปชั่วครู่ ลองสำรวจรอบ ๆ ดูก่อน)`, options: ['สำรวจรอบ ๆ', 'คุยกับชาวบ้าน'] };
  if (r.phase === 'ending') return { narration: r.win ? 'ศัตรูตัวสุดท้ายล้มลง… พวกคุณทำสำเร็จ! เรื่องเล่าของพวกคุณจะถูกเล่าต่อไปอีกนาน' : 'ปาร์ตี้ล้มลงทีละคน… การผจญภัยครั้งนี้จบลงอย่างน่าเศร้า' };
  return { narration: '(ผู้เล่าเรื่องหลุดไปชั่วครู่ — ผลลูกเต๋าด้านบนคือสิ่งที่เกิดขึ้น) ทำต่อได้เลย!', scene_end: true };
}
