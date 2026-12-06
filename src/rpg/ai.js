// นิทานลูกเต๋า — เรียก AI ผ่าน Cloudflare Worker (rpg-gm-worker) ที่เก็บ API key ไว้
import { CLASSES, ITEMS, MONSTERS, SEEDS, PERSONAS, TWISTS, SCENES, STAT_EN, RACES, BACKGROUNDS } from './data.js';
import { alive, liveEnemies, enemyName } from './engine.js';

const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(location.hostname);
const PROD_API = 'https://rpg-gm.rpg-gm-worker.workers.dev';
// เครื่อง dev (localhost) ใช้ worker ในเครื่อง • ที่อื่นใช้ตัวจริงบน Cloudflare
export const RPG_API = import.meta.env?.VITE_RPG_API || (LOCAL && /^(localhost|127.0.0.1)$/.test(location.hostname) ? `http://${location.hostname}:8787` : PROD_API);

export async function chat(role, system, user, { timeout = 45000 } = {}) {
  if (!RPG_API) throw new Error('ยังไม่ได้ตั้งเซิร์ฟเวอร์ AI (VITE_RPG_API)');
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeout);
  try {
    const res = await fetch(RPG_API + '/chat', { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, system, messages: [{ role: 'user', content: user }], json: true }) });
    const r = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(r.error || 'HTTP ' + res.status);
    r.data = parseJson(r.text); return r;
  } finally { clearTimeout(t); }
}
export function parseJson(t) {
  try { return JSON.parse(t); } catch { /* ลองตัดเอาเฉพาะ {...} */ }
  const m = String(t).match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch { /* */ } }
  throw new Error('AI ตอบไม่ใช่ JSON');
}

// ---------- prompt ----------
function partyText(r, nameOf) {
  return Object.keys(r.chars).filter(id => !r.gone[id]).map(id => {
    const c = r.chars[id]; const C = CLASSES[c.cls]; const items = Object.entries(c.items || {}).filter(([, n]) => n > 0).map(([k, n]) => `${ITEMS[k].n} x${n}`).join(', ');
    const b = r.build?.[id] || {}; const R = RACES[c.race]; const B = BACKGROUNDS[c.bg];
    return `- ${nameOf(id)}: ${R ? R.n + ' ' : ''}${C.n} (${c.cls})${B ? `, background: ${B.n} (${B.en})` : ''}${b.pers ? `, personality: "${b.pers}"` : ''}${b.look ? `, looks: "${b.look}"` : ''}${b.skn ? `, signature move: "${b.skn}"` : ''}, HP ${c.hp}/${c.max}${c.hp <= 0 ? ' UNCONSCIOUS' : ''}${items ? `; bag: ${items}` : ''}`;
  }).join('\n');
}
function enemyText(r) {
  const L = liveEnemies(r); if (!L.length) return 'none';
  return L.map(u => { const e = r.enemies[u]; return `${enemyName(r, u)} (${MONSTERS[e.m].d}) HP ${e.hp}/${e.max}`; }).join('; ');
}
function sceneGoal(r) {
  const S = SEEDS[r.seed];
  if (r.scene >= SCENES) return `FINAL SCENE: the boss ${MONSTERS[S.boss].n} (${MONSTERS[S.boss].d}) is here. Make the fight dramatic. The boss can only be beaten by the dice.`;
  const wrap = r.sceneRounds >= 5 ? ' This scene has gone on long enough: wrap it up now and set scene_end true once no enemies remain.' : '';
  return `Scene ${r.scene} of ${SCENES}: explore, meet NPCs, find clues${r.waves < 2 ? ', and you may start a fight' : ''}. Lead the party toward the final confrontation.${wrap}`;
}
function gmSystem(r) {
  const S = SEEDS[r.seed];
  return `You are the Game Master of a short light fantasy tabletop RPG for a group of Thai friends (one session ≈ 30–60 minutes, ${SCENES} scenes, last one is a boss).
You are always the same narrator: an old grandpa storyteller (คุณตา), but you fully change your tone to fit this story. Tone for this story: ${S.tone || PERSONAS[r.persona].s}.
RULES:
- Write all player-facing text in natural, vivid Thai that matches the story's tone (no English words). Narration 60–140 Thai words, written as 2–4 SHORT paragraphs separated by a blank line ("\\n\\n" inside the JSON string), each paragraph 1–2 sentences, easy to read aloud. Address characters by their names.
- The game code rolls every die. You receive results (SUCCESS / PARTIAL / FAIL / CRIT / FUMBLE, damage, defeated, unconscious). PARTIAL = they do succeed, but with a cost or complication (narrate both). Never contradict them; narrate them vividly.
- Players cannot create items, powers or facts by declaring them. Absurd claims simply fail in the story.
- Enemies exist ONLY if you list their ids in "spawn" (allowed: ${S.pool.map(m => `${m} = ${MONSTERS[m].n}`).join(', ')}). Use spawn only when no enemies are present and only in your round narration (not the opening). If you spawn, your narration MUST show exactly those monsters (same Thai names) appearing. Other creatures/NPCs you describe are harmless story characters, never enemies to fight. Never invent HP.
- You may give at most one reward item via "loot" using item ids: ${Object.keys(ITEMS).map(k => `${k} (${ITEMS[k].n})`).join(', ')} — only when it fits the story (searching, a chest, a grateful NPC).
- "hurt": only for players whose check FAILED or was PARTIAL this round because of a trap/hazard (amount 1–4), and only when no enemy attacked this round. Damage from enemies is ALREADY in the results — narrate every enemy attack exactly as its line says (HIT = it lands and hurts, misses = it misses).
- Set "scene_end": true when the current scene's goal is clearly done and no enemies remain.
- "pic": ONE English sentence (max 35 words) describing the single most striking picture of this moment for an illustrator: place, light, creatures/NPCs and what they do. Describe creatures by appearance. Show the heroes only as small figures seen from behind (never their faces) and never describe their clothing, armor or gear (the game adds that). No text in the picture.
- SPOTLIGHT: every character is a main character. Use their race, background, personality and looks in the story; NPCs react to them. Rotate attention: each round, give the character who did least recently a moment, a hook or a problem only they fit (e.g. a lock for the thief, a legend for the scholar, a stubborn merchant for the talker). Play personality quirks for fun.
- "options": 3 short Thai action ideas (max 8 words each) the players could try next — make them suit different characters in the party.
Reply ONLY with JSON:
{"narration":"","npc":[{"name":"","line":""}],"spawn":[],"loot":[{"name":"player name","item":""}],"hurt":[{"name":"","amount":2,"reason":""}],"scene_end":false,"pic":"","options":["","",""]}`;
}
function context(r, nameOf) {
  return `ADVENTURE (${SEEDS[r.seed].n}): ${SEEDS[r.seed].s}
SECRET TWIST to weave in gradually (do not reveal at once): ${TWISTS[r.twist] || TWISTS[0]}
${sceneGoal(r)}
STORY SO FAR: ${r.summary || '(just started)'}
RECENT: ${(r.recent || []).join(' || ') || '(none)'}
PARTY:
${partyText(r, nameOf)}
ENEMIES PRESENT: ${enemyText(r)}`;
}

const HELPER_SYS = `You are a rules assistant for a light d20 RPG. Stats: STR (${STAT_EN.STR}), DEX (${STAT_EN.DEX}), INT (${STAT_EN.INT}), CHA (${STAT_EN.CHA}).
For each free-text player action pick a type:
- "attack": hitting one of the listed ENEMIES (target = its id), "skill": using their class special skill (target = a listed enemy id; a healing skill needs no target and is always "skill", never "none"), "defend": guarding/protecting, "item": using an item (potion/bomb/charm), "check": anything else that could succeed or fail (sneaking, climbing, persuading, searching, magic tricks…), "none": no roll needed — pure roleplay/talking among the party, waiting, or deliberately doing nothing useful; set "open": true when they deliberately let an enemy hit them or drop their guard (e.g. "I stand still and let it slash me").
IMPORTANT: hitting, kicking, shooting, insulting, scaring or tricking anyone or anything that is NOT in the ENEMIES list (an NPC, an animal, a door, an object) is type "check" with target null (kick/push = STR, insult/intimidate/trick = CHA, aim/throw = DEX). Never redirect it to a listed enemy.
Set "bg": true only for a "check" that clearly uses the character's listed background expertise (they get a bonus); otherwise false.
If the text names the character's skill (by its quoted name) or says special move/skill, use type "skill". Drinking/using a potion, throwing a bomb or tying an amulet = "item".
For "check" choose the stat and DC: 8 easy, 11 medium, 14 hard, 17 very hard. Most sensible actions are easy or medium. Prefer the character's highest stat whenever it reasonably fits the action (e.g. a warrior forcing or climbing = STR, a rogue sneaking = DEX, a mage recalling lore = INT, a cleric persuading = CHA). Impossible or absurd claims (e.g. "I suddenly have a god sword", "I kill the boss instantly") → type "check", dc 30.
Reply ONLY JSON: {"actions":[{"id":"player id","type":"check","stat":"DEX","dc":12,"target":"enemy id or null","item":"item id or null","open":false,"bg":false,"summary":"short English paraphrase"}]}`;

// ---------- งานแต่ละเฟส ----------
// คืน { parsed } สำหรับ resolve, { gm, meta } สำหรับ narrate/intro/ending
export async function parseActions(r, nameOf) {
  const free = Object.keys(r.acts).filter(id => r.acts[id].q === 'free' && alive(r).includes(id));
  if (!free.length) return {};
  const ens = liveEnemies(r).map(u => `${u}=${enemyName(r, u)}`).join(', ') || 'none';
  const user = `ENEMIES (id=name): ${ens}\nACTIONS:\n` + free.map(id => `id ${id} (${nameOf(id)}, ${CLASSES[r.chars[id].cls].n}, stats ${Object.keys(STAT_EN).map(s => s + (CLASSES[r.chars[id].cls][s] >= 0 ? '+' : '') + CLASSES[r.chars[id].cls][s]).join(' ')}, skill "${r.build?.[id]?.skn || CLASSES[r.chars[id].cls].skill.n}" = ${CLASSES[r.chars[id].cls].skill.d}${r.chars[id].cd > 0 ? ` (on cooldown ${r.chars[id].cd} rounds)` : ''}${BACKGROUNDS[r.chars[id].bg] ? `, background expertise: ${BACKGROUNDS[r.chars[id].bg].en}` : ''}): ${r.acts[id].text}`).join('\n');
  try {
    const x = await chat('helper', HELPER_SYS, user, { timeout: 30000 });
    const out = {}; (x.data.actions || []).forEach(a => { if (a && free.includes(a.id)) out[a.id] = a; });
    if (Object.keys(out).length < free.length) { // จับคู่ด้วยชื่อเผื่อ AI ใส่ชื่อแทน id
      (x.data.actions || []).forEach(a => { const id = free.find(f => nameOf(f) === a?.id || nameOf(f) === a?.name); if (id && !out[id]) out[id] = a; });
    }
    return out;
  } catch { return {}; }
}

// รูปลักษณ์ที่ผู้เล่นพิมพ์ (ไทย) → อังกฤษสั้น ๆ ให้ภาพสด/ภาพหน้าตัวละคร  คืน { id: 'english' }
export async function translateLooks(r) {
  const ids = Object.keys(r.chars || {}).filter(id => r.build?.[id]?.look); if (!ids.length) return {};
  try {
    const x = await chat('helper', 'Translate each fantasy character appearance from Thai into one short English phrase for an illustrator (max 25 words). Keep colours, hair, body, clothes, marks. Reply ONLY JSON {"looks":{"id":"english"}}.',
      ids.map(id => `${id}: ${r.build[id].look}`).join(' | '), { timeout: 20000 });
    const out = {}; ids.forEach(id => { const t = x.data?.looks?.[id]; if (typeof t === 'string' && t.trim()) out[id] = t.trim().slice(0, 220); }); return out;
  } catch { return {}; }
}

export async function narrate(r, nameOf) {
  let task;
  if (r.phase === 'intro') task = 'TASK: Open the adventure: set the first scene vividly, introduce a hook/NPC, and end with a question to the party. No dice this time.';
  else if (r.phase === 'ending') task = r.win ? 'TASK: The boss is defeated! Write a satisfying epilogue (80–150 Thai words) giving each character a heroic moment. Set options to [].' : 'TASK: The whole party has fallen. Write a dramatic but not cruel ending (80–120 Thai words). Set options to [].';
  else task = 'THIS ROUND RESULTS (final, from the dice):\n' + (r.pending?.lines || []).join('\n') + '\n\nTASK: Narrate what happens this round, including enemy attacks, then set up the next moment.';
  const x = await chat('gm', gmSystem(r), context(r, nameOf) + '\n\n' + task);
  return { gm: x.data, meta: { provider: x.provider, model: x.model, ms: x.ms } };
}

export async function summarize(r) {
  if ((r.recent || []).length < 5) return null;
  try {
    const x = await chat('helper', 'You compress RPG session logs. Reply ONLY JSON {"summary":"..."} in concise English (max 120 words): key events, NPC names, clues, open goals, items.',
      `OLD SUMMARY: ${r.summary || '(none)'}\nNEW EVENTS:\n${r.recent.slice(0, -2).join('\n')}`, { timeout: 25000 });
    return x.data.summary ? String(x.data.summary).slice(0, 1200) : null;
  } catch { return null; }
}
