// หน้าดูฉากหลัง/หน้าปก/ปุ่มทุกเกม (ไม่ได้ใช้ในเกมจริง) — /art-demo.html • ?v=cover ?v=bg หรือ ?v=ui (ปุ่มครบทุกสถานะ) • &id=เกม1,เกม2 • &n=จำนวนคอลัมน์
import React from 'react';
import { createRoot } from 'react-dom/client';
import './src/style.css'; import './src/themes.css'; import './src/play.css'; import './src/effects.css'; import './src/hub.css'; import './src/juice.css'; import './src/char.css';
import './src/cardgames.css'; import './src/checkpoint.css'; import './src/deal.css'; import './src/quiz.css'; import './src/draw.css'; import './src/clue.css'; import './src/casino.css'; import './src/game.css'; import './src/toon.css';
import { SceneArt, HubArt } from './src/art.jsx';
import { Backdrop } from './src/ui.jsx';
import { Extra, Wolf, Mouse } from './src/beasts.jsx';
const Q = new URLSearchParams(location.search), v = Q.get('v') || 'all', n = +Q.get('n') || 4;
const ALL = ['spyfall', 'spy', 'headword', 'explore', 'werewolf', 'cake', 'boom', 'tam', 'deal', 'checkpoint', 'clue', 'draw', 'taak', 'sirai', 'insider', 'niti', 'kwai', 'dig', 'snake', 'yadong', 'quiz', 'pics', 'pokdeng', 'poker'];
const ids = Q.get('id') ? Q.get('id').split(',') : ALL;
const Cast = () => <svg viewBox="0 0 400 260" style={{ width: '100%', background: '#cfc6e6', borderRadius: 12 }}><Extra who="farmer" x={50} y={240} size={74} /><Extra who="lady" x={125} y={240} size={74} /><Extra who="spy" x={200} y={240} size={74} /><Wolf x={240} y={130} size={160} pose="stand" /><g transform="translate(60 120) scale(1.4)"><Mouse /></g></svg>;
const G = ({ c, children }) => <div style={{ display: 'grid', gridTemplateColumns: `repeat(${c},1fr)`, gap: 12, padding: 12 }}>{children}</div>;
const Row = ({ t, children }) => <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', margin: '10px 0' }}><small style={{ width: 74, color: 'var(--muted)' }}>{t}</small>{children}</div>;
const Kit = ({ id }) => <div data-theme={id} className="room-page in-game" style={{ background: 'color-mix(in srgb,var(--panel) 80%,transparent)', border: '2.5px solid #2a2340', borderRadius: 18, padding: '10px 18px', color: 'var(--text)', fontFamily: 'var(--body)' }}><b style={{ fontFamily: 'var(--display)', fontSize: 22 }}>{id} • ปุ่มที่ใช่ กู้ ญี่ปุ่น</b>
  {[['ปกติ', ''], ['ชี้', 'k-hover'], ['กด', 'k-active'], ['โฟกัส', 'k-focus']].map(([n, k]) => <Row key={k} t={n}><button className={'primary ' + k}>เริ่มเกม ที่นี่</button><button className={'secondary ' + k}>เปิดดูบทบาท</button><button className={'link-btn ' + k} style={{ margin: 0 }}>ซ่อนคำใบ้</button><button className={'icon-btn ' + k}>⚙️</button><button className={'kick-btn ' + k}>✕</button></Row>)}
  <Row t="กดไม่ได้"><button disabled className="primary">รอเพื่อนก่อน</button><button disabled className="secondary">ข้ามตา</button><button disabled className="uc-cat on">อาหาร<small>เลือกอยู่</small></button><button disabled className="uc-cat">สถานที่<small>40 คำ</small></button></Row>
  <Row t="เลือก"><button className="uc-cat on">อาหาร<small>เลือกอยู่</small></button><button className="uc-cat">สถานที่<small>40 คำ</small></button><div className="cw-nums" style={{ display: 'flex', gap: 8 }}>{[1, 2, 3].map(i => <button key={i} style={{ width: 44 }} className={i === 2 ? 'on' : ''}>{i}</button>)}</div><div className="seg"><button className="on">ทั้งหมด</button><button>2 คน</button></div></Row>
  <Row t="โหวต"><div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}><button className="choice good sel"><b>เห็นด้วย</b><small>เลือกแล้ว</small></button><button className="choice bad"><b>ค้าน</b><small>ไม่ให้ไป</small></button><button className="choice"><b>งดออกเสียง</b><small>เฉย ๆ</small></button></div></Row>
  <Row t="ความหมาย"><button className="ext-btn yes">ตกลง</button><button className="ext-btn no">ไม่เอา</button><button className="ext-btn go">ลุย!</button><button className="nope-btn">ห้าม!</button></Row></div>;
createRoot(document.getElementById('root')).render(<>
  {v === 'ui' && <G c={n}>{ids.map(id => <Kit key={id} id={id} />)}</G>}
  {v !== 'bg' && v !== 'ui' && <G c={n}>{ids.map(id => <div key={id} className="gtile" data-theme={id} style={{ position: 'relative', aspectRatio: '16/10', borderRadius: 12, overflow: 'hidden' }}><SceneArt id={id} /></div>)}<Cast /></G>}
  {v === 'hub' && <div style={{ height: 330, position: 'relative' }}><HubArt /></div>}
  {v !== 'cover' && v !== 'hub' && v !== 'ui' && <G c={Q.get('n') ? n : 2}>{ids.map(id => <div key={id} data-theme={id} style={{ position: 'relative', aspectRatio: '1600/760', overflow: 'hidden', background: 'var(--bg)', transform: 'translateZ(0)' }}><Backdrop theme={id} /><style>{'.backdrop{height:100%!important;opacity:1!important}'}</style><b style={{ position: 'absolute', left: 8, top: 4, color: '#fff' }}>{id}</b></div>)}</G>}
</>);
