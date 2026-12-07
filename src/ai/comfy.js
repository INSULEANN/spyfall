// เจนภาพสดด้วย ComfyUI (FLUX.2 Klein 4B) ในคอมของเจ้าของห้อง (http://127.0.0.1:8188) — ใช้ได้กับทุกเกม
// ต้องเปิด ComfyUI ด้วย C:\AI\start_comfy_rpg.bat (มี --enable-cors-header ให้เว็บ boardgametbaan เรียกได้)
// เทสบน localhost ต้องเปิด ComfyUI ใหม่ให้ CORS รับ origin ของ dev ด้วย
// ภาพที่ได้ย่อเป็น webp แล้วเก็บที่ aipic/{ห้อง}/{key} ให้ทุกคนโหลด (แยกจาก rooms/ เพื่อไม่ให้ห้องหนัก)
import { ref, get, set, remove } from 'firebase/database';

const COMFY = import.meta.env?.DEV ? '/comfy' : 'http://127.0.0.1:8188'; // dev ผ่าน proxy ใน vite.config.js
const PATH = 'aipic';
const cache = new Map();

const withTimeout = (ms) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); return { signal: ac.signal, done: () => clearTimeout(t) }; };
async function cfetch(path, opt = {}, ms = 4000) {
  const to = withTimeout(ms);
  try { const res = await fetch(COMFY + path, { ...opt, signal: to.signal }); if (!res.ok) throw new Error('comfy ' + res.status); return res; } finally { to.done(); }
}

// ComfyUI เปิดอยู่ไหม (จำผลไว้ 30 วิ)
let okAt = 0, okVal = false;
export async function comfyOk() {
  if (Date.now() - okAt < 30000) return okVal;
  try { await cfetch('/system_stats', {}, 1500); okVal = true; } catch { okVal = false; }
  okAt = Date.now(); return okVal;
}

// seed คงที่จากข้อความ (เช่น `${ห้อง}|${รอบ}`) → สไตล์ภาพนิ่งตลอดเกม
export const seedOf = (s) => { let h = 5381; for (const ch of String(s)) h = (h * 33 + ch.charCodeAt(0)) % 2147483647; return h; };

function workflow(prompt, seed, W, H) {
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

// prompt ภาษาอังกฤษ (FLUX ให้น้ำหนักคำต้น ๆ มากกว่า) → คืน data URL (webp กว้าง out px) หรือ null ถ้าไม่ทัน
export async function genPic(prompt, { timeout = 20000, seed, w = 960, h = 640, out = 800 } = {}) {
  return runFlow(workflow(prompt, seed ?? Math.floor(Math.random() * 2 ** 40), w, h), timeout, out);
}

// ---------- ภาพร่าง → ภาพสวย (ใช้ภาพร่างเป็นภาพอ้างอิงของ FLUX.2 Klein: ยึดโครงร่างเดิม ให้ AI ตีความเองว่าคือรูปอะไร) ----------
// prompt บอกได้แค่สไตล์ภาพ ห้ามบอกว่าเป็นรูปอะไร
async function upload(dataUrl, name) {
  const blob = await (await fetch(dataUrl)).blob();
  const fd = new FormData(); fd.append('image', blob, name); fd.append('overwrite', 'true');
  const r = await (await cfetch('/upload/image', { method: 'POST', body: fd }, 8000)).json();
  return r.subfolder ? `${r.subfolder}/${r.name}` : r.name;
}
function sketchFlow(img, prompt, seed, W, H) {
  return {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'flux-2-klein-4b.safetensors', weight_dtype: 'default' } },
    2: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'flux2', device: 'default' } },
    3: { class_type: 'VAELoader', inputs: { vae_name: 'flux2-vae.safetensors' } },
    20: { class_type: 'LoadImage', inputs: { image: img } },
    21: { class_type: 'VAEEncode', inputs: { pixels: ['20', 0], vae: ['3', 0] } },
    4: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: prompt } },
    23: { class_type: 'ReferenceLatent', inputs: { conditioning: ['4', 0], latent: ['21', 0] } },
    5: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['23', 0] } },
    6: { class_type: 'CFGGuider', inputs: { model: ['1', 0], positive: ['23', 0], negative: ['5', 0], cfg: 1 } },
    7: { class_type: 'RandomNoise', inputs: { noise_seed: seed } },
    8: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } },
    9: { class_type: 'Flux2Scheduler', inputs: { steps: 4, width: W, height: H } },
    10: { class_type: 'EmptyFlux2LatentImage', inputs: { width: W, height: H, batch_size: 1 } },
    11: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['7', 0], guider: ['6', 0], sampler: ['8', 0], sigmas: ['9', 0], latent_image: ['10', 0] } },
    12: { class_type: 'VAEDecode', inputs: { samples: ['11', 0], vae: ['3', 0] } },
    13: { class_type: 'PreviewImage', inputs: { images: ['12', 0] } },
  };
}
// dataUrl ภาพร่าง (สัดส่วน 3:2) → data URL webp หรือ null
export async function genFromSketch(prompt, dataUrl, { timeout = 30000, seed, w = 768, h = 512, out = 768, name = 'sketch.png' } = {}) {
  const img = await upload(dataUrl, name);
  return runFlow(sketchFlow(img, prompt, seed ?? Math.floor(Math.random() * 2 ** 40), w, h), timeout, out);
}
async function runFlow(flow, timeout, out) {
  const t0 = Date.now();
  const { prompt_id: pid } = await (await cfetch('/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: flow }) })).json();
  let img = null;
  while (Date.now() - t0 < timeout) {
    await new Promise(res => setTimeout(res, 400));
    const hist = (await (await cfetch('/history/' + pid)).json())[pid];
    if (!hist) continue;
    if (hist.status?.status_str === 'error') throw new Error('comfy error');
    img = Object.values(hist.outputs || {}).flatMap(o => o.images || [])[0];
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
// เก็บ data URL ที่มีอยู่แล้ว (เช่น ภาพร่างของผู้เล่น) ขึ้น Firebase คืน key
export async function savePic(db, roomCode, key, url) {
  await set(ref(db, `${PATH}/${roomCode}/${key}`), url); cache.set(`${roomCode}/${key}`, url); return key;
}

// เจน + อัปโหลดขึ้น Firebase คืน key (หรือ null) — ไม่โยน error (เกมเล่นต่อได้แม้ไม่มีภาพ)
export async function makePic(db, roomCode, prompt, opt = {}) {
  try {
    if (!prompt || !(await comfyOk())) return null;
    const url = await genPic(prompt, opt);
    if (!url) return null;
    const key = (opt.prefix || '') + Date.now().toString(36);
    await set(ref(db, `${PATH}/${roomCode}/${key}`), url);
    cache.set(`${roomCode}/${key}`, url);
    return key;
  } catch (e) { console.warn('comfy', e); return null; }
}
export async function loadPic(db, roomCode, key) {
  const k = `${roomCode}/${key}`;
  if (!cache.has(k)) cache.set(k, get(ref(db, `${PATH}/${k}`)).then(s => s.val()).catch(() => null));
  return cache.get(k);
}
export const clearPics = (db, roomCode) => remove(ref(db, `${PATH}/${roomCode}`)).catch(() => {});
