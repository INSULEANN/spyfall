// กันจอขาว: เกมพังกลางคัน → โชว์หน้าช่วยเหลือแทน ห้องเสียงกับรายชื่อยังอยู่ • หน้ารอโหลดไฟล์เกม
import React from 'react';
import { RotateCcw } from 'lucide-react';

export let reloading = false;   // กดโหลดหน้าใหม่เอง → ไม่ต้องถามยืนยันออกจากเกม
export const hardReload = () => { reloading = true; location.reload(); };

// stamp เปลี่ยน (เกมเดินไปช่วงถัดไป) = ลองวาดใหม่เอง เพราะจุดที่พังมักผ่านไปแล้ว
export class Guard extends React.Component {
  state = { err: null, stamp: null };
  static getDerivedStateFromError(err) { return { err }; }
  static getDerivedStateFromProps(p, s) { return s.stamp === p.stamp ? null : { stamp: p.stamp, err: null }; }
  componentDidCatch(err, info) { console.error('[guard]', this.props.where, err, info?.componentStack); }
  render() {
    const { err } = this.state, { root, onLobby, onLeave, version, where } = this.props; if (!err) return this.props.children;
    const home = () => { try { sessionStorage.removeItem('sf-room'); } catch { /* ignore */ } reloading = true; location.href = location.pathname; };
    return <div className={'guard' + (root ? ' root' : '')} role="alert">
      <span className="guard-ico" aria-hidden="true">🙈</span><h2>อุ๊ย หน้านี้สะดุด</h2>
      <p>{root ? 'ห้องและแต้มยังอยู่ กดปุ่มนี้เพื่อกลับเข้าที่เดิม' : 'เพื่อนยังเล่นต่อได้ แต้มและที่นั่งของคุณยังอยู่ กดปุ่มนี้เพื่อกลับเข้าเกม'}</p>
      <div className="guard-btns"><button type="button" className="primary" onClick={hardReload}><RotateCcw size={17} /> กลับเข้าห้องเดิม</button>
        {onLobby && <button type="button" className="secondary" onClick={() => { if (confirm('จบตานี้แล้วพาทุกคนกลับห้องรอ?')) onLobby(); }}>จบตานี้ กลับห้องรอทั้งวง</button>}
        <button type="button" className="secondary" onClick={onLeave || home}>{onLeave ? 'ออกจากห้อง' : 'ไปหน้ารวมเกม'}</button></div>
      <small>ถ้ายังสะดุดอยู่ แคปหน้านี้ส่งให้คนทำเว็บ: v{version} • {where} • {String(err?.message || err).slice(0, 140)}</small>
    </div>;
  }
}
export function GameLoading({ failed, onRetry, name }) {
  return <div className="guard" role="status">{failed ? <><span className="guard-ico" aria-hidden="true">📡</span><h2>โหลดเกมไม่สำเร็จ</h2><p>เน็ตอาจสะดุด หรือเว็บเพิ่งอัปเดต</p>
    <div className="guard-btns"><button type="button" className="primary" onClick={onRetry}>ลองอีกครั้ง</button><button type="button" className="secondary" onClick={hardReload}>โหลดหน้าใหม่</button></div></>
    : <><span className="guard-spin" aria-hidden="true" /><p>กำลังเตรียม{name}…</p></>}</div>;
}
