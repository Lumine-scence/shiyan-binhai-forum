'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ImageAttacher from './ImageAttacher';
import { useToast, useConfirm } from './Feedback';
import { IconPlus, IconEdit, IconTrash, IconCheck, IconX } from './icons';

/**
 * 校园实景：像帖子一样由同学上传，作者与管理员可改简介、换图、删除。
 */
export default function CampusPhotos({ photos = [], me }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [images, setImages] = useState([]);
  const [pickerKey, setPickerKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editCaption, setEditCaption] = useState('');

  const canPost = !!me && !(me.mutedUntil && me.mutedUntil > Date.now());

  async function submit(e) {
    e.preventDefault();
    if (!images.length) { toast('先选一张图片'); return; }
    setBusy(true);
    try {
      const res = await fetch('/api/campus/photos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagePath: images[0], caption }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '发布失败'); return; }
      toast('已发布');
      setCaption('');
      setImages([]);
      setPickerKey((k) => k + 1);
      setOpen(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function saveCaption(p) {
    const res = await fetch(`/api/campus/photos/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caption: editCaption }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '保存失败'); return; }
    setEditing(null);
    toast('已保存');
    router.refresh();
  }

  async function remove(p) {
    const ok = await confirm({
      title: '删除这张实景？',
      desc: '删除后其他同学也看不到了。',
      confirmLabel: '删除',
      danger: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/campus/photos/${p.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => null);
    if (!res.ok) { toast(data?.error || '删除失败'); return; }
    toast('已删除');
    router.refresh();
  }

  return (
    <>
      <section className="section-head">
        <h2 className="section-title">校园实景 · {photos.length}</h2>
        {canPost && (
          <button type="button" className="btn btn-sm" onClick={() => setOpen((v) => !v)}>
            <IconPlus width={14} height={14} /> 发布实景
          </button>
        )}
      </section>

      {open && canPost && (
        <form className="card pad campus-photo-form" onSubmit={submit}>
          <div className="field">
            <span>图片（会自动压缩到 1MB 以下）</span>
            <ImageAttacher key={pickerKey} max={1} onChange={setImages} disabled={busy} />
          </div>
          <div className="field">
            <span>一句话简介（选填，最多 80 字）</span>
            <input
              className="input"
              value={caption}
              maxLength={80}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="例如：雨后的中庭，红砖颜色特别正"
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !images.length}>
              {busy ? '发布中…' : '发布'}
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>取消</button>
          </div>
        </form>
      )}

      {photos.length === 0 ? (
        <div className="empty" style={{ padding: '32px 16px' }}>
          <p className="muted">还没有实景照片，来传第一张吧。</p>
        </div>
      ) : (
        <div className="gallery campus-gallery">
          {photos.map((p) => (
            <figure key={p.id}>
              <a href={p.imagePath} target="_blank" rel="noreferrer">
                <img src={p.imagePath} alt={p.caption || '校园实景'} loading="lazy" />
              </a>
              <figcaption>
                {editing === p.id ? (
                  <div className="photo-edit-row">
                    <input
                      className="input"
                      style={{ height: 30, fontSize: 12.5 }}
                      value={editCaption}
                      maxLength={80}
                      onChange={(e) => setEditCaption(e.target.value)}
                      autoFocus
                    />
                    <button type="button" className="icon-btn" onClick={() => saveCaption(p)} aria-label="保存">
                      <IconCheck width={14} height={14} />
                    </button>
                    <button type="button" className="icon-btn" onClick={() => setEditing(null)} aria-label="取消">
                      <IconX width={14} height={14} />
                    </button>
                  </div>
                ) : (
                  <div className="photo-cap-row">
                    <span>{p.caption || '校园实景'}</span>
                    {p.canManage && (
                      <span className="photo-tools">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="改简介"
                          onClick={() => { setEditing(p.id); setEditCaption(p.caption || ''); }}
                        >
                          <IconEdit width={13} height={13} />
                        </button>
                        <button type="button" className="icon-btn" aria-label="删除" onClick={() => remove(p)}>
                          <IconTrash width={13} height={13} />
                        </button>
                      </span>
                    )}
                  </div>
                )}
                <span className="photo-meta">{p.author?.nickname || '同学'}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
