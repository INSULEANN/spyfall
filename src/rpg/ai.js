// นิทานลูกเต๋า — เรียก AI ผ่าน Cloudflare Worker (rpg-gm-worker) ที่เก็บ API key ไว้
import { CLASSES, ITEMS, MONSTERS, SEEDS, SEED_INFO, PERSONAS, TWISTS, SCENES, STAT_EN, RACES, BACKGROUNDS } from './data.js';
import { alive, liveEnemies, enemyName } from './engine.js';
import { LINKS, NODE_SCENE, storyOf, doomStage, DOOM_AT } from './story.js';
import { npcLook, nodeLook } from './looks.js';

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
// เนื้อเรื่องลับของแมพ: ที่อยู่ตอนนี้ ทางไปต่อ NPC เบาะแส บอส — ผู้เล่นไม่เห็น
function storyText(r) {
  const ST = storyOf(r); if (!ST) return '';
  const N = ST.nodes[r.node] || ST.nodes.a; const S = SEEDS[r.seed]; const B = MONSTERS[S.boss];
  const DG = ['SAFE: no enemies can appear here', 'LOW DANGER: at most a couple of weak enemies', 'HIGH DANGER: fights are likely'];
  const exits = (LINKS[r.node] || []).map(x => `"${x}" = ${ST.nodes[x].n} (${ST.nodes[x].d}) [${DG[ST.nodes[x].dg] || DG[1]}]${NODE_SCENE[x] === 3 ? ' [THE BOSS LAIR — final battle]' : ''}${r.known?.[x] ? ' [route already known to players]' : ' [route unknown to players]'}`).join('; ');
const att = id => { if (r.dead?.[id]) return 'DEAD (killed by the heroes; their body/belongings can be searched)'; const v = r.rel?.[id] || 0; return `attitude ${v > 0 ? '+' : ''}${v} (${v <= -2 ? 'HOSTILE: refuses to help, may lie, sabotage or warn the villain' : v < 0 ? 'distrustful' : v === 0 ? 'neutral, guarded' : v === 1 ? 'trusts them' : 'close friend, will take risks for them'})`; };
  const allyId = r.flags?.ally && !r.dead?.[ST.clues.ally.at] ? ST.clues.ally.at : null; // พันธมิตรเดินทางไปกับปาร์ตี้
  const here = Object.entries(ST.npcs).filter(([id, n]) => n.at === r.node || id === allyId).map(([id, n]) => `id "${id}" ${n.n} — ${att(id)}: ${n.d}${npcLook(r.seed, id) ? ` LOOKS (fixed, never change gender or appearance): ${npcLook(r.seed, id)}.` : ''}`).join(' | ') || 'none';
  const elsewhere = Object.entries(ST.npcs).filter(([id, n]) => n.at !== r.node && id !== allyId).map(([id, n]) => `${n.n} (at ${ST.nodes[n.at].n}, ${att(id)}${r.visited?.[n.at] ? '' : ', not met yet'})`).join(', ');
  const open = Object.entries(ST.clues).filter(([k, c]) => !r.flags?.[k] && (c.at === r.node || ST.npcs[c.at]?.at === r.node)).map(([k, c]) => `"${k}": ${c.d}`).join(' | ') || 'none here';
  const got = Object.keys(r.flags || {}).filter(k => r.flags[k] && ST.clues[k]).map(k => `${k} (${ST.clues[k].d})`).join('; ') || 'none yet';
  const ds = doomStage(r.doom); const doom = ST.doom ? `DOOM CLOCK: stage ${ds}/3 (${r.doom} ticks; next stage at ${DOOM_AT[ds] ?? 'max'}) — now: "${ST.doom[ds + 1]}". It rises every round (faster when the party lingers). Weave this growing threat into the narration; at higher stages the boss is stronger. Never give exact numbers.` : '';
  const hate = Object.keys(ST.npcs).filter(id => !r.dead?.[id] && (r.rel?.[id] || 0) <= -2);
  return `SECRET STORY MAP (players do NOT see it; they must explore):
CURRENT LOCATION: ${N.n} — ${N.d}${nodeLook(r.seed, r.node) ? ` What it looks like: ${nodeLook(r.seed, r.node)}` : ''}
NPC CONSISTENCY: every NPC keeps the SAME gender, age and appearance as written in their LOOKS for the whole game. Use matching Thai pronouns (e.g. เธอ for a woman, เขา for a man) and never describe them differently.
DANGER HERE: ${DG[N.dg] || DG[1]}${N.dg === 0 ? ' — do NOT spawn enemies here; spawn is ignored' : N.dg === 1 ? ' — spawn at most 1–2 enemies, once' : ''}.
${doom}${hate.length ? `
HOSTILE NPCs (${hate.map(id => ST.npcs[id].n).join(', ')}) will warn the villain: the boss will be forewarned (stronger will, an extra minion). Hint at this.` : ''}
NPCs HERE (play them with their secrets, reveal secrets only when earned): ${here}
Other NPCs elsewhere: ${elsewhere || 'none'}
WAYS ONWARD (describe these naturally as paths, sounds, rumours — never as a numbered menu): ${exits || 'none — this is the final lair'}
CLUES THAT CAN BE EARNED HERE (only when a player's check this round succeeds at the right action, e.g. searching, talking, helping): ${open}
CLUES ALREADY FOUND: ${got}
CLUES FROM AN NPC can be obtained three ways: TRUST (they like the heroes, attitude +1 or more: help, kindness, gifts, good talk), FEAR (successful intimidation, threats or blackmail — they talk but will hate the heroes and may warn the villain), or FORCE (robbing, torturing or killing them and searching the body — every other NPC hears and distrusts the heroes). An NPC only becomes an ALLY through trust. Let players choose their way; dark choices have consequences in the story and ending.
EVERYTHING IS CONNECTED: each NPC has opinions about the other NPCs and knows rumours that point to other places and clues; NPCs hear what the heroes did elsewhere (good or bad) and react to it; clues should lead to other people and places.
BOSS SECRET: ${B.n} — ${ST.boss.d} Talking can SOFTEN it (works: ${ST.boss.sway}) or BREAK its will by taunting (weak spot: ${ST.boss.taunt}). Drop hints about this through NPCs and clues before the final scene.`;
}
function sceneGoal(r) {
  const S = SEEDS[r.seed];
  if (r.scene >= SCENES) return `FINAL SCENE: the boss ${MONSTERS[S.boss].n} (${MONSTERS[S.boss].d}) is here. Make the fight dramatic. Players may defeat it with weapons, or talk it down / break its will — the game code decides from the dice; narrate its "will" dropping when results say so.`;
  if (!storyOf(r)) return `Scene ${r.scene} of ${SCENES}: explore, meet NPCs, find clues.`;
  const push = r.sceneRounds >= 5 ? ' The party has been here a while: make a path onward obvious and tempting.' : '';
  return `Scene ${r.scene} of ${SCENES} (rounds in this scene: ${r.sceneRounds}): let the party explore, talk to NPCs and earn clues${r.waves < 2 ? '; you may start a fight' : ''}. When players clearly decide to go somewhere listed in WAYS ONWARD, set "move" to its id ("a"–"e") and narrate the journey and arrival.${push}`;
}
function gmSystem(r) {
  const S = SEEDS[r.seed];
  return `You are the Game Master of a short light fantasy tabletop RPG for a group of Thai friends (one session ≈ 30–60 minutes, ${SCENES} scenes, last one is a boss).
You are always the same narrator: an old grandpa storyteller (คุณตา), but you fully change your tone to fit this story. Tone for this story: ${S.tone || PERSONAS[r.persona].s}.
RULES:
- Write all player-facing text in natural, vivid Thai that matches the story's tone (no English words). Narration 60–140 Thai words (up to 180 when describing a newly reached place), written as 2–4 SHORT paragraphs separated by a blank line ("\\n\\n" inside the JSON string), each paragraph 1–2 sentences, easy to read aloud. Address characters by their names.
- The game code rolls every die. You receive results (SUCCESS / PARTIAL / FAIL / CRIT / FUMBLE, damage, defeated, unconscious). PARTIAL = they do succeed, but with a cost or complication (narrate both). Never contradict them; narrate them vividly.
- Players cannot create items, powers or facts by declaring them. Absurd claims simply fail in the story.
- Enemies exist ONLY if you list their ids in "spawn" (allowed: ${S.pool.map(m => `${m} = ${MONSTERS[m].n}`).join(', ')}). Use spawn only when no enemies are present and only in your round narration (not the opening). If you spawn, your narration MUST show exactly those monsters (same Thai names) appearing. Other creatures/NPCs you describe are harmless story characters, never enemies to fight. Never invent HP.
- You may give at most one reward item via "loot" using item ids: ${Object.keys(ITEMS).map(k => `${k} (${ITEMS[k].n})`).join(', ')} — only when it fits the story (searching, a chest, a grateful NPC).
- "hurt": only for players whose check FAILED or was PARTIAL this round because of a trap/hazard (amount 1–4), and only when no enemy attacked this round. Damage from enemies is ALREADY in the results — narrate every enemy attack exactly as its line says (HIT = it lands and hurts, misses = it misses).
- "move": set to a location id from WAYS ONWARD only when the players choose to go there (and no enemies remain); otherwise "". Moving to the boss lair starts the final battle.
- "clues": clues from CLUES THAT CAN BE EARNED HERE that a player earned THIS round, as [{"id":"","how":"trust|fear|force","why":"the exact action from the results that earned it"}]. Only when a player's action THIS round was specifically aimed at that clue (searching that exact thing, asking that exact NPC about it) AND succeeded. Never give clues as a bonus or for unrelated actions; usually [] — clues are rare and must be earned. When you give one, the narration MUST show the hero obtaining it.
- "npcs": attitude changes THIS round for NPCs present here, e.g. [{"id":"hermit","change":1}] when the heroes helped, convinced or impressed them (needs a successful check), or [{"id":"headman","change":-1}] when the heroes insulted, threatened, stole from or exposed them. Change is +1 or -1. Play each NPC according to their attitude.
- "killed": ids of NPCs present that the heroes actually killed this round (only if a player's action was clearly to kill them and succeeded). Killing is permanent.
- "reveal": location ids from WAYS ONWARD whose route the players learned this round (an NPC tells the way, or a successful scouting/search). The players then see it on their map. A map clue ("map") reveals everything.
- Make the world feel alive: NPCs have names, wants and secrets, react to how the heroes treat them, remember past events, and can change the story's ending.
- "pic": ONE English sentence (max 40 words) describing the single most striking picture of this moment for an illustrator. START with the exact place where the heroes are NOW (after any "move": the destination), saying indoors or outdoors, e.g. "Inside the dark flooded cargo hold below deck, …" — never describe a different place. Then light, creatures/NPCs and what they do. Describe creatures by appearance; when an NPC appears, name them and copy their gender and LOOKS exactly (e.g. "Lily the young woman gardener with short dark bob hair and a green jacket"). Show the heroes only as small figures seen from behind (never their faces) and never describe their clothing, armor or gear (the game adds that). No text in the picture.
- SPOTLIGHT: every character is a main character. Use their race, background, personality and looks in the story; NPCs react to them. Rotate attention: each round, give the character who did least recently a moment, a hook or a problem only they fit (e.g. a lock for the thief, a legend for the scholar, a stubborn merchant for the talker). Play personality quirks for fun.
- DESCRIBE THE PLACE: the players only know what you tell them. In the opening, and whenever the party arrives somewhere new (you set "move"), give one paragraph of what they see, hear and smell there: the layout, notable objects (crates, doors, chests, altars…), people present and the ways onward. Then end on what happens next.
- "options": 3 short Thai action ideas (max 8 words each) the players could try next — make them suit different characters in the party. Options may ONLY mention people, objects and places already described to the players in your narration (now or earlier) — never introduce new things in options.
Reply ONLY with JSON:
{"narration":"","npc":[{"name":"","line":""}],"spawn":[],"loot":[{"name":"player name","item":""}],"hurt":[{"name":"","amount":2,"reason":""}],"move":"","clues":[],"npcs":[{"id":"","change":0}],"reveal":[],"killed":[],"pic":"","options":["","",""]}`;
}
function context(r, nameOf) {
  return `ADVENTURE (${SEEDS[r.seed].n}): ${SEEDS[r.seed].s}
SECRET TWIST to weave in gradually (do not reveal at once): ${storyOf(r)?.twist || TWISTS[r.twist] || TWISTS[0]}
${storyText(r)}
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
Travelling / walking / heading to a place = type "none" (the story moves them; no roll). Talking to, asking help from or comforting an NPC = "check" CHA (dc 11); threatening or intimidating an NPC = "check" CHA (dc 12). NPCs listed under NPCs HERE are never enemies.
IMPORTANT: hitting, kicking, shooting, insulting, scaring or tricking anyone or anything that is NOT in the ENEMIES list (an NPC, an animal, a door, an object) is type "check" with target null (kick/push = STR, insult/intimidate/trick = CHA, aim/throw = DEX). Never redirect it to a listed enemy.
Set "bg": true only for a "check" that clearly uses the character's listed background expertise (they get a bonus); otherwise false.
Talking to a listed ENEMY: set "social": "sway" when they try to persuade, calm, reason with, show mercy to, apologise to or offer a deal to it; "taunt" when they insult, mock, shame or try to demoralise it (type "check", stat CHA). Otherwise "social": null.
If the text names the character's skill (by its quoted name) or says special move/skill, use type "skill". Drinking/using a potion, throwing a bomb or tying an amulet = "item".
For "check" choose the stat and DC: 8 easy, 11 medium, 14 hard, 17 very hard. Most sensible actions are easy or medium. Prefer the character's highest stat whenever it reasonably fits the action (e.g. a warrior forcing or climbing = STR, a rogue sneaking = DEX, a mage recalling lore = INT, a cleric persuading = CHA). Impossible or absurd claims (e.g. "I suddenly have a god sword", "I kill the boss instantly") → type "check", dc 30.
Reply ONLY JSON: {"actions":[{"id":"player id","type":"check","stat":"DEX","dc":12,"target":"enemy id or null","item":"item id or null","open":false,"bg":false,"social":null,"summary":"short English paraphrase"}]}`;

// ---------- งานแต่ละเฟส ----------
// คืน { parsed } สำหรับ resolve, { gm, meta } สำหรับ narrate/intro/ending
export async function parseActions(r, nameOf) {
  const free = Object.keys(r.acts).filter(id => r.acts[id].q === 'free' && alive(r).includes(id));
  if (!free.length) return {};
  const ens = liveEnemies(r).map(u => `${u}=${enemyName(r, u)}${MONSTERS[r.enemies[u].m].boss ? ' (BOSS)' : ''}`).join(', ') || 'none';
  const ST = storyOf(r); const allyId = ST && r.flags?.ally && !r.dead?.[ST.clues.ally.at] ? ST.clues.ally.at : null;
  const npcs = ST ? Object.entries(ST.npcs).filter(([id, n]) => !r.dead?.[id] && (n.at === r.node || id === allyId)).map(([, n]) => n.n).join(', ') : '';
  const user = `ENEMIES (id=name): ${ens}\nNPCs HERE (not enemies): ${npcs || 'none'}\nACTIONS:\n` + free.map(id => `id ${id} (${nameOf(id)}, ${CLASSES[r.chars[id].cls].n}, stats ${Object.keys(STAT_EN).map(s => s + (CLASSES[r.chars[id].cls][s] >= 0 ? '+' : '') + CLASSES[r.chars[id].cls][s]).join(' ')}, skill "${r.build?.[id]?.skn || CLASSES[r.chars[id].cls].skill.n}" = ${CLASSES[r.chars[id].cls].skill.d}${r.chars[id].cd > 0 ? ` (on cooldown ${r.chars[id].cd} rounds)` : ''}${BACKGROUNDS[r.chars[id].bg] ? `, background expertise: ${BACKGROUNDS[r.chars[id].bg].en}` : ''}): ${r.acts[id].text}`).join('\n');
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

// ตรวจผลที่ GM เสนอด้วย AI ผู้ช่วย (เรียกครั้งเดียว): เบาะแส (ผู้เล่นตั้งใจหาสิ่งนั้นจริงไหม) + ความสัมพันธ์ +1 (แอ็กชันเล็งไปที่ NPC คนนั้นจริงไหม)
// ความสัมพันธ์ −1 ไม่ต้องตรวจ • AI ล้ม = ไม่ให้เบาะแส/ไม่ให้ +1   คืน { clues:[{id,how}], npcs:[{id,change}] }
export async function verifyClues(r, list, npcList = []) {
  const ST = storyOf(r); const ids = (Array.isArray(list) ? list : []).map(c => typeof c === 'string' ? c : c?.id).filter(id => ST?.clues?.[id] && !r.flags?.[id]);
  const all = (Array.isArray(npcList) ? npcList : []).filter(x => x && ST?.npcs?.[x.id] && Math.sign(+x.change || 0));
  const neg = all.filter(x => +x.change < 0); const pos = [...new Set(all.filter(x => +x.change > 0).map(x => x.id))];
  if (!ids.length && !pos.length) return { clues: [], npcs: neg };
  try {
    const x = await chat('helper', 'You are a strict referee for a tabletop RPG. A clue may be awarded only if a player action THIS round was specifically aimed at obtaining that exact clue (searching that exact place/object, or getting that exact person to give it) and the roll succeeded (SUCCESS, CRIT or PARTIAL). Generic actions (calming people, asking for directions, looking around in general) do NOT earn specific clues. For each approved clue say HOW it was obtained: "trust" (kindness, help, persuasion, friendship), "fear" (intimidation, threats, blackmail) or "force" (robbing, torturing, killing or searching a body). An NPC attitude +1 may be approved only if a player action THIS round was aimed at that NPC (talking to, helping, gifting, protecting or impressing that person) and succeeded; threats, insults or actions aimed at someone else do NOT count. Reply ONLY JSON {"ok":[{"id":"clue id","how":"trust"}],"npcs":["approved npc id (the English id before =)"]}.',
      `CLUES PROPOSED:
${ids.map(id => `${id}: ${ST.clues[id].d}`).join(' || ') || 'none'}

NPC ATTITUDE +1 PROPOSED:
${pos.map(id => `${id} = ${ST.npcs[id].n}`).join(' || ') || 'none'}

THIS ROUND'S ACTIONS AND ROLLS:
${(r.pending?.lines || []).join(' || ')}`, { timeout: 20000 });
    const clues = (x.data?.ok || []).map(o => typeof o === 'string' ? { id: o, how: 'trust' } : o).filter(o => ids.includes(o?.id));
    const idOf = v => { const t = String(v || '').trim(); return pos.find(id => id === t || ST.npcs[id].n === t || (t && (t.includes(ST.npcs[id].n) || t.startsWith(id + ' ')))) || null; }; // บางทีตอบเป็นชื่อไทย
    const okN = [...new Set((x.data?.npcs || []).map(o => idOf(typeof o === 'string' ? o : o?.id || o?.name)).filter(Boolean))];
    return { clues, npcs: [...okN.map(id => ({ id, change: 1 })), ...neg] };
  } catch { return { clues: [], npcs: neg }; }
}

// ถาม GM นอกตา: GM ตอบเฉพาะสิ่งที่ตัวละครรับรู้ได้ตอนนี้ หรือไม่ยอมบอก (ความลับ/อนาคต/ของฟรี)  คืน { ok, answer }
export async function askGm(r, nameOf, id, q) {
  const last = [...(r.log || [])].reverse().find(e => e.k === 'gm');
  const sys = `You are the Game Master (an old grandpa storyteller) of a light Thai tabletop RPG. Tone: ${SEEDS[r.seed]?.tone || 'warm adventure'}. A player asks you a question between turns.
Decide yourself how to respond (mode):
- "answer": questions about what their character can perceive or reasonably know right now at the current location: what they see, hear and smell, obvious objects, people present and visible ways onward, what an NPC looks like, or how the rules work. Describe vividly but briefly, and stay consistent with what you narrated before and with the secret story map.
- "roll": when knowing the answer needs skill or luck — noticing something hidden or subtle, recalling lore, judging if someone is lying, reading old script, spotting a trap, guessing an NPC's mood. Pick the stat (STR body/force, DEX eyes/reflexes/stealth, INT knowledge/searching/noticing details, CHA reading people) and dc (8 easy, 11 medium, 14 hard, 17 very hard), and write BOTH outcomes: "pass" = what they learn (still never a secret, clue content or the twist — only useful perceivable detail or a hint toward an action) and "fail" = they notice nothing useful or misjudge it (in character, still atmospheric). Use roll for maybe 1 in 3 questions, not for obvious things.
- "decline": if the answer would reveal secrets, NPC hidden motives, clue contents, hidden routes, the twist or the future, or would give something for free. Decline in character, playfully, and hint at an action they could try (search, ask that person, scout…).
Your reply never changes the game: never grant items, clues, routes or results.
Write in natural Thai (no English), 1–3 short sentences, max 60 Thai words. Reply ONLY JSON {"mode":"answer|roll|decline","answer":"(for answer/decline)","stat":"INT","dc":12,"pass":"","fail":""}.`;
  const x = await chat('gm', sys, `${context(r, nameOf)}\n\nLAST NARRATION: ${String(last?.text || '').slice(0, 900)}\n\nQUESTION from ${nameOf(id)}: ${String(q).slice(0, 160)}`, { timeout: 30000 });
  const d = x.data || {}; const mode = String(d.mode || (d.answered === false ? 'decline' : 'answer')).toLowerCase();
  if (mode === 'roll' && d.pass && d.fail) return { roll: { stat: ['STR', 'DEX', 'INT', 'CHA'].includes(d.stat) ? d.stat : 'INT', dc: +d.dc || 12, pass: String(d.pass), fail: String(d.fail) } };
  const answer = String(d.answer || d.pass || '').trim();
  if (!answer) throw new Error('GM ไม่ตอบ');
  return { ok: mode !== 'decline', answer };
}

export async function narrate(r, nameOf) {
  let task;
  if (r.phase === 'intro') task = 'TASK: Open the adventure: set the first scene vividly, introduce a hook/NPC, and end with a question to the party. No dice this time.';
  else if (r.phase === 'ending' && r.ending) task = `TASK: The adventure is over. ENDING: "${r.ending.th}" — ${r.ending.d} ${r.bossEnd === 'mercy' ? 'The boss was talked down, not killed.' : r.bossEnd === 'broken' ? 'The boss lost its will after being taunted.' : ''} Write this ending as a satisfying epilogue (80–150 Thai words), mention the NPCs the heroes met and the clues they found, and tell each NPC's fate according to how they felt about the heroes (${(r.ending.npcs || []).filter(x => x.met).map(x => `${storyOf(r).npcs[x.id].n}: ${x.dead ? 'KILLED by the heroes' : 'attitude ' + x.v}`).join(', ') || 'none met'}), give each character a moment.${r.ending.grey ? ' The heroes were cruel (threats, force or killing): show that people now fear them — grey heroes, a bittersweet victory.' : ''} Set options to [].`;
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
