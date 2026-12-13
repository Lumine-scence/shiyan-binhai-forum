'use client';

import { useEffect, useState } from 'react';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { IconPlus, IconTrash, IconEdit, IconStar } from './icons';

const PRESETS = [
  'linear-gradient(120deg, #04331a 0%, #00602c 45%, #00843d 100%)',
  'linear-gradient(120deg, #0f172a 0%, #134e4a 55%, #0f766e 100%)',
  'linear-gradient(120deg, #4c1d95 0%, #6d28d9 50%, #a78bfa 100%)',
  'linear-gradient(120deg, #7c2d12 0%, #b45309 55%, #f59e0b 100%)',
];

const EMPTY = { tag: '', title: '', desc: '', ctaLabel: '查看', ctaHref: '/', image: null, gradient: PRESETS[0], ord: 99 };

export default function AdminBanners() {
  const toast = useToast();
  const confirm = useConfirm();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [pickerKey, setPickerKey] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch('/api/admin/banners');
    if (res.ok) {
      const d = await res.json();
      setList(d.banners || []);
    }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  function reset() {
    setForm(EMPTY);
    setImages([]);
    setPickerKey((k) => k + 1);
    setEditingId(null);
  }

  function startEdit(b) {
    setEditingId(b.id);
    setForm({ ...b, ord: b.ord });
    setImages(b.image ? [b.image] : []);
    setPickerKey((k) => k + 1);
  }

  async function save(e) {
    e.preventDefault();
    if (!form.title.trim()) { toast('标题必填'); return; }
    setBusy(true);
    try {
      const payload = {
        ...form,
        image: images[0] || null,
        gradient: images[0] ? null : form.gradient,
      };
      const res = await fetch('/api/admin/banners', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...payload } : payload),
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

  async function remove(b) {
    const ok = await confirm({ title: `删除轮播「${b.title.split('\n')[0]}」？`, confirmLabel: '删除', danger: true });
    if (!ok) return;
    const res = await fetch(`/api/admin/banners?id=${b.id}`, { method: 'DELETE' });
    if (!res.ok) { toast('删除失败'); return; }
    toast('已删除');
    load();
  }

  return (
    <section>
      <form className="card pad admin-form" onSubmit={save}>
        <div className="admin-form-head">
          <IconStar width={16} height={16} />
          <span>{editingId ? '编辑轮播项' : '新增轮播项'}</span>
        </div>
        <div className="admin-form-grid">
          <div className="field">
            <label className="label">小标签（最多 8 字）</label>
            <input className="input" value={form.tag} maxLength={8} onChange={(e) => setForm({ ...form, tag: e.target.value })} placeholder="校园名片" />
          </div>
          <div className="field">
            <label className="label">排序（小的在前）</label>
            <input className="input" type="number" value={form.ord} onChange={(e) => setForm({ ...form, ord: Number(e.target.value) })} />
          </div>
        </div>
        <div className="field">
          <label className="label">标题（换行会被保留，最多 60 字）</label>
          <textarea className="textarea" rows={2} value={form.title} maxLength={60} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={'第一行\n第二行'} />
        </div>
        <div className="field">
          <label className="label">副标题（选填）</label>
          <input className="input" value={form.desc} maxLength={60} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
        </div>
        <div className="admin-form-grid">
          <div className="field">
            <label className="label">按钮文字</label>
            <input className="input" value={form.ctaLabel} maxLength={10} onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })} />
          </div>
          <div className="field">
            <label className="label">跳转地址（站内路径或 http 链接）</label>
            <input className="input" value={form.ctaHref} onChange={(e) => setForm({ ...form, ctaHref: e.target.value })} placeholder="/campus" />
          </div>
        </div>
        <div className="field">
          <label className="label">背景图（不选就用纯渐变）</label>
          <ImageAttacher key={pickerKey} max={1} onChange={setImages} disabled={busy} />
        </div>
        {images.length === 0 && (
          <div className="field">
            <label className="label">渐变色（点一下切换）</label>
            <div className="banner-presets">
              {PRESETS.map((g) => (
                <button
                  type="button"
                  key={g}
                  className={`banner-preset${form.gradient === g ? ' on' : ''}`}
                  style={{ background: g }}
                  aria-label="选择这个渐变"
                  onClick={() => setForm({ ...form, gradient: g })}
                />
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>{busy ? '保存中…' : editingId ? '保存修改' : '添加'}</button>
          {editingId && <button type="button" className="btn btn-sm btn-ghost" onClick={reset}>取消编辑</button>}
        </div>
      </form>

      <div className="admin-list">
        {loading ? (
          <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">加载中…</p></div>
        ) : list.length === 0 ? (
          <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">还没有轮播项，首页会显示为空</p></div>
        ) : list.map((b) => (
          <div className="admin-row card" key={b.id}>
            <span
              className="banner-thumb"
              style={{
                background: b.image ? `url(${b.image}) center/cover` : b.gradient,
              }}
            />
            <div className="admin-row-main">
              <div className="admin-row-head">
                <span className="tag tag-brand">{b.tag || '轮播'}</span>
                <span className="small muted">排序 {b.ord} · {b.ctaLabel || '查看'} → {b.ctaHref}</span>
              </div>
              <b className="admin-post-title">{b.title.split('\n').join(' / ')}</b>
              {b.desc && <p className="small muted" style={{ ...{ display: '-webkit-box', WebkitLineClamp: '1', WebkitBoxOrient: 'vertical', overflow: 'hidden' }, margin: '2px 0 0' }}>{b.desc}</p>}
            </div>
            <div className="admin-row-actions">
              <button type="button" className="btn btn-sm" onClick={() => startEdit(b)}>
                <IconEdit width={14} height={14} /> 编辑
              </button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(b)} aria-label="删除">
                <IconTrash width={14} height={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
