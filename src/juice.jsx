// ชั้นเอฟเฟกต์ภาพกลาง: ฟังชื่อเสียงจาก sfx.js แล้วเล่นภาพคู่กัน ทุกเกมจึงได้เอฟเฟกต์โดยไม่ต้องแก้ทีละเกม
// • อนุภาควาดบน canvas ผืนเดียว วนเฟรมเฉพาะตอนมีอนุภาค • ปิดได้จากแผงปรับเสียง • เคารพ prefers-reduced-motion
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { onSfx } from './sfx.js';

// อนุภาคประจำเกม: ตัวอักษร/รูปทรงที่ปลิวตอนกดและตอนชนะ
const GLYPHS = { pokdeng: '♠♥♦♣', poker: '♠♥♦♣', yadong: '♠♥♦♣', quiz: '?!', niti: '?!', headword: '?!', kwai: '⚡', spyfall: '✦', explore: '✦', werewolf: '✦', snake: '✦' };
const MAX = 260;
const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = (a, b) => a + Math.random() * (b - a);

function engine(cv) {
  const g = cv.getContext('2d'); let ps = [], raf = 0, last = 0;
  const size = () => { if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; } };
  const frame = t => {
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t;
    g.clearRect(0, 0, cv.width, cv.height);
    ps = ps.filter(p => (p.age += dt) < p.life);
    for (const p of ps) {
      if (p.age < 0) continue;
      const k = p.age / p.life;
      if (p.ring) { g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = p.c; g.lineWidth = 3 * (1 - k) + 0.5; g.beginPath(); g.arc(p.x, p.y, p.s * (1 - Math.pow(1 - k, 3)), 0, 6.283); g.stroke(); continue; }
      const drag = Math.pow(p.drag, dt * 60); p.vx *= drag; p.vy = p.vy * drag + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.globalAlpha = k < 0.65 ? 1 : (1 - k) / 0.35; g.fillStyle = p.c;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r);
      if (p.ch) { g.font = `700 ${p.s * 2.6}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.ch, 0, 0); }
      else if (p.paper) { g.scale(1, Math.cos(p.age * p.spin)); g.fillRect(-p.s, -p.s * 0.55, p.s * 2, p.s * 1.1); }
      else { g.beginPath(); g.arc(0, 0, p.s * (1 - k * 0.6), 0, 6.283); g.fill(); }
      g.restore();
    }
    g.globalAlpha = 1;
    if (ps.length) raf = requestAnimationFrame(frame); else { raf = 0; g.clearRect(0, 0, cv.width, cv.height); }
  };
  const add = l => { size(); ps.push(...l); if (ps.length > MAX) ps = ps.slice(-MAX); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  return {
    burst(x, y, n, cs, o = {}) {
      const { sp = 260, up = 0, grav = 520, life = 0.8, size: s = 4, paper = false, glyph = '', spread = 6.283, dir = 0, delay = 0 } = o;
      add(Array.from({ length: n }, (_, i) => { const a = dir + R(-spread / 2, spread / 2), v = sp * R(0.35, 1);
        return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, grav, drag: 0.965, age: -delay, life: life * R(0.6, 1.1), s: s * R(0.6, 1.3), r: R(0, 6), vr: R(-7, 7), spin: R(5, 13), c: cs[i % cs.length], paper, ch: glyph && i % 3 === 0 ? glyph[Math.floor(Math.random() * glyph.length)] : '' }; }));
    },
    ring(x, y, c, s = 60, life = 0.5) { add([{ x, y, c, s, life, age: 0, ring: 1 }]); },
    stop() { cancelAnimationFrame(raf); ps = []; raf = 0; },
  };
}

// พื้นหลังมีมิติ: ไฟส่องจากบน ขอบมืด เม็ดฟิล์ม • ขยับตามเมาส์นิดเดียว
export function StageLight() {
  const el = useRef(null);
  useEffect(() => {
    if (still() || !matchMedia('(hover:hover)').matches) return;
    let raf = 0, e = null;
    const go = () => { raf = 0; const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      if (el.current) el.current.style.transform = `translate(${x * 46}px,${y * 22}px)`;
      const b = document.querySelector('.backdrop svg'); if (b) b.style.transform = `translate(${-x * 22}px,${-y * 8}px) scale(1.03)`; };
    const mv = v => { e = v; if (!raf) raf = requestAnimationFrame(go); };
    addEventListener('pointermove', mv, { passive: true });
    return () => { removeEventListener('pointermove', mv); cancelAnimationFrame(raf); };
  }, []);
  return <div className="stage-light" aria-hidden="true"><i ref={el} /></div>;
}

export function Juice({ on, theme, name, emoji, start }) {
  const cv = useRef(null); const eng = useRef(null); const seq = useRef(0); const th = useRef(theme); th.current = theme;
  const [edge, setEdge] = useState(null);      // ขอบจอเรือง: turn | bad | good | tick
  const [splash, setSplash] = useState(null);  // ป้ายเปิดเกม
  useEffect(() => {
    if (!on || still()) return;
    const E = eng.current = engine(cv.current); let ptr = { x: 0, y: 0, t: 0 }; const tm = [];
    const down = e => { ptr = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    addEventListener('pointerdown', down, { passive: true, capture: true });
    let glowAt = 0;
    const glow = k => { const now = performance.now(); if (now - glowAt < 350) return; glowAt = now; const id = ++seq.current; setEdge({ k, id }); tm.push(setTimeout(() => setEdge(v => v?.id === id ? null : v), 1300)); };
    // จอสั่นแบบสะสมแรง (trauma²): เรื่องเล็กแทบไม่ขยับ ระเบิดสั่นจริง • ผลรวมคลื่นไซน์ ไม่ใช่สุ่มทุกเฟรม • จบที่ตำแหน่งเดิมเสมอ
    let tr = 0, trAt = 0;
    const shake = add => { const now = performance.now(); tr = Math.min(1, Math.max(0, tr - (now - trAt) / 1000 * 1.4) + add); trAt = now;
      const p = document.querySelector('.in-game .game-panel'); if (!p?.animate) return; const T0 = tr, dur = T0 / 1.4; const n = Math.max(8, Math.round(dur * 60));
      p.getAnimations().filter(a => a.id === 'jz').forEach(a => a.cancel());
      p.animate(Array.from({ length: n + 1 }, (_, i) => { const t = i / n * dur, k = Math.pow(Math.max(0, T0 - 1.4 * t), 2), w = t * 30; return { transform: `translate(${(13 * k * Math.sin(w * 1.7)).toFixed(2)}px,${(9 * k * Math.sin(w * 2.3)).toFixed(2)}px) rotate(${(0.7 * k * Math.sin(w * 1.1)).toFixed(3)}deg)` }; }), { duration: dur * 1000, id: 'jz' }); };
    const off = onSfx(n => {
      if (document.hidden) return;
      const cs = getComputedStyle(document.documentElement); const a = cs.getPropertyValue('--accent').trim() || '#ffc965', b = cs.getPropertyValue('--accent-2').trim() || a;
      const pal = [a, b, '#fff']; const gl = GLYPHS[th.current] || ''; const W = innerWidth, H = innerHeight; const near = performance.now() - ptr.t < 500;
      if (n === 'click' || n === 'select' || n === 'vote' || n === 'place' || n === 'card' || n === 'draw') { if (near) { E.ring(ptr.x, ptr.y, a, n === 'click' ? 26 : 38, 0.38); if (n !== 'click') E.burst(ptr.x, ptr.y, 7, pal, { sp: 170, life: 0.5, size: 2.6, grav: 260 }); } }
      else if (n === 'confirm') { if (near) { E.ring(ptr.x, ptr.y, a, 90, 0.55); E.burst(ptr.x, ptr.y, 20, pal, { sp: 340, life: 0.75, size: 3.4, glyph: gl }); } }
      else if (n === 'yourTurn' || n === 'turn') {
        glow('turn');
        tm.push(setTimeout(() => { const q = document.querySelector('.phase.me,.turn-banner.me,.clue-turn.me,.ct-act')?.getBoundingClientRect(); if (q?.width) { E.burst(q.left + 14, q.top + q.height / 2, 12, pal, { sp: 300, dir: -2.2, spread: 1.3, size: 3.4, glyph: gl }); E.burst(q.right - 14, q.top + q.height / 2, 12, pal, { sp: 300, dir: -0.95, spread: 1.3, size: 3.4, glyph: gl }); } }, 120));
      }
      else if (n === 'right' || n === 'stageOk' || n === 'survive' || n === 'approved') { glow('good'); E.burst(W / 2, H * 0.42, 40, ['#5fd38d', a, '#fff'], { sp: 560, life: 1.1, size: 5, paper: true }); }
      else if (n === 'win') { glow('good'); [[0.22, 0.34], [0.78, 0.3], [0.5, 0.22], [0.34, 0.2], [0.68, 0.42]].forEach(([x, y], i) => E.burst(W * x, H * y, 34, i % 2 ? pal : ['#ffd76a', '#ff5f8f', '#6fb7ff', '#7fe08a'], { sp: 520, life: 1.5, size: 4.6, paper: i % 2 === 0, glyph: i % 2 ? gl : '', grav: 300, delay: i * 0.28 })); }
      else if (n === 'wrong' || n === 'lose' || n === 'rejected' || n === 'enemy' || n === 'liar') { glow('bad'); shake(0.55); }
      else if (n === 'boom' || n === 'sabotage' || n === 'shot' || n === 'bomb') { glow('bad'); shake(1); E.burst(W / 2, H * 0.45, 40, ['#ff7a1a', '#ffd76a', '#5a4a44'], { sp: 700, life: 0.9, size: 6 }); E.ring(W / 2, H * 0.45, '#ffb347', 380, 0.6); }
      else if (n === 'slam' || n === 'stamp' || n === 'execute' || n === 'knock' || n === 'meow') shake(0.5);
      else if (n === 'timeup') glow('bad');
      else if (n === 'cash' || n === 'coin') E.burst(near ? ptr.x : W / 2, near ? ptr.y : H * 0.45, n === 'coin' ? 8 : 24, ['#ffd76a', '#f5c451', '#fff3b0'], { sp: 420, up: 160, life: 1, size: 5 });
      else if (n === 'tick' && document.querySelector('.asheet .tring.low,.me .tring.low,.ct-act .tring.low')) glow('tick');
    });
    return () => { off(); removeEventListener('pointerdown', down, { capture: true }); tm.forEach(clearTimeout); E.stop(); };
  }, [on]);
  useEffect(() => { if (!start || !on || still() || Date.now() - +start.split(':')[1] > 3000) return; setSplash(start); const t = setTimeout(() => setSplash(null), 1500); return () => { clearTimeout(t); setSplash(null); }; }, [start, on]);
  if (!on || typeof document === 'undefined') return null;
  return createPortal(<div className="juice" aria-hidden="true">
    {edge && <i key={edge.id} className={'jz-edge ' + edge.k} />}
    <canvas ref={cv} />
    {splash && <div className="jz-start" key={splash}><span><em>{emoji}</em><b>{name}</b></span></div>}
  </div>, document.body);
}
