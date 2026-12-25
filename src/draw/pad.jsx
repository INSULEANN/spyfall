// กระดานวาดรูป: ปากกา ยางลบ ถังสี เส้นตรง สี่เหลี่ยม วงรี • สี 18 สี • ขนาด 5 ระดับ • ย้อนกลับ/ทำซ้ำ • ล้างกระดาน
// ขนาดภาพจริง 768×512 (3:2 เท่ากับที่ส่งให้ ComfyUI) แสดงผลยืดตามความกว้างจอ
// คีย์ลัด: B ปากกา • E ยางลบ • F ถังสี • L เส้น • R สี่เหลี่ยม • O วงรี • Ctrl+Z / Ctrl+Y • [ ] ขนาด
import { PaintBucket } from 'lucide-react';
import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';

export const PAD_W = 768, PAD_H = 512;
const COLORS = ['#000000', '#5b5b5b', '#a8a8a8', '#ffffff', '#7a3b12', '#c8823c', '#e53935', '#ff7aa8', '#ff8f1f', '#ffd21f',
  '#8fd14f', '#1e9e45', '#28c7c7', '#1e88e5', '#1a3fa8', '#8e44ff', '#d94fd1', '#f5d0a9'];
const SIZES = [3, 6, 12, 22, 40];
const TOOLS = [
  { k: 'pen', e: '✏️', n: 'ปากกา', key: 'b' }, { k: 'eraser', e: '🧽', n: 'ยางลบ', key: 'e' }, { k: 'fill', e: <PaintBucket className="dr-bucket" size={22} aria-hidden="true" />, n: 'ถังสี', key: 'f' },
  { k: 'line', e: '📏', n: 'เส้นตรง', key: 'l' }, { k: 'rect', e: '⬜', n: 'สี่เหลี่ยม', key: 'r' }, { k: 'ellipse', e: '⚪', n: 'วงรี', key: 'o' },
];
const MAX_UNDO = 40;

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
// ถังสี: scanline flood fill (ยอมสีต่างนิดหน่อยเพื่อกลืนขอบเส้นที่ลบรอยหยัก)
function flood(ctx, x0, y0, color) {
  const img = ctx.getImageData(0, 0, PAD_W, PAD_H); const d = img.data;
  const i0 = (y0 * PAD_W + x0) * 4; const [tr, tg, tb] = [d[i0], d[i0 + 1], d[i0 + 2]]; const [fr, fg, fb] = hex(color);
  if (Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 6) return false;
  const TOL = 90; const same = i => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) <= TOL;
  const seen = new Uint8Array(PAD_W * PAD_H); const st = [x0, y0];
  while (st.length) {
    const y = st.pop(); let x = st.pop();
    while (x >= 0 && !seen[y * PAD_W + x] && same((y * PAD_W + x) * 4)) x--;
    x++; let up = false, dn = false;
    while (x < PAD_W && !seen[y * PAD_W + x] && same((y * PAD_W + x) * 4)) {
      const p = y * PAD_W + x; seen[p] = 1; const i = p * 4; d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      if (y > 0) { const q = p - PAD_W; const ok = !seen[q] && same(q * 4); if (ok && !up) { st.push(x, y - 1); up = true; } else if (!ok) up = false; }
      if (y < PAD_H - 1) { const q = p + PAD_W; const ok = !seen[q] && same(q * 4); if (ok && !dn) { st.push(x, y + 1); dn = true; } else if (!ok) dn = false; }
      x++;
    }
  }
  ctx.putImageData(img, 0, 0); return true;
}

export const DrawPad = forwardRef(function DrawPad({ disabled, onChange }, api) {
  const cv = useRef(null), ov = useRef(null);
  const [tool, setTool] = useState('pen'); const [color, setColor] = useState('#000000'); const [size, setSize] = useState(1);
  const undo = useRef([]), redo = useRef([]); const dirty = useRef(false); const [, bump] = useState(0);
  const st = useRef(null); // ลากอยู่: { x, y, pts }
  const ctx = () => cv.current.getContext('2d', { willReadFrequently: true });

  useEffect(() => { const c = ctx(); c.fillStyle = '#fff'; c.fillRect(0, 0, PAD_W, PAD_H); }, []);
  useImperativeHandle(api, () => ({
    data: () => cv.current.toDataURL('image/webp', 0.85),
    blank: () => !dirty.current,
  }));
  const snap = () => { undo.current.push(ctx().getImageData(0, 0, PAD_W, PAD_H)); if (undo.current.length > MAX_UNDO) undo.current.shift(); redo.current = []; };
  const changed = () => { dirty.current = true; bump(n => n + 1); onChange?.(); };
  const doUndo = () => { const u = undo.current.pop(); if (!u) return; redo.current.push(ctx().getImageData(0, 0, PAD_W, PAD_H)); ctx().putImageData(u, 0, 0); bump(n => n + 1); };
  const doRedo = () => { const u = redo.current.pop(); if (!u) return; undo.current.push(ctx().getImageData(0, 0, PAD_W, PAD_H)); ctx().putImageData(u, 0, 0); bump(n => n + 1); };
  const clear = () => { snap(); const c = ctx(); c.fillStyle = '#fff'; c.fillRect(0, 0, PAD_W, PAD_H); dirty.current = false; bump(n => n + 1); };

  useEffect(() => {
    if (disabled) return;
    const k = e => {
      if (/input|textarea|select/i.test(e.target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); doRedo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = TOOLS.find(t => t.key === e.key.toLowerCase()); if (t) setTool(t.k);
      if (e.key === '[') setSize(s => Math.max(0, s - 1)); if (e.key === ']') setSize(s => Math.min(SIZES.length - 1, s + 1));
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [disabled]);

  const pos = e => { const r = cv.current.getBoundingClientRect(); return { x: Math.max(0, Math.min(PAD_W - 1, (e.clientX - r.left) * PAD_W / r.width)), y: Math.max(0, Math.min(PAD_H - 1, (e.clientY - r.top) * PAD_H / r.height)) }; };
  const stroke = (c, col) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = SIZES[size]; c.lineCap = 'round'; c.lineJoin = 'round'; };
  const shape = (c, a, b) => {
    c.beginPath();
    if (tool === 'line') { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
    else if (tool === 'rect') c.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    else c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2 || 0.5, Math.abs(b.y - a.y) / 2 || 0.5, 0, 0, Math.PI * 2);
    c.stroke();
  };
  const down = e => {
    if (disabled || e.button > 0) return; e.preventDefault(); cv.current.setPointerCapture?.(e.pointerId);
    const p = pos(e);
    if (tool === 'fill') { snap(); if (flood(ctx(), Math.floor(p.x), Math.floor(p.y), color)) changed(); else undo.current.pop(); return; }
    snap(); st.current = { a: p, last: p };
    if (tool === 'pen' || tool === 'eraser') { const c = ctx(); stroke(c, tool === 'eraser' ? '#ffffff' : color); c.beginPath(); c.arc(p.x, p.y, SIZES[size] / 2, 0, Math.PI * 2); c.fill(); if (tool === 'pen') changed(); }
  };
  const move = e => {
    const s = st.current; if (!s) return; const p = pos(e);
    if (tool === 'pen' || tool === 'eraser') {
      const c = ctx(); stroke(c, tool === 'eraser' ? '#ffffff' : color);
      c.beginPath(); c.moveTo(s.last.x, s.last.y); c.lineTo(p.x, p.y); c.stroke(); s.last = p; if (tool === 'pen') dirty.current = true;
    } else {
      const o = ov.current.getContext('2d'); o.clearRect(0, 0, PAD_W, PAD_H); stroke(o, color); shape(o, s.a, p); s.last = p;
    }
  };
  const up = () => {
    const s = st.current; if (!s) return; st.current = null;
    if (tool !== 'pen' && tool !== 'eraser') { ov.current.getContext('2d').clearRect(0, 0, PAD_W, PAD_H); const c = ctx(); stroke(c, color); shape(c, s.a, s.last); }
    changed();
  };
  const cursor = tool === 'fill' ? 'cell' : 'crosshair';

  return <div className={'dr-pad' + (disabled ? ' off' : '')}>
    <div className="dr-tools">
      {TOOLS.map(t => <button key={t.k} type="button" className={tool === t.k ? 'on' : ''} title={`${t.n} (${t.key.toUpperCase()})`} onClick={() => setTool(t.k)}>{t.e}<small>{t.n}</small></button>)}
      <i className="dr-sep" />
      <button type="button" title="ย้อนกลับ (Ctrl+Z)" disabled={!undo.current.length} onClick={doUndo}>↩️<small>ย้อน</small></button>
      <button type="button" title="ทำซ้ำ (Ctrl+Y)" disabled={!redo.current.length} onClick={doRedo}>↪️<small>ทำซ้ำ</small></button>
      <button type="button" title="ล้างกระดาน" onClick={() => { if (confirm('ล้างกระดานทั้งหมด?')) clear(); }}>🗑️<small>ล้าง</small></button>
    </div>
    <div className="dr-board">
      <div className="dr-canvas" style={{ cursor }}>
        <canvas ref={cv} width={PAD_W} height={PAD_H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={e => e.preventDefault()} />
        <canvas ref={ov} className="dr-ov" width={PAD_W} height={PAD_H} />
      </div>
      <div className="dr-under">
        <div className="dr-colors">{COLORS.map(c => <button key={c} type="button" className={color === c ? 'on' : ''} style={{ background: c }} onClick={() => { setColor(c); if (tool === 'eraser') setTool('pen'); }} />)}</div>
        <div className="dr-sizes">{SIZES.map((s, i) => <button key={s} type="button" className={size === i ? 'on' : ''} title={`ขนาด ${s}px`} onClick={() => setSize(i)}><i style={{ width: Math.min(28, s), height: Math.min(28, s), background: tool === 'eraser' ? '#999' : color }} /></button>)}</div>
      </div>
    </div>
  </div>;
});
