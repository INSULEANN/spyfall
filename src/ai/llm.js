// เรียก AI (LLM) ผ่าน Cloudflare Worker (../rpg-gm-worker) ที่เก็บ API key ไว้ — ใช้ได้กับทุกเกม
// role: 'gm' = Gemini (ตัวหลัก, ตอบยาว) • 'helper' = Groq gpt-oss-120b (เร็ว, งานสั้น) — worker สลับไปอีกตัวเองถ้าตัวหนึ่งล่ม
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const PROD_API = 'https://rpg-gm.rpg-gm-worker.workers.dev';
// เครื่อง dev (localhost) ใช้ worker ในเครื่อง (npx wrangler dev ที่ :8787) • ที่อื่นใช้ตัวจริงบน Cloudflare
export const AI_API = import.meta.env?.VITE_RPG_API || (LOCAL ? `http://${location.hostname}:8787` : PROD_API);

// ส่ง system + user แล้วได้ { text, data(JSON ที่ parse แล้ว ถ้า json:true), ... }
export async function chat(role, system, user, { timeout = 45000, json = true } = {}) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeout);
  try {
    const res = await fetch(AI_API + '/chat', { method: 'POST', signal: ac.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, system, messages: [{ role: 'user', content: user }], json }) });
    const r = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(r.error || 'HTTP ' + res.status);
    if (json) r.data = parseJson(r.text);
    return r;
  } finally { clearTimeout(t); }
}
export function parseJson(t) {
  try { return JSON.parse(t); } catch { /* ลองตัดเอาเฉพาะ {...} */ }
  const m = String(t).match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch { /* */ } }
  throw new Error('AI ตอบไม่ใช่ JSON');
}
