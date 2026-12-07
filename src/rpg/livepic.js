// นิทานลูกเต๋า — เจนภาพสดด้วย ComfyUI ในคอมของเจ้าของห้อง (http://127.0.0.1:8188)
// ต้องเปิด ComfyUI ด้วย C:\AI\start_comfy_rpg.bat (มี --enable-cors-header ให้เว็บเรียกได้)
// ภาพที่ได้ย่อเป็น webp แล้วเก็บที่ rpgpic/{ห้อง}/{key} ให้ทุกคนโหลด (แยกจาก rooms/ เพื่อไม่ให้ห้องหนัก)
import { ref, get, set, remove } from 'firebase/database';
import { SEEDS, MONSTERS, CLASSES, RACES } from './data.js';
import { storyOf } from './story.js';

const COMFY = 'http://127.0.0.1:8188';
const STYLE = 'painted storybook illustration, gouache, rich colours, soft brush texture, cinematic wide shot. ';
const END = ' No text, no letters, no modern clothes.';
const W = 960, H = 640;

const withTimeout = (ms) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return { signal: ac.signal, done: () => clearTimeout(t) }; };
async function cfetch(path, opt = {}, ms = 4000) {
  const to = withTimeout(ms);
  try { const res = await fetch(COMFY + path, { ...opt, signal: to.signal }); if (!res.ok) throw new Error('comfy ' + res.status); return res; } finally { to.done(); }
}

let okAt = 0, okVal = false;
export async function comfyOk() {
  if (Date.now() - okAt < 30000) return okVal;
  try { await cfetch('/system_stats', {}, 1500); okVal = true; } catch { okVal = false; }
  okAt = Date.now(); return okVal;
}

// prompt ภาษาอังกฤษ: สไตล์ + สถานที่ตอนนี้ (มาก่อน — FLUX ให้น้ำหนักคำต้น ๆ) + ภาพที่ AI ขอ + มอนสเตอร์ + ฮีโร่ + บรรยากาศรวมของแมพ (ท้ายสุด)
// node = จุดที่ภาพควรอยู่ (ถ้ารอบนี้เดินทาง = ปลายทาง)
export function picPrompt(r, pic, monsterIds = [], node) {
  const S = SEEDS[r.seed] || {}; const N = storyOf(r)?.nodes?.[node || r.node];
  const mons = [...new Set(monsterIds)].filter(m => MONSTERS[m]).map(m => `${MONSTERS[m].d}`).join('; ');
  // ลุคฮีโร่ตายตัวตามอาชีพ → ชุด/เกราะเหมือนเดิมทุกภาพ
  const party = Object.keys(r.chars || {}).filter(id => !r.gone?.[id]).map(id => heroLook(r, id)).filter(Boolean);
  const heroes = party.length ? ` The heroes (adult adventurers, seen from behind, faces hidden) are exactly: ${party.join('; ')}.` : '';
  const where = N ? `Location: ${N.d} ` : `Setting: ${S.look || ''}. `;
  return STYLE + where + `Scene: ${String(pic).slice(0, 400)}` + (mons ? ` Creatures look like: ${mons}.` : '') + heroes + END; // รู้สถานที่แล้ว = ไม่ใส่ฉากรวมของแมพ (กันภาพหลุดไปที่อื่น เช่น ดาดฟ้ากลางพายุ)
}
// ลุคฮีโร่ = เผ่า + ชุดตามอาชีพ + รูปลักษณ์ที่ผู้เล่นพิมพ์ (แปลอังกฤษแล้ว)
export function heroLook(r, id) {
  const c = r.chars?.[id]; const C = CLASSES[c?.cls]; if (!C) return '';
  const race = RACES[c.race]?.look; const own = r.lookEn?.[id];
  return (race && race !== 'human' ? `a ${race}: ` : '') + C.look + (own ? `, ${own}` : '');
}
// ภาพหน้าตัวละคร (แนวตั้ง) — เจนบนคอมเจ้าของห้องหลังเริ่มเรื่อง เก็บที่ rpgpic/{ห้อง}/p{n}
export async function makePortrait(db, roomCode, r, id, n) {
  try {
    if (!(await comfyOk())) return null;
    const prompt = STYLE.replace('cinematic wide shot', 'character portrait, upper body, facing the viewer') + `Fantasy hero: ${heroLook(r, id)}. Plain softly painted background.` + END;
    const url = await genPic(prompt, { seed: picSeed(roomCode, r) + n, w: 512, h: 640, out: 320 });
    if (!url) return null;
    const key = 'p' + n + Date.now().toString(36);
    await set(ref(db, `rpgpic/${roomCode}/${key}`), url); cache.set(`${roomCode}/${key}`, url);
    return key;
  } catch (e) { console.warn('portrait', e); return null; }
}
// seed เดียวตลอดเกม (ต่อห้อง/ต่อรอบเกม) → สไตล์ภาพนิ่งขึ้น
export const picSeed = (roomCode, r) => { let h = 5381; for (const ch of `${roomCode}|${r.number}|${r.seed}`) h = (h * 33 + ch.charCodeAt(0)) % 2147483647; return h; };

function workflow(prompt, seed, W = 960, H = 640) {
  return {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'flux-2-klein-4b.safetensors', weight_dtype: 'default' } },
    2: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'flux2', device: 'default' } },
    3: { class_type: 'VAELoader', inputs: { vae_name: 'flux2-vae.safetensors' } },
    4: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: prompt } },
    5: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['4', 0] } },
    6: { class_type: 'CFGGuider', inputs: { model: ['1', 0], positive: ['4', 0], negative: ['5', 0], cfg: 1 } },
    7: { class_type: 'RandomNoise', inputs: { noise_seed: seed } },
    8: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } },
    9: { class_type: 'Flux2Scheduler', inputs: { steps: 4, width: W, height: H } },
    10: { class_type: 'EmptyFlux2LatentImage', inputs: { width: W, height: H, batch_size: 1 } },
    11: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['7', 0], guider: ['6', 0], sampler: ['8', 0], sigmas: ['9', 0], latent_image: ['10', 0] } },
    12: { class_type: 'VAEDecode', inputs: { samples: ['11', 0], vae: ['3', 0] } },
    13: { class_type: 'PreviewImage', inputs: { images: ['12', 0] } }, // ไฟล์ชั่วคราว ไม่รกโฟลเดอร์ output
  };
}

// คืน data URL (webp) หรือ null ถ้าไม่ทัน/ไม่มี ComfyUI
export async function genPic(prompt, { timeout = 20000, seed, w, h, out = 800 } = {}) {
  const t0 = Date.now();
  const body = JSON.stringify({ prompt: workflow(prompt, seed ?? Math.floor(Math.random() * 2 ** 40), w, h) });
  const { prompt_id: pid } = await (await cfetch('/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })).json();
  let img = null;
  while (Date.now() - t0 < timeout) {
    await new Promise(res => setTimeout(res, 400));
    const h = (await (await cfetch('/history/' + pid)).json())[pid];
    if (!h) continue;
    if (h.status?.status_str === 'error') throw new Error('comfy error');
    img = Object.values(h.outputs || {}).flatMap(o => o.images || [])[0];
    if (img) break;
  }
  if (!img) { cfetch('/interrupt', { method: 'POST' }).catch(() => {}); return null; }
  const q = new URLSearchParams({ filename: img.filename, subfolder: img.subfolder || '', type: img.type || 'temp' });
  const blob = await (await cfetch('/view?' + q, {}, 8000)).blob();
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas'); c.width = out; c.height = Math.round(out * bmp.height / bmp.width);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', 0.72);
}

// เจน + อัปโหลด คืน key (หรือ null) — ไม่โยน error
export async function makePic(db, roomCode, r, pic, monsterIds, node) {
  try {
    if (!pic || !(await comfyOk())) return null;
    const url = await genPic(picPrompt(r, pic, monsterIds, node), { seed: picSeed(roomCode, r) + (r.turn || 0) * 7919 + (r.phase === 'ending' ? 104729 : 0) }); // seed เปลี่ยนทุกภาพ
    if (!url) return null;
    const key = Date.now().toString(36);
    await set(ref(db, `rpgpic/${roomCode}/${key}`), url);
    cache.set(`${roomCode}/${key}`, url);
    return key;
  } catch (e) { console.warn('livepic', e); return null; }
}
export const clearPics = (db, roomCode) => remove(ref(db, `rpgpic/${roomCode}`)).catch(() => {});

const cache = new Map();
export async function loadPic(db, roomCode, key) {
  const k = `${roomCode}/${key}`;
  if (!cache.has(k)) cache.set(k, get(ref(db, `rpgpic/${k}`)).then(s => s.val()).catch(() => null));
  return cache.get(k);
}
