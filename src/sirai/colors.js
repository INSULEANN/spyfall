// กระดานสีของเกมสีไรวะ: 24 คอลัมน์ (ไล่เฉดรอบวงสี) × 12 แถว (อ่อน → เข้ม) = 288 ช่อง
// คิดใน OKLCH ให้ช่องข้างกันห่างกันเท่า ๆ กันตามตาคน ไม่ใช่ตามเลข RGB
export const COLS = 24, ROWS = 12, CELLS = COLS * ROWS;
export const rowOf = c => Math.floor(c / COLS), colOf = c => c % COLS;
export const cellAt = (r, c) => (r < 0 || c < 0 || r >= ROWS || c >= COLS ? -1 : r * COLS + c);
export const coord = c => 'ABCDEFGHIJKL'[rowOf(c)] + (colOf(c) + 1);

const rad = h => h * Math.PI / 180;
const lin = (L, C, h) => { const a = C * Math.cos(rad(h)), b = C * Math.sin(rad(h));
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]; };
const fits = (L, C, h) => lin(L, C, h).every(v => v >= -.0005 && v <= 1.0005);
const maxC = (L, h) => { let a = 0, b = .4; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (fits(L, m, h)) a = m; else b = m; } return a; };
// แต่ละเฉด: แถว 5 = สีสดสุดของเฉดนั้น • ขึ้นไป = ผสมขาว • ลงมา = ผสมดำ (เหลืองสดจึงมีที่อยู่จริง ไม่กลายเป็นน้ำตาลหมด)
const MID = 5, HUE0 = 12;
const cusp = h => { let best = [0, 0]; for (let L = .4; L < .98; L += .01) { const C = maxC(L, h); if (C > best[1]) best = [L, C]; } return best; };
const labAt = (h, r) => { const [L, C] = cusp(h), x = C * Math.cos(rad(h)) * .97, y = C * Math.sin(rad(h)) * .97;
  if (r <= MID) { const k = (MID - r) / MID * .7; return [L + (1 - L) * k, x * (1 - k), y * (1 - k)]; }
  const k = (r - MID) / (ROWS - 1 - MID), end = Math.min(.36, L * .6), q = 1 - (1 - end / L) * k; return [L * q, x * q, y * q]; };
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// แบ่งเฉดตามระยะที่ตาเห็นจริง ไม่ใช่องศาเท่ากัน — ไม่งั้นเขียวจะกินหลายคอลัมน์จนดูเหมือนกันหมด
const HUES = (() => { const step = 3, acc = [0]; for (let h = 0; h < 360; h += step) acc.push(acc.at(-1) + [0, 5, 10].reduce((s, r) => s + dist(labAt(HUE0 + h, r), labAt(HUE0 + h + step, r)) * (r === 5 ? .5 : 1.6), 0));
  const all = acc.at(-1); return Array.from({ length: COLS }, (_, i) => { const t = all * i / COLS, k = acc.findIndex(v => v > t) - 1; return (HUE0 + (k + (t - acc[k]) / (acc[k + 1] - acc[k])) * step) % 360; }); })();
export const LAB = Array.from({ length: CELLS }, (_, c) => labAt(HUES[colOf(c)], rowOf(c)));
const hex = v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0');
export const COLORS = LAB.map(([L, a, b]) => '#' + lin(L, Math.hypot(a, b), Math.atan2(b, a) * 180 / Math.PI).map(hex).join(''));
export const inkOn = c => (LAB[c][0] > .62 ? '#231a3a' : '#fff');   // สีตัวหนังสือที่อ่านออกบนช่องนี้
// สีเพี้ยนจากช่องนั้นนิดเดียว (มินิเกมหาสีเพี้ยน): ช่องเข้มเกินหรืออ่อนเกินให้ขยับไปทางที่ยังเห็นต่าง
export const tint = (cell, dir = 1) => { const [L, a, b] = LAB[cell], d = (L > .78 ? -1 : L < .42 ? 1 : dir) * .055, q = (L + d) / L; return '#' + lin(L + d, Math.hypot(a, b) * Math.min(1, q), Math.atan2(b, a) * 180 / Math.PI).map(hex).join(''); };
