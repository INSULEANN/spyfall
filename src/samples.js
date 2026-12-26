// เสียงจากต้นแบบอัดจริง (ทำด้วย earshot ดูที่มาใน src/sfx/README.md) ไฟล์ชื่อ <ชื่อ><เทค>.webm
// โหลดเฉพาะเสียงของเกมที่เปิดอยู่ • ยังไม่โหลด/โหลดไม่ได้ = sfx.js เล่นเสียงสังเคราะห์เดิมแทน
let URLS = {};
try { URLS = import.meta.glob('./sfx/*.webm', { eager: true, query: '?url&no-inline', import: 'default' }); } catch { /* รันนอก vite (ทดสอบ logic) */ }
const TAKES = {};
Object.entries(URLS).forEach(([p, u]) => { const m = /\/([a-z]+)(\d+)\.webm$/.exec(p); if (m) (TAKES[m[1]] ||= []).push(u); });

// รูปแบบ: 'ชื่อ@วินาที*ความดัง;…' • ขึ้นต้นด้วย + = เล่นทำนองสังเคราะห์ของเกมพร้อมกัน
const CASINO = { start: 'shuffle;chips@.9', join: 'chips', click: 'chip', select: 'chip*1.2', vote: 'chips', confirm: 'chips', card: 'card*1.3', draw: 'card;card@.13', win: '+chips;chips@.3;applause@.5' };
const WOLF = { start: 'howl', join: 'owl', click: 'knock*.7', select: 'knock', vote: 'knock', confirm: 'knock;knock@.2', timeup: 'churchbell', right: '+rooster;birds@.6', wrong: 'bodyfall;thunder@.3' };
const SPY = { start: '+type;type@.3;type@.5;stamp@1.25*1.5', click: 'type*.8', select: 'type', vote: 'type;type@.11', confirm: 'stamp*1.5', right: '+stamp*1.5' };
const SHOW = { click: 'pop*.8', confirm: 'confirm', flip: 'flip', wrong: 'buzzer', enemy: 'buzzer;sack@.05', bomb: 'tense*.6;explosion@.4', win: '+cheer@.2;applause@.5' };
export const MAP = {
  all: {
    click: 'click', select: 'select*1.2', vote: 'knock', confirm: 'confirm', card: 'card', draw: 'flip', flip: 'flip', shuffle: 'shuffle', slam: 'whoosh;slam@.4*1.3', stamp: 'whoosh;stamp@.33*2',
    nope: 'buzzer', boom: '+explosion', count: 'tick*1.4', roll: 'dice', cash: 'cash', coin: 'coin', win: '+applause@.4', howl: 'howl', night: '+owl@.6', morning: '+rooster;birds@.7', death: 'bodyfall;churchbell@.7*.7',
    shot: 'gunshot', execute: 'gavel;gavel@.35;bodyfall@.8', march: 'steps*1.3', sabotage: 'explosion', tension: 'heartbeat*1.3', meow: 'meow*1.6;hiss@.9*1.3', reveal: '+whoosh*1.4',
    'rx😂': 'laugh', 'rx😱': 'gasp*1.4', 'rx👏': 'clap', 'rx🔥': 'fire', 'rx💀': 'dice*.7',
  },
  spyfall: { click: '', select: '', vote: '', confirm: '', timeup: '' },
  spy: SPY, insider: SPY,
  niti: { ...SPY, start: '+siren*.6;shutter@.8;shutter@1.1', join: 'shutter', select: 'card', flip: 'flip', vote: 'gavel;stamp@.25*1.4', reveal: '+type;type@.14;stamp@.4*1.6', win: '+siren*.4;applause@.4' },
  headword: { click: 'pop*.7', select: 'pop', vote: 'pop', confirm: 'pop;pop@.1', join: 'pop', start: '+pop;pop@.1;pop@.2', wrong: 'buzzer' },
  explore: { confirm: 'stamp*2', start: '+steps@.8', sabotage: 'explosion;pickaxe@.2' },
  werewolf: WOLF, snake: { ...WOLF, start: 'thunder;snake@.6', join: 'door', wrong: 'snake;bodyfall@.3' },
  cake: { click: 'pop*.6', select: 'pop*.8', vote: 'pop', sabotage: '+bite;bite@.4', execute: 'gavel;gavel@.35' },
  boom: { start: '+tape;sack@.7', join: 'sack', click: 'click', select: 'card', confirm: 'sack', draw: 'tape', card: 'card*1.2' },
  tam: { start: 'shuffle;slam@1', join: 'card', click: 'click', select: 'card', confirm: 'slam', card: 'card*1.4', draw: 'card' },
  deal: { click: 'click', select: 'card', confirm: 'stamp*2', yourTurn: 'bell', roll: 'dice', cash: 'cash', start: '+bell' },
  checkpoint: { start: 'whistle;siren@.5', join: 'whistle*.6', click: 'click', select: 'card', whistle: 'whistle', siren: 'siren', round: 'siren*.7', zip: 'zip', slam: 'cardoor', cash: 'cash', coin: 'coins', yourTurn: 'whistle', win: '+applause@.4;whistle@.5' },
  clue: SHOW, quiz: SHOW,
  kwai: { start: 'zap;zap@.18;zap@.36', join: 'zap*.7', click: 'key*.8', select: 'key', confirm: 'zap*.8', wrong: 'buzzer;zap', yourTurn: '+zap*.6' },
  draw: { start: '+pencil;pencil@.45', join: 'pencil', select: 'pencil', confirm: '+flip' },
  taak: { start: '+cloth;birds@.3', join: 'cloth', click: 'click', select: 'cloth', confirm: 'cloth*1.3', card: 'cloth' },
  sirai: { start: 'pencil;pencil@.35;pop@.7', join: 'pencil', click: 'click', select: 'pop*.6', confirm: 'pencil;pop@.25', place: 'pop*1.2;sack@.05*.7', wrong: 'whoosh;buzzer@.12*.8', tension: 'heartbeat*1.2', reveal: 'slam*.9;gasp@.25', ring: '+whoosh', ring2: '+whoosh', tally: '+applause*.7', win: '+cheer@.2;applause@.5' },
  dig: { start: 'shovel;shovel@.5;pickaxe@1', join: 'shovel', click: 'click', select: 'card', vote: 'knock', confirm: 'shovel', card: 'shovel', yourTurn: '+pickaxe*.7', win: '+coins@.3;applause@.6' },
  pics: { start: '+shutter;shutter@.3', join: 'shutter', confirm: 'shutter', card: 'card' },
  yadong: { start: 'pour;glasses@1.1', join: 'glasses*.7', click: 'chip', select: 'card', confirm: 'slam', yourTurn: 'glasses', liar: 'slam*1.4;gasp@.2', tension: 'gulp;heartbeat@.5*1.4', survive: '+glasses@.2', knock: 'bodyfall;glasses@.5' },
  pokdeng: CASINO, poker: CASINO,
};
const parse = s => s.replace(/^\+/, '').split(';').map(p => { const m = /^([a-z]+)(?:@([\d.]+))?(?:\*([\d.]+))?$/.exec(p); return m && { f: m[1], at: +(m[2] || 0), g: +(m[3] || 1) }; }).filter(Boolean);
export const plan = (theme, name, own) => { const s = MAP[theme]?.[name] ?? (own ? '' : MAP.all[name]); return s ? { synth: s[0] === '+', parts: parse(s) } : null; };

const bufs = new Map(), last = {};
const load = (c, u) => { if (bufs.has(u)) return; bufs.set(u, null); fetch(u).then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => bufs.set(u, b)).catch(() => setTimeout(() => bufs.delete(u), 15000)); };
export function preload(c, theme) { if (!c) return; if (!MAP[theme]) { ['click', 'select', 'confirm'].forEach(n => parse(MAP.all[n]).forEach(p => (TAKES[p.f] || []).forEach(u => load(c, u)))); return; } [MAP.all, MAP[theme]].forEach(m => Object.values(m).forEach(s => s && parse(s).forEach(p => (TAKES[p.f] || []).forEach(u => load(c, u))))); }
// คืน true เมื่อเล่นครบทุกชิ้น • หลายเทค: ไม่เล่นเทคเดิมซ้ำติดกัน
export function playParts(c, dest, parts, pitch) {
  const pick = parts.map(p => { const l = (TAKES[p.f] || []).filter(u => bufs.get(u)); if (!l.length) return null; const o = l.length > 1 ? l.filter(u => u !== last[p.f]) : l; const u = o[Math.floor(Math.random() * o.length)]; last[p.f] = u; return bufs.get(u); });
  if (pick.some(b => !b)) { parts.forEach(p => (TAKES[p.f] || []).forEach(u => load(c, u))); return false; }
  parts.forEach((p, i) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = pick[i]; s.playbackRate.value = pitch; g.gain.value = p.g * (0.9 + Math.random() * 0.15); s.connect(g); g.connect(dest); s.start(c.currentTime + p.at); });
  return true;
}
export const sampleNames = () => Object.keys(TAKES);
