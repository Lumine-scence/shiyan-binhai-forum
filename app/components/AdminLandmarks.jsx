'use client';

import { useEffect, useState } from 'react';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { IconPlus, IconTrash, IconEdit, IconMap } from './icons';

const ICON_OPTIONS = [
  { key: 'building', label: '教学楼' },
  { key: 'book', label: '图书馆 / 书' },
  { key: 'lab', label: '实验室' },
  { key: 'sport', label: '运动' },
  { key: 'food', label: '食堂' },
  { key: 'home', label: '宿舍' },
  { key: 'hall', label: '报告厅' },
  { key: 'gate', label: '校门' },
  { key: 'heart', label: '人文' },
  { key: 'map', label: '其它' },
];

const EMPTY = { name: '', intro: '', icon: 'building', x: 50, y: 50, ord: 99 };

export default function AdminLandmarks() {
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mapImage, setMapImage] = useState('/img/campus-aerial.jpg');
  const [mapPick, setMapPick] = useState([]);
  const [mapKey, setMapKey] = useState(0);
  const [mapBusy, setMapBusy] = useState(false);

  async function load() {
    const res = await fetch('/api/admin/landmarks');
    if (res.ok) {
      const d = await res.json();
      setList(d.landmarks || []);
      if (d.mapImage) setMapImage(d.mapImage);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function reset() {
    setForm(EMPTY);
    setEditingId(null);
  }

  function startEdit(l) {
    setEditingId(l.id);
    setForm({ ...l });
  }

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) { toast('名称必填'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/landmarks', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '保存失败'); return; }
      toast(editingId ? '已保存' : '已添加');
      reset();
      load();
    } finally {
      setBusy(false);
    }
  }

  async function saveMapImage() {
    if (!mapPick.length) { toast('先选一张底图'); return; }
    setMapBusy(true);
    try {
      const res = await fetch('/api/admin/landmarks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapImage: mapPick[0] }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '保存失败'); return; }
      setMapImage(mapPick[0]);
      setMapPick([]);
      setMapKey((k) => k + 1);
      toast('底图已更新');
    } finally {
      setMapBusy(false);
    }
  }

  async function remove(l) {
    const ok = await confirm({ title: `删除地标「${l.name}」？`, desc: '地图上会立刻消失。', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const res = await fetch(`/api/admin/landmarks?id=${l.id}`, { method: 'DELETE' });
    if (!res.ok) { toast('删除失败'); return; }
    toast('已删除');
    load();
  }

  return (
    <section>
      <div className="card pad admin-form">
        <div className="admin-form-head">
          <IconMap width={16} height={16} />
          <span>地图底图</span>
        </div>
        <div className="map-bg-row">
          <img className="map-bg-thumb" src={mapImage} alt="当前底图" />
          <div style={{ flex: 1, minWidth: 180 }}>
            <ImageAttacher key={mapKey} max={1} onChange={setMapPick} disabled={mapBusy} />
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={saveMapImage} disabled={mapBusy || !mapPick.length}>
              {mapBusy ? '保存中…' : '用这张做底图'}
            </button>
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>建议 16:10 左右的横向图片，地标坐标按百分比落在图上。</p>
      </div>

      <form className="card pad admin-form" onSubmit={save}>
        <div className="admin-form-head">
          <IconMap width={16} height={16} />
          <span>{editingId ? '编辑地标' : '新增地标'}</span>
        </div>
        <div className="admin-form-grid">
          <div className="field">
            <label className="label">名称（最多 20 字）</label>
            <input className="input" value={form.name} maxLength={20} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="主教学楼" />
          </div>
          <div className="field">
            <label className="label">图标</label>
            <select className="input" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
              {ICON_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="label">介绍（最多 120 字）</label>
          <textarea className="textarea" rows={2} value={form.intro} maxLength={120} onChange={(e) => setForm({ ...form, intro: e.target.value })} placeholder="这栋楼是做什么的、有什么好玩的" />
        </div>
        <div className="admin-form-grid">
          <div className="field">
            <label className="label">地图横向位置 0–100（左 → 右）</label>
            <input className="input" type="number" min="0" max="100" value={form.x} onChange={(e) => setForm({ ...form, x: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label className="label">地图纵向位置 0–100（上 → 下）</label>
            <input className="input" type="number" min="0" max="100" value={form.y} onChange={(e) => setForm({ ...form, y: Number(e.target.value) })} />
          </div>
        </div>
        <div className="field">
          <label className="label">坐标预览（拖动数值看红点在哪儿）</label>
          <div
            className="coord-preview"
            style={{ backgroundImage: `url(${mapImage})` }}
            aria-label="坐标位置预览"
          >
            <span className="coord-dot" style={{ left: `${form.x}%`, top: `${form.y}%` }} />
          </div>
        </div>
        <div className="field">
          <label className="label">排序（小的在前）</label>
          <input className="input" type="number" value={form.ord} onChange={(e) => setForm({ ...form, ord: Number(e.target.value) })} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? '保存中…' : editingId ? '保存修改' : '添加地标'}</button>
          {editingId && <button type="button" className="btn btn-sm btn-ghost" onClick={reset}>取消编辑</button>}
        </div>
      </form>

      <div className="admin-list">
        {loading ? (
          <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">加载中…</p></div>
        ) : list.length === 0 ? (
          <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">还没有地标，校园地图会是空的</p></div>
        ) : list.map((l) => (
          <div className="admin-row card" key={l.id}>
            <div className="admin-row-main">
              <div className="admin-row-head">
                <span className="tag">{ICON_OPTIONS.find((o) => o.key === l.icon)?.label || l.icon}</span>
                <span className="small muted">位置 {l.x}, {l.y} · 排序 {l.ord}</span>
              </div>
              <b className="admin-post-title">{l.name}</b>
              {l.intro && <p className="small muted" style={{ margin: '2px 0 0' }}>{l.intro}</p>}
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-sm" onClick={() => startEdit(l)}>
                <IconEdit width={14} height={14} /> 编辑
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(l)} aria-label="删除">
                <IconTrash width={14} height={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
