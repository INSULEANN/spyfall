// เกม "ออกสำรวจ" — เกมแนวแฝงตัว/ทีมลับ: คณะนักสำรวจต้องผ่านด่านให้ได้ 3 ด่าน ขณะที่หนอนบ่อนไส้คอยก่อวินาศ
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ref, runTransaction } from 'firebase/database';
import { RotateCcw } from 'lucide-react';
import { Art } from './play-art.jsx';
import { Phase, RoleCard, useRoleCard, Outcome, RevealGrid, Leaderboard, HostBar, SecH, Avatar, Voters, Choice } from './ui.jsx';
import { play as sfx } from './sfx.js';
import './explore.css';
import { Char } from './char.jsx';
import { shuffle, pickBad } from './rand.js';

export const STAGES = [
  { name: 'ป่าทึบ', icon: '🌲' },
  { name: 'ลำธารเชี่ยว', icon: '🌊' },
  { name: 'ถ้ำค้างคาว', icon: '🦇' },
  { name: 'วิหารร้าง', icon: '🗿' },
  { name: 'ห้องสมบัติ', icon: '💎' },
];
export const MAX_REJECT = 5;   // คณะถูกค้านติดกันครบเท่านี้ = คณะแตก ฝ่ายโจรชนะ
export const WIN_AT = 3;       // ผ่าน/พัง ครบกี่ด่านถึงจบเกม
export const EXPLORE_MIN = 5;
export const EXPLORE_SCORE = { good: 1, bad: 2 }; // แต้มต่อคนของฝ่ายที่ชนะ
const FRAC = [0.4, 0.5, 0.5, 0.6, 0.6];
export const teamSizes = n => FRAC.map(f => Math.min(n - 1, Math.max(2, Math.round(n * f))));
export const traitorCount = n => Math.floor((n + 1) / 3);
export const needFails = n => STAGES.map((_, i) => (i === 4 && n >= 7 ? 2 : 1)); // ด่านสุดท้ายของวงใหญ่ต้องพัง 2 ใบ

export const ROLE_INFO = {
  explorer: { icon: '🧭', name: 'นักสำรวจ', side: 'good', desc: 'พาคณะผ่านด่านให้ได้ 3 ด่าน เลือกเพื่อนร่วมทางให้ดี อย่าพาโจรไปด้วย' },
  lantern: { icon: '🏮', name: 'ผู้ถือตะเกียง', side: 'good', desc: 'ฝ่ายนักสำรวจ รู้ตั้งแต่แรกว่าใครเป็นโจร ใบ้เพื่อนอ้อม ๆ อย่าให้โจรจับได้ เพราะถ้านักสำรวจผ่าน 3 ด่าน โจรจะได้ชี้ตัวคุณ 1 ครั้ง ชี้ถูก = โจรพลิกชนะ' },
  traitor: { icon: '🗡️', name: 'โจรขุดสมบัติ', side: 'bad', desc: 'แฝงตัวในคณะ แอบก่อวินาศให้ด่านพัง 3 ด่าน หรือถ้าแพ้ด่าน ให้จับตาว่าใครคือผู้ถือตะเกียงแล้วชี้ตัวตอนจบ' },
  mole: { icon: '🐍', name: 'จอมแฝงตัว', side: 'bad', desc: 'ฝ่ายโจร แต่ผู้ถือตะเกียงมองไม่เห็นคุณ (เพื่อนโจรยังรู้ว่าคุณเป็นพวก)' },
};
export const sideOf = role => ROLE_INFO[role]?.side || 'good';


export function makeExploreRound(ids, opts = {}, number = 1) {
  const n = ids.length;
  const bad = shuffle(pickBad(ids, traitorCount(n), opts.hist));
  const good = shuffle(ids.filter(id => !bad.includes(id)));
  const roles = {};
  ids.forEach(id => roles[id] = bad.includes(id) ? 'traitor' : 'explorer');
  roles[good[0]] = 'lantern'; // มีผู้ถือตะเกียงทุกตา
  if (opts.mole && bad.length) roles[bad[0]] = 'mole';
  return { number, kind: 'explore', order: shuffle(ids), leader: 0, roles, sizes: teamSizes(n), need: needFails(n), stage: 0, rejects: 0, phase: 'pick', startedAt: Date.now() };
}

// ---------- ตรรกะเกม (ทำงานบนข้อมูลห้องทั้งก้อนภายใน transaction) ----------
const here = (cur, id) => !!cur.players?.[id];
const leaderId = rd => (rd.order || [])[rd.leader];
function nextLeader(cur) {
  const rd = cur.round; const n = (rd.order || []).length;
  for (let i = 1; i <= n; i++) { const k = (rd.leader + i) % n; if (here(cur, rd.order[k])) { rd.leader = k; return; } }
}
function endGame(cur, winner, reason) {
  const points = {}, sc = { ...(cur.scores || {}) };
  Object.keys(cur.players || {}).forEach(id => { points[id] = sideOf(cur.round.roles?.[id]) === winner ? EXPLORE_SCORE[winner] : 0; sc[id] = (sc[id] || 0) + points[id]; });
  cur.status = 'result'; cur.round.phase = 'done'; cur.scores = sc; cur.result = { type: 'explore', winner, reason, points };
  return cur;
}
const tally = hist => ({ ok: hist.filter(h => h.ok).length, bad: hist.filter(h => !h.ok).length });

// หัวหน้ากำลังเลือก (ยังไม่กดเสนอ) — ให้ทุกคนเห็นสด ๆ ผูกกับตา (k) เพื่อไม่ค้างข้ามตา
export function setDraft(cur, me, ids, k) {
  const rd = cur.round; if (rd.phase !== 'pick' || leaderId(rd) !== me) return;
  rd.draft = { k, ids: [...new Set(ids)].slice(0, rd.sizes[rd.stage]) };
  return cur;
}

export function proposeTeam(cur, me, team) {
  const rd = cur.round; if (rd.phase !== 'pick' || leaderId(rd) !== me) return;
  const uniq = [...new Set(team)].filter(id => here(cur, id));
  if (uniq.length !== rd.sizes[rd.stage]) return;
  rd.team = uniq; rd.votes = null; rd.phase = 'approve';
  return cur;
}
// force = host สรุปโดยไม่รอคนที่ยังไม่โหวต (คนไม่โหวตนับเป็นไม่เห็นด้วย)
export function resolveApprove(cur, force) {
  const rd = cur.round; if (rd.phase !== 'approve') return;
  const ids = Object.keys(cur.players || {}); const votes = rd.votes || {};
  if (!force && !ids.every(id => id in votes)) return cur;
  const yes = ids.filter(id => votes[id] === true).length; const approved = yes > ids.length / 2;
  rd.lastVote = { stage: rd.stage, leader: leaderId(rd), team: rd.team, votes, approved, yes, total: ids.length, attempt: (rd.rejects || 0) + 1 };
  if (approved) { rd.phase = 'mission'; rd.cards = null; return cur; }
  rd.rejects = (rd.rejects || 0) + 1; rd.team = null; rd.votes = null;
  if (rd.rejects >= MAX_REJECT) return endGame(cur, 'bad', 'rejects');
  nextLeader(cur); rd.phase = 'pick';
  return cur;
}
export function castApprove(cur, me, yes) {
  const rd = cur.round; if (rd.phase !== 'approve' || !here(cur, me)) return;
  rd.votes = { ...(rd.votes || {}), [me]: !!yes };
  return resolveApprove(cur, false);
}
// force = host เปิดผลโดยไม่รอสมาชิกที่หลุด (คนที่ไม่ได้ส่งนับเป็นสำรวจต่อ)
export function resolveMission(cur, force) {
  const rd = cur.round; if (rd.phase !== 'mission') return;
  const team = (rd.team || []); const cards = rd.cards || {};
  if (!force && !team.filter(id => here(cur, id)).every(id => id in cards)) return cur;
  const fails = team.filter(id => cards[id] === 'f').length; const ok = fails < (rd.need?.[rd.stage] || 1);
  const entry = { stage: rd.stage, leader: leaderId(rd), team, fails, ok };
  const hist = [...(rd.history || []), entry]; rd.history = hist; rd.lastMission = entry;
  rd.team = null; rd.votes = null; rd.cards = null; rd.lastVote = null;
  const t = tally(hist);
  if (t.ok >= WIN_AT) { // ผ่านครบ → ให้ฝ่ายโจรได้ชี้ตัวผู้ถือตะเกียง 1 ครั้ง
    const hunters = Object.keys(cur.players || {}).filter(id => sideOf(rd.roles?.[id]) === 'bad');
    if (!hunters.length) return endGame(cur, 'good', 'stages');
    rd.phase = 'hunt'; return cur;
  }
  if (t.bad >= WIN_AT) return endGame(cur, 'bad', 'stages');
  rd.stage += 1; rd.rejects = 0; nextLeader(cur); rd.phase = 'pick';
  return cur;
}
export function playCard(cur, me, sabotage) {
  const rd = cur.round; if (rd.phase !== 'mission' || !(rd.team || []).includes(me) || rd.cards?.[me]) return;
  const canSabotage = sideOf(rd.roles?.[me]) === 'bad';
  rd.cards = { ...(rd.cards || {}), [me]: sabotage && canSabotage ? 'f' : 's' };
  return resolveMission(cur, false);
}
// โจรทุกคน (ที่ยังอยู่ในห้อง) ต้องชี้คนเดียวกันถึงจะสรุปผล — เปลี่ยนใจได้จนกว่าจะตรงกันครบ
export function huntLantern(cur, me, target) {
  const rd = cur.round; if (rd.phase !== 'hunt' || sideOf(rd.roles?.[me]) !== 'bad' || !here(cur, me) || !rd.roles?.[target] || sideOf(rd.roles[target]) === 'bad') return;
  rd.huntVotes = { ...(rd.huntVotes || {}), [me]: target };
  const hunters = Object.keys(cur.players || {}).filter(id => sideOf(rd.roles?.[id]) === 'bad');
  if (!hunters.every(id => rd.huntVotes[id] === target)) return cur;
  const hit = rd.roles[target] === 'lantern';
  rd.hunt = { by: hunters, target, hit };
  return endGame(cur, hit ? 'bad' : 'good', 'hunt');
}
// host ใช้เมื่อฝ่ายโจรหลุดหมด → นักสำรวจชนะ
export function skipHunt(cur) {
  const rd = cur.round; if (rd.phase !== 'hunt') return;
  rd.hunt = { skipped: true }; return endGame(cur, 'good', 'hunt');
}
export function skipLeader(cur) {
  const rd = cur.round; if (rd.phase !== 'pick') return;
  nextLeader(cur); return cur;
}

// ---------- ฉากเส้นทาง (ด้านบน): ตัวละครจริงของคนในคณะ ยืนรอโหวต / เดินสำรวจ ----------
const TRAIL_X = [90, 240, 390, 540, 690];
function useMQ(q) {
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches);
  useEffect(() => { const mm = matchMedia(q); const f = () => setM(mm.matches); mm.addEventListener('change', f); return () => mm.removeEventListener('change', f); }, [q]);
  return m;
}
function ExploreTrail({ r, res, av, nameOf, myId, leader, team, wide }) {
  const hist = r.history || []; const st = Math.min(4, r.stage || 0); const x0 = TRAIL_X[st];
  const mode = res ? (res.winner === 'good' ? 'win' : 'lose') : r.phase;
  const night = mode === 'hunt' || mode === 'lose';
  const vb = wide ? '0 0 800 200' : `${Math.max(0, Math.min(280, x0 - 190))} 0 520 200`;
  const W = 50, H = W * 1.4, fs = wide ? 14 : 19;
  const who = mode === 'pick' ? [...new Set([...(leader ? [leader] : []), ...team])] : mode === 'approve' || mode === 'mission' ? team : [];
  const walk = mode === 'mission';
  const cap = { pick: `👑 ${leader === myId ? 'คุณ' : nameOf(leader)} กำลังเลือกคนไปด่าน${STAGES[st].name}`, approve: '🎒 คณะนี้ยืนรอ — ทุกคนโหวตว่าให้ไปไหม', mission: `🔦 คณะกำลังสำรวจ${STAGES[st].name}…`, hunt: '🔍 เฉลยโจรแล้ว! โจรกำลังตามหาผู้ถือตะเกียง', win: '💰 นักสำรวจได้สมบัติ!', lose: '💥 โจรชนะ วิหารพัง!' }[mode];
  return <div className={'xt' + (night ? ' night' : '') + (wide ? ' wide' : '')} aria-hidden="true">
    <svg viewBox={vb} preserveAspectRatio="xMidYMid meet">
      <defs><linearGradient id="xt-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={night ? '#0b1324' : '#1f5a3e'} /><stop offset="1" stopColor={night ? '#1d2a3a' : '#8cc79a'} /></linearGradient></defs>
      <rect width="800" height="200" fill="url(#xt-sky)" />
      {night && <g fill="#fff">{[[60, 30], [180, 18], [330, 40], [470, 22], [620, 36], [740, 16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" opacity=".8" />)}<circle cx="700" cy="40" r="14" fill="#fff4c9" /></g>}
      <path d="M0 150 Q70 92 150 132 T320 118 T500 126 T660 112 T800 124 V200 H0 Z" fill={night ? '#12241a' : '#2f6338'} />
      <g fill={night ? '#0e1d14' : '#24502c'}>{[30, 130, 205, 300, 365, 455, 520, 600, 655].map((x, i) => <path key={i} d={`M${x} 152 l18 -${46 + (i % 3) * 12} l18 ${46 + (i % 3) * 12} z`} />)}</g>
      <g transform="translate(762 152)"><path d="M-34 0 V-62 L0 -92 L34 -62 V0 Z" fill="#7a6a48" /><path d="M-40 -60 L0 -98 L40 -60" stroke="#5a4a2e" strokeWidth="6" fill="none" /><rect x="-11" y="-38" width="22" height="38" fill="#2b1d10" />
        {mode === 'lose' && <text y="-40" textAnchor="middle" fontSize="40">💥</text>}{mode === 'win' && <text y="-40" textAnchor="middle" fontSize="38" className="xt-bob">💰</text>}</g>
      <rect y="152" width="800" height="48" fill={night ? '#1a2814' : '#4d6b2b'} />
      <path d={`M0 184 ${TRAIL_X.map(x => `L${x} 184`).join(' ')} L740 184`} stroke="#e2c58a" strokeWidth="5" fill="none" strokeDasharray="3 9" strokeLinecap="round" opacity=".85" />
      {TRAIL_X.map((x, i) => { const h = hist.find(v => v.stage === i); const cur = !res && mode !== 'hunt' && i === st;
        return <g key={i} transform={`translate(${x} 184)`}><circle r="13" fill={h ? (h.ok ? '#3fb56c' : '#e0525e') : cur ? '#ffcf5a' : '#f3e2b6'} stroke={cur ? '#fff' : '#3a2410'} strokeWidth="2.5" className={cur ? 'xt-pulse' : ''} />
          <text y="1" textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="900" fill={h ? '#fff' : '#3a2410'} fontFamily="sans-serif">{h ? (h.ok ? '✓' : '✕') : i + 1}</text>
          {!(cur && who.length) && <text x="0" y="-22" textAnchor="middle" fontSize="20">{h ? (h.ok ? '🚩' : '💥') : STAGES[i].icon}</text>}</g>; })}
      {mode === 'hunt' && <g><path d="M400 0 L330 170 L470 170 Z" fill="#fff4c9" opacity=".14" className="xt-search" /><text x="400" y="120" textAnchor="middle" fontSize="44">🔍</text></g>}
      {who.length > 0 && <g transform={`translate(${x0} 168)`}><g className={walk ? 'xt-march' : ''}>
        {who.map((id, i) => { const a = av(id); const x = (i - (who.length - 1) / 2) * (W * 0.86);
          return <g key={id} transform={`translate(${x} 0)`}>
            {mode === 'pick' && id === leader && <g transform="translate(-34 -54)"><rect width="3" height="48" fill="#6b4220" /><path d="M0 0 h-22 l6 6 l-6 6 h22 z" fill="#ff5f6d" /></g>}
            <g className={(walk ? 'xt-step s' : 'xt-wait s') + (i % 3)}><Char look={a?.look} color={a?.c ?? 13} full size={W} x={-W / 2} y={-H + 6} mood={walk ? 'walk' : mode === 'pick' ? 'think' : 'idle'} /></g>
            <text y={-H + 2} textAnchor="middle" fontSize={fs} className={'xt-name' + (id === myId ? ' me' : '')}>{id === myId ? 'คุณ' : nameOf(id)}</text></g>; })}
      </g></g>}
    </svg>
    {cap && <span className="xt-cap">{cap}</span>}
  </div>;
}

// ---------- ผลด่าน (ราว 3 วิ): การ์ดของคณะพลิกทีละใบ (สลับลำดับ ไม่บอกว่าใครส่ง) → ผ่าน = ธงปัก+แสงทอง • พัง = ระเบิด+เศษหิน ----------
const MFX_MS = 3000;
export function MissionFx({ fx }) {
  const { ok, fails, n, stage, k } = fx; const S = STAGES[stage] || STAGES[0];
  const cards = useMemo(() => shuffle(Array.from({ length: Math.max(1, n) }, (_, i) => i < fails)), [k]);
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  const parts = Array.from({ length: 12 }, (_, i) => i * 30 + (i % 2 ? 9 : -6));
  return <div className={'mfx ' + (ok ? 'ok' : 'bad')} role="status">
    <div className="mfx-bg" />
    <div className="mfx-box">
      <div className="mfx-cards">{cards.map((f, i) => <span key={i} className={'mfx-card' + (f ? ' f' : '')} style={{ '--i': i }}><span className="mfx-in"><i className="mfx-back" /><i className="mfx-face">{f ? '💣' : '🏮'}</i></span></span>)}</div>
      <svg className="mfx-art" viewBox="-100 -100 200 200" aria-hidden="true">
        <defs>
          <radialGradient id="mfx-glow"><stop offset="0" stopColor={ok ? '#fff6c8' : '#fff1b0'} /><stop offset=".45" stopColor={ok ? '#ffd34d' : '#ff8a2a'} stopOpacity=".75" /><stop offset="1" stopColor={ok ? '#ffb03a' : '#c41a1a'} stopOpacity="0" /></radialGradient>
        </defs>
        {ok ? <>
          <g className="mfx-rays">{rays.map(a => <path key={a} d="M-7 -18 L0 -98 L7 -18 Z" fill="#ffd34d" opacity=".55" transform={`rotate(${a})`} />)}</g>
          <circle r="62" fill="url(#mfx-glow)" className="mfx-glow" />
          <g className="mfx-flag"><ellipse cx="0" cy="44" rx="34" ry="8" fill="#5a3a1c" /><rect x="-3" y="-52" width="6" height="98" rx="2" fill="#8a5a2c" /><circle cx="0" cy="-54" r="5" fill="#ffd34d" />
            <path className="mfx-cloth" d="M3 -50 C22 -58 34 -42 54 -48 L54 -14 C34 -8 22 -24 3 -16 Z" fill="#3fb56c" stroke="#1f6b3e" strokeWidth="2" /><text x="28" y="-28" textAnchor="middle" dominantBaseline="central" fontSize="16">✓</text></g>
          {parts.map((a, i) => <g key={i} className="mfx-spark" style={{ '--a': a + 'deg', '--d': (i % 3) * 0.06 + 's' }}><path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill={i % 3 ? '#ffe680' : '#fff'} /></g>)}
        </> : <>
          <g className="mfx-bomb"><circle r="24" fill="#2a2a32" stroke="#000" strokeWidth="2" /><circle cx="-8" cy="-8" r="6" fill="#ffffff40" /><path d="M14 -18 Q24 -32 34 -26" stroke="#c9a46a" strokeWidth="4" fill="none" /><circle cx="34" cy="-26" r="5" fill="#ffcf5a" className="mfx-fuse" /></g>
          <circle r="40" fill="url(#mfx-glow)" className="mfx-boom b1" />
          <path className="mfx-boom b2" d={Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, r = i % 2 ? 26 : 56; return (i ? 'L' : 'M') + (Math.sin(a) * r).toFixed(1) + ' ' + (-Math.cos(a) * r).toFixed(1); }).join(' ') + 'Z'} fill="#ff7a1a" stroke="#ffd34d" strokeWidth="4" />
          <circle r="30" fill="none" stroke="#fff4c9" strokeWidth="6" className="mfx-ring" />
          {[[-26, 10], [22, 14], [0, -24], [-14, -18]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="20" fill="#5a5560" className="mfx-smoke" style={{ '--d': i * 0.08 + 's' }} />)}
          {parts.map((a, i) => <g key={i} className="mfx-rock" style={{ '--a': a + 'deg', '--d': (i % 3) * 0.05 + 's' }}><path d="M-6 -4 L-1 -8 L6 -5 L7 3 L1 7 L-6 4 Z" fill={i % 2 ? '#7a6a48' : '#4a3d2a'} /></g>)}
        </>}
      </svg>
      <div className="mfx-title">{ok ? `ผ่านด่าน${S.name}!` : `ด่าน${S.name}พัง!`}</div>
      <div className="mfx-sub">{fails ? `พบการ์ดก่อวินาศ ${fails} ใบ${ok ? ' — ยังไม่พอให้พัง' : ''}` : 'ไม่มีการ์ดก่อวินาศเลย'}</div>
    </div>
  </div>;
}

// ---------- ชิ้นส่วนภาพฉากจบ: วิหารหินกลางป่า + ตะเกียงน้ำมัน ----------
const TC = { s: '#ab9a6e', d: '#7a6646', l: '#d6c290', j: '#5e4c30', m: '#5e8a3a', v: '#3f7a2e', lf: '#72c24c' };
const bricks = (x1, x2, y1, y2, off = 0) => { let d = ''; const rows = Math.max(1, Math.round((y2 - y1) / 11)); const rh = (y2 - y1) / rows;
  for (let i = 1; i < rows; i++) d += `M${x1} ${(y1 + i * rh).toFixed(1)}H${x2}`;
  for (let i = 0; i < rows; i++) for (let x = x1 + ((i + off) % 2 ? 8 : 17); x < x2 - 4; x += 17) d += `M${x} ${(y1 + i * rh).toFixed(1)}v${rh.toFixed(1)}`;
  return d; };
const Slab = ({ x1, x2, y1, y2, off = 0 }) => <>
  <rect x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={TC.s} stroke={TC.j} strokeWidth="1.5" />
  <rect x={x1 + 1} y={y1 + 1} width={x2 - x1 - 2} height="3" fill={TC.l} /><rect x={x1 + 1} y={y2 - 5} width={x2 - x1 - 2} height="4" fill={TC.d} opacity=".8" />
  <path d={bricks(x1, x2, y1 + 4, y2 - 5, off)} stroke={TC.j} strokeWidth="1" opacity=".5" /></>;
const Vine = ({ x, y, len = 22 }) => <g><path d={`M${x} ${y} q4 ${len * .3} 0 ${len * .55} q-4 ${len * .25} 0 ${len * .45}`} stroke={TC.v} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  {[.22, .5, .8].map((t, i) => { const lx = x + (i % 2 ? -3.5 : 3.5), ly = y + len * t; return <ellipse key={i} cx={lx} cy={ly} rx="3.4" ry="1.9" fill={TC.lf} transform={`rotate(${i % 2 ? -35 : 35} ${lx} ${ly})`} />; })}</g>;
const Moss = ({ x, y, w }) => <ellipse cx={x} cy={y} rx={w} ry="2.6" fill={TC.m} />;
const Torch = ({ x, y }) => <g><rect x={x - 1.5} y={y - 12} width="3" height="12" fill="#5a3a1c" /><path d={`M${x} ${y - 24} q6 7 0 12 q-6 -5 0 -12z`} fill="#ff8a2a" className="efx-torch" /><path d={`M${x} ${y - 19} q3 4 0 7 q-3 -3 0 -7z`} fill="#ffe680" /></g>;
// ส่วนหนึ่งของวิหาร (ชิ้นที่ถล่มลงมาได้) — x/r = ทิศที่ตก, d = หน่วงเวลา
const Piece = ({ x, r, d, children }) => <g className="efx-blk" style={{ '--x': x + 'px', '--r': r + 'deg', '--d': d + 's' }}>{children}</g>;
const stairHW = y => 11 + (y + 6) / 84 * 8; // ครึ่งความกว้างบันไดที่ระดับ y (ล่างกว้าง บนแคบ)
const Stairs = ({ y1, y2 }) => { const a = stairHW(y1), b = stairHW(y2); let steps = ''; for (let y = y1 + 5; y < y2; y += 5) steps += `M${-stairHW(y)} ${y}H${stairHW(y)}`;
  return <><path d={`M${-a} ${y1} L${a} ${y1} L${b} ${y2} L${-b} ${y2} Z`} fill="#c2ad7c" stroke={TC.j} strokeWidth="1.2" /><path d={steps} stroke={TC.j} strokeWidth="1.1" opacity=".6" /><path d={`M${-a} ${y1} L${-b} ${y2} M${a} ${y1} L${b} ${y2}`} stroke={TC.d} strokeWidth="2.5" /></>; };
function Temple() {
  const T = [[-110, 110, 48, 78], [-86, 86, 20, 48], [-62, 62, -6, 20]]; // ชั้นล่าง → บน
  return <g>
    {/* ฐาน 3 ชั้น (แบ่งซ้าย/ขวา ถล่มแยกกัน) */}
    {T.map(([x1, x2, y1, y2], i) => [-1, 1].map(sd => <Piece key={i + ':' + sd} x={sd * (60 - i * 10)} r={sd * (10 + i * 6)} d={0.3 - i * 0.08}>
      <Slab x1={sd < 0 ? x1 : 0} x2={sd < 0 ? 0 : x2} y1={y1} y2={y2} off={i} />
      <Moss x={sd * (x2 - 16)} y={y1 + 1} w={10 - i} />
      <Vine x={sd * (x2 - 6)} y={y1 + 2} len={18 + (2 - i) * 4} />
      {i === 2 && <Torch x={sd * (x2 - 8)} y={y1} />}
    </Piece>))}
    {[[48, 78, 0.34], [20, 48, 0.26], [-6, 20, 0.18]].map(([a, b, d], i) => <Piece key={'s' + i} x={(i - 1) * 6} r={(i - 1) * 8} d={d}><Stairs y1={a} y2={b} /></Piece>)}
    {/* ตัวปราสาทบนยอด + ประตูโค้ง */}
    {[-1, 1].map(sd => <Piece key={'b' + sd} x={sd * 34} r={sd * 26} d={0.07}>
      <Slab x1={sd < 0 ? -36 : 0} x2={sd < 0 ? 0 : 36} y1={-50} y2={-6} off={1} />
      <rect x={sd < 0 ? -33 : 24} y="-46" width="9" height="40" fill={TC.l} stroke={TC.j} strokeWidth="1" />
      <path d={sd < 0 ? 'M-12 -6 V-30 Q-12 -42 0 -44 V-6 Z' : 'M12 -6 V-30 Q12 -42 0 -44 V-6 Z'} fill="#1e140a" stroke={TC.l} strokeWidth="2" />
    </Piece>)}
    <Piece x={12} r={34} d={0}>
      <path d="M-30 -50 L-26 -60 L-21 -60 L-18 -71 L-13 -71 L-10 -82 L-6 -82 L0 -100 L6 -82 L10 -82 L13 -71 L18 -71 L21 -60 L26 -60 L30 -50 Z" fill={TC.s} stroke={TC.j} strokeWidth="1.5" />
      <path d="M-26 -60 H26 M-18 -71 H18 M-10 -82 H10" stroke={TC.j} strokeWidth="1.2" opacity=".6" />
      <circle cy="-64" r="5" fill="#ffd34d" stroke={TC.j} strokeWidth="1.2" /><circle cy="-64" r="2" fill={TC.j} />
      <Moss x={-14} y={-60} w={7} /><Vine x={24} y={-59} len={14} />
    </Piece>
    <path d="M-6 -48 L4 -32 L-4 -20 L6 -4 L-2 12 M40 -4 L32 10 L42 24 L34 40 M-54 22 L-46 34 L-56 46" stroke="#1a1208" strokeWidth="2.5" fill="none" strokeLinejoin="round" className="efx-crack" />
  </g>;
}
// ตะเกียงน้ำมัน: จุดแขวน (หูหิ้ว) อยู่ที่ (0,0) ห้อยลงล่าง
const Lantern = ({ glowCls = 'efx-lamp-glow on', out }) => <g>
  <circle cy="22" r="26" fill="#ffd34d" opacity=".35" className={glowCls} />
  <path d="M-6 9 Q0 -3 6 9" stroke="#2e2418" strokeWidth="2.2" fill="none" />
  <path d="M-9 9 H9 L7 14 H-7 Z" fill="#4a3a2a" stroke="#2e2418" strokeWidth="1" /><circle cy="8.5" r="1.8" fill="#6b5a3a" />
  <rect x="-7.5" y="14" width="15" height="19" rx="3" fill="url(#efx-glass)" stroke="#2e2418" strokeWidth="1.2" />
  <path d="M0 18 Q4.5 24 0 29 Q-4.5 24 0 18 Z" fill="#ff9a2a" className={out ? 'efx-flame' : 'efx-flick'} /><path d="M0 21 Q2.2 25 0 28 Q-2.2 25 0 21 Z" fill="#fff6c8" className={out ? 'efx-flame' : ''} />
  {out && <rect x="-7.5" y="14" width="15" height="19" rx="3" fill="#1a1a22" className="efx-dark" />}
  <path d="M-7.5 14 V33 M7.5 14 V33 M0 14 V17 M0 30 V33" stroke="#2e2418" strokeWidth="1.6" />
  <path d="M-9 33 H9 L7 37 H-7 Z" fill="#4a3a2a" stroke="#2e2418" strokeWidth="1" />
</g>;

// ---------- จบเกม (ราว 4 วิ) ----------
// killed = โจรชี้ถูกผู้ถือตะเกียง • sabotage = โจรก่อวินาศจนชนะ (ด่านพังครบ / คณะแตก) • saved = นักสำรวจชนะ จับโจรได้ ผู้ถือตะเกียงรอด
const EFX_MS = 4200;
const endKind = res => res.winner === 'good' ? 'saved' : res.reason === 'hunt' ? 'killed' : 'sabotage';
export function EndFx({ res, r, av, nameOf }) {
  const roles = r.roles || {}; const ids = r.order || Object.keys(roles);
  const bads = ids.filter(id => sideOf(roles[id]) === 'bad'); const seer = ids.find(id => roles[id] === 'lantern');
  const kind = endKind(res);
  const Guy = ({ id, x, y = 70, mood, cls = '', w = 50, name = true, children }) => { const a = av(id); const h = w * 1.4;
    return <g transform={`translate(${x} ${y})`}><g className={cls}><Char look={a?.look} color={a?.c ?? 13} full size={w} x={-w / 2} y={-h + 4} mood={mood} />{children}</g>
      {name && <text y="16" textAnchor="middle" className="efx-name">{nameOf(id)}</text>}</g>; };
  const spread = (n, w) => Array.from({ length: n }, (_, i) => n === 1 ? 0 : -w / 2 + (w * i) / (n - 1));
  let art, title, sub;
  if (kind === 'killed') {
    const side = bads.map((id, i) => ({ id, x: (i % 2 ? 1 : -1) * (124 - Math.floor(i / 2) * 54) }));
    title = 'โจรจับผู้ถือตะเกียงได้!';
    sub = `${nameOf(seer || r.hunt?.target)} คือผู้ถือตะเกียง — โจรพลิกชนะ 🗡️`;
    art = <>
      <path d="M0 -120 L-46 74 L46 74 Z" fill="#fff4c9" opacity=".13" className="efx-spot" />
      <ellipse cx="0" cy="74" rx="56" ry="10" fill="#fff4c9" opacity=".18" className="efx-spot" />
      {side.map(s => <Guy key={s.id} id={s.id} x={s.x} mood="happy" cls={'efx-in ' + (s.x < 0 ? 'l' : 'r')} w={44} />)}
      {seer && <>
        <Guy id={seer} x={0} mood="shock" cls="efx-before" name={false} />
        <g transform="translate(0 70)"><g className="efx-fall"><Char look={av(seer)?.look} color={av(seer)?.c ?? 13} full size={50} x={-25} y={-66} mood="dead" /></g></g>
        <text y="86" textAnchor="middle" className="efx-name">{nameOf(seer)}</text>
        <g transform="translate(24 18) scale(1.3)"><g className="efx-lamp"><Lantern glowCls="efx-lamp-glow" out /></g></g>
      </>}
      <path d="M-46 -6 L46 70" className="efx-slash s1" /><path d="M46 -6 L-46 70" className="efx-slash s2" />
    </>;
  } else if (kind === 'sabotage') {
    const xs = spread(bads.length, Math.min(240, 64 * (bads.length - 1)));
    title = res.reason === 'rejects' ? 'คณะแตก! โจรชนะ' : 'โจรก่อวินาศสำเร็จ!';
    sub = res.reason === 'rejects' ? `ถูกค้านติดกัน ${MAX_REJECT} ครั้ง จนแตกคอกันเอง` : `ด่านพังครบ ${WIN_AT} ด่าน — วิหารถล่มทั้งหลัง`;
    art = <>
      <circle cy="-24" r="92" fill="#ff8a3a" opacity=".13" />
      <g fill="#1c0d07">{[[-176, 78, 70], [-140, 78, 52], [150, 78, 64], [178, 78, 80]].map(([x, y, h], i) => <path key={i} d={`M${x - 26} ${y} Q${x - 22} ${y - h * .6} ${x} ${y - h} Q${x + 22} ${y - h * .6} ${x + 26} ${y} Z`} />)}
        <rect x="-180" y="76" width="360" height="40" /></g>
      <g className="efx-quake"><Temple /></g>
      <path d="M-124 86 L-112 74 L-96 70 L-80 62 L-60 60 L-44 52 L-22 50 L-4 44 L14 48 L32 50 L52 56 L70 60 L88 66 L104 72 L122 86 Z" fill="#6a5838" stroke={TC.j} strokeWidth="1.5" className="efx-rubble" style={{ '--d': '0s' }} />
      {[[-100, 76, 11], [-78, 68, 13], [-56, 62, 12], [-34, 56, 15], [-12, 50, 13], [10, 52, 16], [32, 56, 12], [52, 62, 14], [74, 68, 12], [96, 76, 11], [-66, 80, 12], [-20, 70, 14], [22, 72, 13], [64, 80, 12], [0, 62, 10], [-44, 72, 10], [44, 70, 11]].map(([x, y, w], i) => <path key={i} d={`M${x - w} ${y + 4} L${x - w * .7} ${y - w * .55} L${x + w * .2} ${y - w * .7} L${x + w} ${y - w * .2} L${x + w * .85} ${y + 5} Z`} fill={[TC.s, TC.d, TC.l][i % 3]} stroke={TC.j} strokeWidth="1.2" className="efx-rubble" style={{ '--d': 0.04 + (i % 6) * 0.04 + 's' }} />)}
      <Moss x={-52} y={58} w={8} /><Vine x={30} y={50} len={12} />
      {[-96, -50, -4, 44, 92].map((x, i) => <ellipse key={i} cx={x} cy="58" rx="46" ry="34" fill="url(#efx-dust)" className="efx-dust" style={{ '--d': i * 0.07 + 's' }} />)}
      {bads.map((id, i) => <Guy key={id} id={id} x={xs[i]} y={90} mood="happy" cls={'efx-cheer c' + (i % 3)} w={44} />)}
      <text y="-40" textAnchor="middle" fontSize="40" className="efx-bag">💰</text>
    </>;
  } else {
    const xs = spread(bads.length, Math.min(96, 32 * (bads.length - 1))).map(x => x + 108);
    const lo = Math.min(...xs) - 30, hi = Math.max(...xs) + 30;
    const hit = r.hunt?.target; const skipped = r.hunt?.skipped || !r.hunt;
    title = 'นักสำรวจชนะ! จับโจรได้';
    sub = skipped ? `ผ่านครบ ${WIN_AT} ด่าน — ${seer ? nameOf(seer) + ' ผู้ถือตะเกียงรอด!' : 'ได้สมบัติไปครอง'}` : `โจรชี้ผิดคน (${nameOf(hit)}) — ${nameOf(seer)} ผู้ถือตะเกียงรอด! 🏮`;
    art = <>
      <g transform="translate(0 46)"><g className="efx-rays">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M-6 0 L0 -110 L6 0 Z" fill="#ffd34d" opacity=".45" transform={`rotate(${i * 30})`} />)}</g></g>
      <g transform="translate(0 70)">
        <circle cy="-22" r="34" fill="#ffd34d" opacity=".35" className="efx-chest-glow" />
        <rect x="-26" y="-24" width="52" height="26" rx="3" fill="#8a5530" stroke="#4a2a10" strokeWidth="2" /><rect x="-26" y="-14" width="52" height="5" fill="#ffd34d" /><rect x="-4" y="-18" width="8" height="10" rx="1" fill="#ffd34d" />
        <path d="M-26 -24 Q0 -44 26 -24 Z" fill="#a0643c" stroke="#4a2a10" strokeWidth="2" className="efx-lid" />
        {Array.from({ length: 9 }, (_, i) => <circle key={i} r="4.5" fill="#ffd34d" stroke="#c98a1a" strokeWidth="1.5" className="efx-coin" style={{ '--x': (i - 4) * 14 + 'px', '--y': -60 - (i % 3) * 18 + 'px', '--d': i * 0.05 + 's' }} />)}
      </g>
      {seer && <Guy id={seer} x={-112} mood="happy" cls="efx-hop"><path d="M14 -26 L32 -82" stroke="#2e1a0a" strokeWidth="6" strokeLinecap="round" /><path d="M14 -26 L32 -82 l8 -2" stroke="#c08a4a" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" /><g transform="translate(40 -84) scale(1.35)"><Lantern /></g></Guy>}
      {bads.map((id, i) => <Guy key={id} id={id} x={xs[i]} mood="shock" cls="efx-shake" w={42} />)}
      <g className="efx-cage">
        <rect x={lo} y="-6" width={hi - lo} height="6" rx="2" fill="#5a4a3a" />
        {Array.from({ length: Math.round((hi - lo) / 14) + 1 }, (_, i) => <rect key={i} x={lo + i * ((hi - lo) / Math.round((hi - lo) / 14)) - 1.5} y="-4" width="3" height="78" fill="#3a3028" />)}
        <rect x={lo} y="70" width={hi - lo} height="5" rx="2" fill="#5a4a3a" />
      </g>
    </>;
  }
  return <div className={'mfx efx k-' + kind + (kind === 'saved' ? ' ok' : ' bad')} role="status">
    <div className="mfx-bg" />
    <div className="mfx-box">
      <svg className="efx-art" viewBox="-180 -110 360 220" aria-hidden="true"><defs><radialGradient id="efx-dust"><stop offset="0" stopColor="#c8b890" stopOpacity=".85" /><stop offset=".55" stopColor="#a8987a" stopOpacity=".45" /><stop offset="1" stopColor="#8a7a60" stopOpacity="0" /></radialGradient><radialGradient id="efx-glass" cx=".5" cy=".55" r=".6"><stop offset="0" stopColor="#fff6c8" /><stop offset=".6" stopColor="#ffcf5a" /><stop offset="1" stopColor="#e0861a" /></radialGradient></defs>{art}</svg>
      <div className="mfx-title">{title}</div>
      <div className="mfx-sub">{sub}</div>
    </div>
  </div>;
}

// ---------- โต๊ะกลม ----------
const seatXY = (k, n) => { const a = Math.PI / 2 + (k / n) * Math.PI * 2; return { x: 50 + Math.cos(a) * 37, y: 50 + Math.sin(a) * 39 }; };
// ฉันนั่งด้านล่างเสมอ • tap = แตะคนบนโต๊ะ (หัวหน้าเลือกคณะ / โจรชี้ผู้ถือตะเกียง) • vote(id) = [class, ตัวอักษร] • sub(id) = ป้ายใต้ชื่อ
function ExploreTable({ r, room, myId, av, nameOf, res, leader, teamIds, tap, canTap, targetId, vote, sub, title, status, statusTone, big, evil = [], result, acts }) {
  const order = r.order || []; const n = order.length; const meK = Math.max(0, order.indexOf(myId));
  const hist = r.history || []; const size = big ? (n <= 6 ? 64 : n <= 8 ? 56 : 48) : n <= 6 ? 48 : n <= 8 ? 42 : 36;
  return <div className={'ext' + (n > 8 ? ' crowd' : '') + (big ? ' big' : '')}>
    <div className="ext-board" />
    <div className="ext-mid">
      <div className="ext-title">{title}</div>
      <div className="ext-track">{STAGES.map((s, i) => { const h = hist.find(x => x.stage === i); const cur = !res && r.phase !== 'hunt' && i === r.stage;
        return <span key={i} className={'ext-st' + (h ? (h.ok ? ' ok' : ' fail') : '') + (cur ? ' cur' : '')} title={`${s.name} • ${r.sizes?.[i]} คน`}>{h ? (h.ok ? '✓' : '✕') : r.sizes?.[i]}{!h && r.need?.[i] > 1 && <em>พัง 2</em>}</span>; })}</div>
      {!res && r.phase !== 'hunt' && <div className="ext-rej" title={`ค้านติดกันครบ ${MAX_REJECT} ครั้ง = โจรชนะ`}><span>ค้าน</span>{Array.from({ length: MAX_REJECT }, (_, i) => <i key={i} className={(i < (r.rejects || 0) ? 'on' : '') + (i === MAX_REJECT - 1 ? ' last' : '')} />)}</div>}
      {result && <div className={'ext-result ' + result[0]}>{result[1]}</div>}
      {status && <div className={'ext-status ' + (statusTone || '')}>{status}</div>}
      {acts}
    </div>
    {order.map((id, k) => {
      const { x, y } = seatXY((k - meK + n) % n, n); const isLead = id === leader; const inT = teamIds.includes(id); const can = !!tap && canTap(id); const v = vote(id);
      return <div key={id} role={can ? 'button' : undefined} onClick={can ? () => tap(id) : undefined} style={{ left: x + '%', top: y + '%' }}
        className={'ext-seat' + (id === myId ? ' me' : '') + (isLead ? ' lead' : '') + (inT ? ' team' : '') + (can ? ' can' : '') + (targetId === id ? ' target' : '') + (evil.includes(id) ? ' evil' : '')}>
        <div className="ext-av"><Avatar id={id} av={av} size={size} />{isLead && <span className="ext-crown">👑</span>}{inT && <span className="ext-pack">🎒</span>}{v && <span className={'ext-vote ' + v[0]}>{v[1]}</span>}{!room.players?.[id] && <span className="ext-off">📴</span>}{evil.includes(id) && <span className="ext-evil">🗡️</span>}</div>
        <b className="ext-name">{id === myId ? 'คุณ' : nameOf(id)}</b>
        {sub(id)}
      </div>;
    })}
  </div>;
}

// ---------- หน้าจอ ----------
const ROLE_ART = { explorer: 'explorer', lantern: 'lantern', traitor: 'dagger', mole: 'snake' };
export function ExploreGame({ db, room, roomCode, myId, players, isHost, scores, sound, av, nameOf, msg, onBack }) {
  const r = room.round; const res = room.status === 'result' && room.result;
  const card = useRoleCard(r.number);
  const [sel, setSel] = useState([]);
  const myRole = r.roles?.[myId]; const info = ROLE_INFO[myRole] || ROLE_INFO.explorer; const bad = info.side === 'bad';
  // โหมดเนียน: ซ่อนบทบาทแล้ว → โจร/ผู้ถือตะเกียงเห็นจอแบบนักสำรวจธรรมดา (โค้ดชุดเดียวกัน)
  const vBad = bad && !card.disguise, vLantern = myRole === 'lantern' && !card.disguise;
  const leader = leaderId(r); const amLeader = leader === myId && !res;
  const size = r.sizes?.[r.stage]; const hist = r.history || []; const t = tally(hist);
  const team = r.team || []; const inTeam = team.includes(myId);
  const votes = r.votes || {}; const cards = r.cards || {};
  const mates = Object.keys(r.roles || {}).filter(id => id !== myId && sideOf(r.roles[id]) === 'bad');
  const tx = f => runTransaction(ref(db, `rooms/${roomCode}`), cur => { if (!cur || cur.status !== 'playing' || cur.round?.kind !== 'explore') return; return f(cur); });

  const wide = useMQ('(min-width: 700px)'), big = useMQ('(min-width: 1000px)');
  const turnKey = `${r.stage}-${r.phase}-${r.leader}-${r.rejects}`;
  useEffect(() => { setSel([]); }, [turnKey]);
  // เสียงตามเหตุการณ์ในห้อง (ทุกเครื่องได้ยินพร้อมกัน) — เทียบกับสถานะก่อนหน้า ไม่เล่นตอนเพิ่งเปิดหน้า
  const [mfx, setMfx] = useState(null); const histN = useRef(null);
  useEffect(() => {
    const n = hist.length, was = histN.current; histN.current = n; if (was === null || n <= was) return;
    const m = hist[n - 1]; if (!m) return; const f = { k: Date.now(), ok: m.ok, fails: m.fails || 0, n: (m.team || []).length, stage: m.stage };
    setMfx(f); const t = setTimeout(() => setMfx(x => (x?.k === f.k ? null : x)), MFX_MS + 100); return () => clearTimeout(t);
  }, [hist.length]);
  const [efx, setEfx] = useState(null); const resSeen = useRef(null);
  useEffect(() => {
    const was = resSeen.current; resSeen.current = !!res; if (was === null || was || !res) return;
    const wait = res.reason === 'stages' ? MFX_MS - 150 : 0; const k = Date.now();
    const t1 = setTimeout(() => setEfx({ k }), wait), t2 = setTimeout(() => setEfx(x => (x?.k === k ? null : x)), wait + EFX_MS + 100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [!!res]);
  const prev = useRef(null);
  useEffect(() => {
    const lv = r.lastVote; const s = { phase: r.phase, turn: turnKey, vote: lv ? `${lv.stage}-${lv.attempt}-${lv.approved}` : '', hist: hist.length, res: !!res };
    const p = prev.current; prev.current = s; if (!p || !sound) return;
    const newStage = s.hist > p.hist;
    if (newStage) { [0, 1, 2, 3, 4].slice(0, (r.lastMission?.team || []).length).forEach(i => setTimeout(() => sfx(sound, 'flip'), 380 + i * 140)); setTimeout(() => sfx(sound, r.lastMission?.ok ? 'stageOk' : 'sabotage'), 1150); }
    if (s.res && !p.res) { const rr = room.result || {}; const wait = rr.reason === 'stages' ? MFX_MS - 150 : 0;
      const acc = { killed: ['death', 1350], sabotage: ['sabotage', 1250], saved: ['stageOk', 900] }[endKind(rr)]; setTimeout(() => sfx(sound, acc[0]), wait + acc[1]);
      setTimeout(() => sfx(sound, rr.winner === info.side ? 'win' : 'lose'), wait + 2500); return; }
    let delay = 0;
    if (newStage) delay = MFX_MS - 400;
    else if (s.vote !== p.vote && lv) { sfx(sound, lv.approved ? 'approved' : 'rejected'); delay = 600; }
    if (s.turn !== p.turn) {
      const next = r.phase === 'approve' ? 'propose' : r.phase === 'mission' ? 'march' : r.phase === 'hunt' ? 'tension' : r.phase === 'pick' && amLeader ? 'yourTurn' : null;
      if (next) setTimeout(() => sfx(sound, next), delay);
      if (r.phase === 'mission' && inTeam) setTimeout(() => sfx(sound, 'yourTurn'), delay + 900);
    }
  });

  const toggle = id => { if (!amLeader || r.phase !== 'pick') return; sfx(sound, 'click');
    const next = sel.includes(id) ? sel.filter(x => x !== id) : sel.length >= size ? sel : [...sel, id];
    setSel(next); tx(cur => setDraft(cur, myId, next, turnKey)); };
  const draftIds = amLeader ? sel : r.draft?.k === turnKey ? (r.draft.ids || []) : [];
  async function propose() { if (sel.length !== size) { msg(`เลือกให้ครบ ${size} คน`); return; } sfx(sound, 'confirm'); await tx(cur => proposeTeam(cur, myId, sel)); }
  async function approve(yes) { sfx(sound, 'vote'); await tx(cur => castApprove(cur, myId, yes)); }
  async function play(sab) { sfx(sound, 'click'); await tx(cur => playCard(cur, myId, sab)); }
  const seen = Object.keys(r.roles || {}).filter(id => r.roles[id] === 'traitor'); // ผู้ถือตะเกียงเห็นโจร ยกเว้นจอมแฝงตัว
  async function hunt(id) { sfx(sound, 'vote'); await tx(cur => huntLantern(cur, myId, id)); }
  const huntVotes = r.huntVotes || {};
  async function hostSkipHunt() { if (!confirm('ฝ่ายโจรหลุดหมดแล้ว? จบเกมให้นักสำรวจชนะ')) return; await tx(cur => skipHunt(cur)); }
  async function hostForce(kind) { if (!confirm(kind === 'approve' ? 'สรุปโหวตเลย? คนที่ยังไม่โหวตนับเป็นไม่เห็นด้วย' : 'เปิดผลเลย? สมาชิกที่ยังไม่ส่งนับเป็นสำรวจต่อ')) return; await tx(cur => kind === 'approve' ? resolveApprove(cur, true) : resolveMission(cur, true)); }
  async function hostSkip() { if (!confirm(`ข้ามหัวหน้าคณะ ${nameOf(leader)} ไปคนถัดไป?`)) return; await tx(cur => skipLeader(cur)); }

  const LV = r.lastVote; const LM = r.lastMission;
  const order = (r.order || []).filter(id => room.players?.[id]);
  const ST = STAGES[r.stage] || STAGES[0];
  const showLV = LV && !res && LV.stage === r.stage && ((r.phase === 'pick' && !LV.approved) || (r.phase === 'mission' && LV.approved));
  const huntable = id => sideOf(r.roles?.[id]) !== 'bad';
  const tableTap = res ? null : r.phase === 'pick' && amLeader ? toggle : r.phase === 'hunt' && vBad ? hunt : null;
  const tableVote = id => { if (showLV) { const v = LV.votes?.[id]; return v === true ? ['y', '✓'] : v === false ? ['n', '✕'] : ['s', '✕']; } return !res && r.phase === 'approve' && id in votes ? ['done', '🗳️'] : null; };
  const tableSub = id => {
    if (res) { const ri = ROLE_INFO[r.roles?.[id]] || ROLE_INFO.explorer; return <span className={'ext-sub ' + ri.side}>{ri.icon} {ri.name}</span>; }
    if (r.phase === 'hunt' && vBad) { const who = Object.keys(huntVotes).filter(b => huntVotes[b] === id && room.players?.[b]); return who.length ? <Voters ids={who} av={av} size={18} /> : null; }
    return null;
  };
  const tableStatus = res ? (res.winner === 'good' ? '🏆 นักสำรวจชนะ!' : '🗡️ โจรชนะ!')
    : r.phase === 'pick' ? `👑 ${amLeader ? 'คุณ' : nameOf(leader)} เลือก ${draftIds.length}/${size} คน`
    : r.phase === 'approve' ? `🗳️ โหวตแล้ว ${order.filter(id => id in votes).length}/${order.length}`
    : r.phase === 'mission' ? '🎒 คณะกำลังสำรวจ… รอเปิดผล'
    : r.phase === 'hunt' ? '🔍 โจรตามหาผู้ถือตะเกียง' : '';

  // ปุ่มกลางโต๊ะ (จอคอม) — มือถือยังใช้ปุ่มใต้โต๊ะ
  const tableActs = res ? null
    : r.phase === 'pick' ? (amLeader ? <button className="ext-btn go" disabled={sel.length !== size} onClick={propose}>🗺️ เสนอคณะนี้ ({sel.length}/{size})</button> : <div className="ext-wait">⏳ รอ {nameOf(leader)} เลือกคณะ…</div>)
    : r.phase === 'approve' ? (myId in votes ? <div className="ext-wait">{votes[myId] ? '✓ คุณโหวตให้ไปแล้ว' : '✕ คุณโหวตไม่ให้ไปแล้ว'} — รอคนอื่น</div>
      : <div className="ext-acts"><button className="ext-btn yes" onClick={() => approve(true)}>✓ ให้ไป</button><button className="ext-btn no" onClick={() => approve(false)}>✕ ไม่ให้ไป</button></div>)
    : r.phase === 'mission' ? (inTeam && !cards[myId] ? <div className="ext-acts"><button className="ext-btn yes" onClick={() => play(false)}>🏮 สำรวจต่อ</button><button className="ext-btn no" disabled={!vBad} onClick={() => vBad && play(true)}>💣 ก่อวินาศ</button></div>
      : inTeam ? <div className="ext-wait">ส่งการ์ดแล้ว — รอเปิดผล</div> : null)
    : r.phase === 'hunt' ? (vBad ? <div className="ext-wait">🎯 แตะคนที่คิดว่าเป็นผู้ถือตะเกียง</div> : null) : null;
  return <div className={'explore-game' + (big ? ' big' : '')}>
    <div className="round-top"><span className="eyebrow">รอบที่ {r.number}</span><span className="cat-tag">✅ {t.ok} • 💥 {t.bad}</span></div>

    {mfx && <MissionFx key={'m' + mfx.k} fx={mfx} />}
    {efx && res && <EndFx key={'e' + efx.k} res={res} r={r} av={av} nameOf={nameOf} />}
    <ExploreTrail r={r} res={res} av={av} nameOf={nameOf} myId={myId} leader={leader} team={r.phase === 'pick' ? draftIds : team} wide={wide} />

    <div className="gcols flow"><div className="gmain">
    <ExploreTable big={big} acts={big ? tableActs : null} evil={res ? [] : r.phase === 'hunt' ? Object.keys(r.roles || {}).filter(id => sideOf(r.roles[id]) === 'bad') : vLantern ? seen : vBad ? [myId, ...mates] : []} r={r} room={room} myId={myId} av={av} nameOf={nameOf} res={res} leader={res || r.phase === 'hunt' ? null : leader}
      teamIds={res ? [] : r.phase === 'pick' ? draftIds : r.phase === 'hunt' ? [] : team}
      tap={tableTap} canTap={id => r.phase !== 'hunt' || huntable(id)} targetId={r.phase === 'hunt' && vBad ? huntVotes[myId] : null}
      vote={tableVote} sub={tableSub} result={showLV ? (LV.approved ? ['ok', `✅ ให้ไป! เห็นด้วย ${LV.yes}/${LV.total}`] : ['no', `❌ ไม่ให้ไป — เห็นด้วย ${LV.yes}/${LV.total}`]) : null} status={tableStatus} statusTone={res ? (res.winner === 'good' ? 'good' : 'bad') : ''}
      title={res ? `ผ่าน ${t.ok} • พัง ${t.bad}` : r.phase === 'hunt' ? '🗡️ โอกาสสุดท้ายของโจร' : `ด่านที่ ${r.stage + 1} • ${ST.icon} ${ST.name}`} />
    </div><div className="gside">

    {!res && LM && r.phase !== 'mission' && <div className={'event ' + (LM.ok ? 'ok' : 'fail')}><Art name={LM.ok ? 'flag' : 'bomb'} size={46} /><span><b>ด่าน{STAGES[LM.stage].name}: {LM.ok ? 'ผ่านไปได้!' : 'พัง!'}</b><br />พบการ์ดก่อวินาศ <b>{LM.fails}</b> ใบ • คณะ: {LM.team.map(nameOf).join(', ')}</span></div>}

    {/* เลือกคณะ */}
    {!res && r.phase === 'pick' && <>
      <Phase art="crown" tone={amLeader ? 'me' : ''} kicker={`${ST.icon} ด่านที่ ${r.stage + 1}: ${ST.name}`} title={amLeader ? `คุณเป็นหัวหน้าคณะ! เลือก ${size} คน` : `${nameOf(leader)} กำลังเลือกคณะ ${size} คน`}>
        {amLeader ? 'แตะคนบนโต๊ะเพื่อเลือกคนไปด้วย (เลือกตัวเองก็ได้) แล้วกดเสนอ — ทุกคนจะโหวตว่าเห็นด้วยไหม' : 'คุยกันได้ว่าควรพาใครไป แล้วรอหัวหน้าคณะเสนอ'}</Phase>
      {big ? null : amLeader ? <button className="primary wide" disabled={sel.length !== size} onClick={propose}>🗺️ เสนอคณะนี้ ({sel.length}/{size})</button> : <div className="waiting">⏳ รอหัวหน้าคณะเสนอ…</div>}
      {isHost && !amLeader && <HostBar><button className="secondary" onClick={hostSkip}>⏭️ ข้ามหัวหน้าคณะ {nameOf(leader)}</button></HostBar>}
    </>}

    {/* โหวตคณะ */}
    {!res && r.phase === 'approve' && <>
      <Phase art="approve" tone={myId in votes ? 'good' : 'me'} kicker={`${ST.icon} ด่าน${ST.name} • ค้านมาแล้ว ${r.rejects || 0} ครั้ง`} title="เห็นด้วยกับคณะนี้ไหม?">{nameOf(leader)} เสนอคณะที่มี 🎒 บนโต๊ะ ({team.map(nameOf).join(', ')}) — ต้องเห็นด้วย<b>เกินครึ่ง</b>ถึงได้ออกเดินทาง</Phase>
      {big ? null : myId in votes ? <div className="confirmed">✅ คุณโหวต {votes[myId] ? '👍 เห็นด้วย' : '👎 ค้าน'} แล้ว — รอคนอื่น</div>
        : <div className="choices"><Choice art="check" label="เห็นด้วย" sub="ให้คณะนี้ออกเดินทาง" tone="good" onClick={() => approve(true)} /><Choice art="cross" label="ค้าน" sub="ให้หัวหน้าคนถัดไปเสนอใหม่" tone="bad" onClick={() => approve(false)} /></div>}
      {isHost && <HostBar><button className="secondary" onClick={() => hostForce('approve')}>สรุปโหวตเลย (ไม่รอ)</button></HostBar>}
    </>}

    {/* ตามล่าผู้ถือตะเกียง */}
    {!res && r.phase === 'hunt' && <>
      <Phase art="target" tone="bad" kicker="🗡️ โอกาสสุดท้ายของโจร" title="ตามล่าผู้ถือตะเกียง!">นักสำรวจผ่านครบ {WIN_AT} ด่านแล้ว แต่ถ้าโจร<b>ทุกคนชี้คนเดียวกัน</b>และชี้ถูกตัวผู้ถือตะเกียง = โจรพลิกชนะ<br />🗡️ คนที่มีกรอบแดงบนโต๊ะ = <b>โจรทั้งหมด</b> (เฉลยแล้ว)</Phase>
      {vBad ? <>
        <div className="waiting">🎯 แตะคนบนโต๊ะที่คิดว่าเป็นผู้ถือตะเกียง (เปลี่ยนใจได้)</div>
        <p className="hint">เพื่อนโจร: <b>{mates.map(nameOf).join(', ') || '— ไม่มี —'}</b> • ระบบสรุปเมื่อโจรทุกคนชี้ตรงกัน</p>
      </> : <div className="waiting">⏳ ฝ่ายโจรกำลังเลือกว่าใครคือผู้ถือตะเกียง… {vLantern ? 'ทำตัวเนียน ๆ ไว้!' : 'ช่วยกันมั่วให้โจรสับสน!'}</div>}
      {isHost && <HostBar><button className="secondary" onClick={hostSkipHunt}>ฝ่ายโจรหลุดหมด — จบเกม</button></HostBar>}
    </>}

    {/* ส่งการ์ดสำรวจ */}
    {!res && r.phase === 'mission' && <>
      <Phase art="cards" tone={inTeam && !cards[myId] ? 'me' : ''} kicker={`${ST.icon} ด่านที่ ${r.stage + 1}`} title={`คณะกำลังบุก${ST.name}`}>
        {inTeam ? (cards[myId] ? 'ส่งการ์ดแล้ว รอเพื่อนร่วมคณะ' : vBad ? 'เลือกการ์ดแบบลับ ๆ — ทุกคนเห็นแค่จำนวนการ์ดก่อวินาศ ไม่รู้ว่าใครส่ง' : 'นักสำรวจต้องส่ง “สำรวจต่อ” เสมอ') : `มีการ์ดก่อวินาศ ${r.need?.[r.stage] > 1 ? '2 ใบขึ้นไป' : 'แม้แต่ใบเดียว'} = ด่านพัง`}</Phase>
      {!big && inTeam && !cards[myId] && <div className="choices"><Choice art="lantern" label="สำรวจต่อ" sub="ช่วยให้ผ่านด่าน" tone="good" onClick={() => play(false)} />{vBad ? <Choice art="bomb" label="ก่อวินาศ" sub="แอบทำให้ด่านพัง" tone="bad" onClick={() => play(true)} /> : <Choice art="explorer" label="นักสำรวจ" sub="ส่งได้แค่สำรวจต่อ" disabled />}</div>}
      {isHost && <HostBar><button className="secondary" onClick={() => hostForce('mission')}>เปิดผลเลย (ไม่รอคนหลุด)</button></HostBar>}
    </>}

    {/* จบเกม */}
    {res && <>
      <Outcome art={res.winner === 'good' ? 'treasure' : 'skull'} tone={res.winner === 'good' ? 'good' : 'bad'} title={res.winner === 'good' ? 'นักสำรวจคว้าสมบัติได้! 🏆' : 'โจรขุดสมบัติชนะ! 🗡️'}>
        {res.reason === 'rejects' ? `คณะถูกค้านติดกัน ${MAX_REJECT} ครั้ง จนแตกคอกันเอง`
          : res.reason === 'hunt' ? (r.hunt?.skipped ? `ผ่านด่านครบ ${WIN_AT} ด่าน (ฝ่ายโจรไม่ได้ชี้ตัว)` : r.hunt?.hit ? `ผ่านด่านครบ ${WIN_AT} ด่าน แต่โจรชี้ตัวผู้ถือตะเกียง ${nameOf(r.hunt.target)} ถูก! โจรพลิกชนะ 😱` : `ผ่านด่านครบ ${WIN_AT} ด่าน และโจรชี้ผิดคน (ชี้ ${nameOf(r.hunt?.target)})`)
          : res.winner === 'good' ? `ผ่านด่านครบ ${WIN_AT} ด่าน` : `ด่านพังครบ ${WIN_AT} ด่าน`}
      </Outcome>
      <SecH icon="🎭">บทบาทของแต่ละคน</SecH>
      <RevealGrid av={av} nameOf={nameOf} items={players.map(p => { const k = r.roles?.[p.id]; const ri = ROLE_INFO[k] || ROLE_INFO.explorer; return { id: p.id, art: ROLE_ART[k] || 'explorer', label: ri.name, bad: ri.side === 'bad' }; })} />
      <SecH icon="🏅">ตารางคะแนนสะสม</SecH>
      <Leaderboard players={players} scores={scores} points={res.points} myId={myId} av={av} />
      {isHost ? <button className="primary wide" onClick={onBack}><RotateCcw size={17} /> กลับห้องรอแล้วเล่นรอบใหม่</button> : <div className="waiting">รอหัวหน้าห้องเริ่มรอบใหม่…</div>}
    </>}

    {/* บทบาท */}
    {!res && <RoleCard show={card.show} onToggle={card.toggle} onFake={card.fake} faking={card.disguise} art={ROLE_ART[myRole] || 'explorer'} cover="map" name={info.name} side={bad ? 'bad' : 'good'} sideLabel={bad ? '🗡️ ฝ่ายโจร' : '🧭 ฝ่ายนักสำรวจ'}>
      <p>{info.desc}</p>
      {bad && <div className="info-line">พวกเดียวกัน: {mates.length ? <><Voters ids={mates} av={av} /> <b>{mates.map(nameOf).join(', ')}</b></> : '— ไม่มี —'}</div>}
      {myRole === 'lantern' && <div className="info-line">🏮 โจรที่ส่องเห็น: {seen.length ? <><Voters ids={seen} av={av} /> <b className="bad">{seen.map(nameOf).join(', ')}</b></> : '— ไม่มี —'}{Object.values(r.roles || {}).includes('mole') && <small> (มีจอมแฝงตัวอีก 1 คนที่มองไม่เห็น)</small>}</div>}
    </RoleCard>}

    {hist.length > 0 && <><SecH icon="📜">บันทึกการเดินทาง</SecH><ul className="head-log">{[...hist].reverse().map((h, i) => <li key={i}>
      {STAGES[h.stage].icon} <b>{STAGES[h.stage].name}</b> — หัวหน้า {nameOf(h.leader)} พา <Voters ids={h.team} av={av} size={20} /> {h.team.map(nameOf).join(', ')} → {h.ok ? <span className="ok">ผ่าน</span> : <span className="bad">พัง</span>} (ก่อวินาศ {h.fails})
    </li>)}</ul></>}
    </div></div>
  </div>;
}
