'use client';

import { useEffect, useState } from 'react';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { ICON_MAP, IconX } from './icons';

const ICON_OPTIONS = [
  { key: 'building', label: '教学楼' },
  { key: 'book', label: '图书馆' },
  { key: 'lab', label: '实验室' },
  { key: 'sport', label: '运动' },
  { key: 'food', label: '食堂' },
  { key: 'home', label: '宿舍' },
  { key: 'hall', label: '报告厅' },
  { key: 'gate', label: '校门' },
  { key: 'heart', label: '人文' },
  { key: 'star', label: '标志' },
  { key: 'map', label: '其它' },
];

const EMPTY = { name: '', intro: '', icon: 'building', x: 50, y: 50, ord: 99, image: '', images: [] };

/**
 * 地标编辑器：新增 / 编辑同一个表单，所有人登录后都能用。
 * 封面图 1 张、图集最多 6 张，简介放宽到 600 字。
 */
export default function LandmarkEditor({ open, landmark, defaultPos, onClose, onSaved, onDeleted }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [coverKey, setCoverKey] = useState(0);
  const [galleryKey, setGalleryKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    if (landmark) {
      setForm({
        ...EMPTY,
        ...landmark,
        intro: landmark.intro || '',
        image: landmark.image || '',
        images: Array.isArray(landmark.images) ? landmark.images : [],
      });
    } else {
      setForm({ ...EMPTY, x: defaultPos?.x ?? 50, y: defaultPos?.y ?? 50 });
    }
    setCoverKey((k) => k + 1);
    setGalleryKey((k) => k + 1);
  }, [open, landmark, defaultPos]);

  if (!open) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function save(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast('给地标起个名字吧');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/campus/landmarks', {
        method: landmark ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(landmark ? { id: landmark.id, ...form } : form),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '保存失败');
        return;
      }
      toast(landmark ? '已保存' : '地标已添加');
      onSaved?.(data?.landmark);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const ok = await confirm({
      title: `删除地标「${landmark.name}」？`,
      desc: '地图上的这个点会立刻消失，删了就找不回来了。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/campus/landmarks?id=${landmark.id}`, { method: 'DELETE' });
    if (!res.ok) {
      toast('删除失败');
      return;
    }
    toast('已删除');
    onDeleted?.(landmark.id);
  }

  const PreviewIcon = ICON_MAP[form.icon] || ICON_MAP.building;

  return (
    <div className="m3-sheet-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <form className="m3-sheet lmk-sheet" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <div className="m3-sheet-handle" aria-hidden="true" />

        <div className="lmk-sheet-head">
          <span className="cmap-detail-icon"><PreviewIcon width={20} height={20} /></span>
          <h3 className="m3-sheet-title">{landmark ? '编辑地标' : '添加地标'}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
            <IconX width={16} height={16} />
          </button>
        </div>

        <div className="field">
          <label className="label" htmlFor="lmk-name">名称（最多 20 字）</label>
          <input
            id="lmk-name"
            className="input"
            value={form.name}
            maxLength={20}
            autoFocus
            onChange={(e) => set({ name: e.target.value })}
            placeholder="主教学楼 / 操场东侧小卖部"
          />
        </div>

        <div className="field">
          <span className="label">图标</span>
          <div className="lmk-icons">
            {ICON_OPTIONS.map((o) => {
              const I = ICON_MAP[o.key] || ICON_MAP.building;
              return (
                <button
                  key={o.key}
                  type="button"
                  className={`lmk-icon${form.icon === o.key ? ' on' : ''}`}
                  onClick={() => set({ icon: o.key })}
                  title={o.label}
                  aria-pressed={form.icon === o.key}
                >
                  <I width={16} height={16} />
                  <span>{o.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="lmk-intro">简介（最多 600 字）</label>
          <textarea
            id="lmk-intro"
            className="textarea"
            rows={5}
            maxLength={600}
            value={form.intro}
            onChange={(e) => set({ intro: e.target.value })}
            placeholder="这里是做什么的、什么时候建的、有什么故事，都可以写"
          />
          <span className="lmk-count">{form.intro.length}/600</span>
        </div>

        <div className="field">
          <span className="label">封面图（显示在详情页顶部）</span>
          <ImageAttacher key={coverKey} max={1} initial={form.image ? [form.image] : []} onChange={(urls) => set({ image: urls[0] || '' })} />
        </div>

        <div className="field">
          <span className="label">图集（最多 6 张）</span>
          <ImageAttacher key={galleryKey} max={6} initial={form.images} onChange={(urls) => set({ images: urls })} />
        </div>

        <div className="lmk-coord-row">
          <div className="field">
            <label className="label" htmlFor="lmk-x">横向位置（%）</label>
            <input id="lmk-x" className="input" type="number" min="4" max="96" step="0.5" value={form.x} onChange={(e) => set({ x: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="lmk-y">纵向位置（%）</label>
            <input id="lmk-y" className="input" type="number" min="4" max="96" step="0.5" value={form.y} onChange={(e) => set({ y: Number(e.target.value) })} />
          </div>
        </div>
        <p className="small muted" style={{ margin: '-4px 0 4px' }}>
          想挪位置的话，在地图上点一下就会自动填好这两个数。
        </p>

        <div className="field">
          <label className="label" htmlFor="lmk-ord">排序（数字小的排前面）</label>
          <input id="lmk-ord" className="input" type="number" value={form.ord} onChange={(e) => set({ ord: Number(e.target.value) })} />
        </div>

        <div className="lmk-sheet-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? '保存中…' : landmark ? '保存修改' : '添加地标'}
          </button>
          {landmark ? (
            <button type="button" className="btn btn-danger" onClick={remove}>删除</button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
          )}
        </div>
      </form>
    </div>
  );
}
