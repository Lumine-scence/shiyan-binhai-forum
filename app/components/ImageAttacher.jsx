'use client';

import { useRef, useState } from 'react';
import { compressImage, uploadImage, formatBytes } from '@/lib/image-client';
import { useToast } from './Feedback';
import { IconPlus, IconX } from './icons';

/**
 * 发帖配图：选图后先在浏览器里压到 1MB 以下，再上传，最后把 URL 交给父组件。
 * 父组件用 key 重新挂载即可清空（发帖成功后）；编辑帖子时用 initial 带入已有配图。
 */
export default function ImageAttacher({ max = 4, disabled = false, onChange, initial = [] }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [items, setItems] = useState(() =>
    (initial || []).filter(Boolean).slice(0, max).map((url, i) => ({
      key: `seed-${i}-${url}`,
      status: 'done',
      preview: url,
      url,
      size: 0,
    })),
  );

  function sync(next) {
    setItems(next);
    onChange?.(next.filter((i) => i.url).map((i) => i.url));
  }

  async function pick(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const room = max - items.length;
    if (room <= 0) {
      toast(`最多 ${max} 张图片`);
      return;
    }
    const chosen = files.slice(0, room);
    if (files.length > room) toast(`最多 ${max} 张，多余的已忽略`);

    let working = [...items];
    for (const file of chosen) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      working = [...working, { key, status: 'compressing', preview: null, url: null, size: 0 }];
      sync(working);
      try {
        const { blob, oversized, width, height } = await compressImage(file, { maxDim: 1600 });
        const preview = URL.createObjectURL(blob);
        working = working.map((i) => (i.key === key ? { ...i, status: 'uploading', preview, size: blob.size, width, height } : i));
        sync(working);

        const up = await uploadImage(blob);
        working = working.map((i) => (i.key === key ? { ...i, status: 'done', url: up.url, size: up.size ?? blob.size } : i));
        sync(working);
        if (oversized) toast('有一张压到极限仍偏大，已按最小体积上传');
      } catch (err) {
        working = working.map((i) => (i.key === key ? { ...i, status: 'error' } : i));
        sync(working);
        toast(err.message || '图片处理失败');
      }
    }
  }

  function remove(key) {
    const target = items.find((i) => i.key === key);
    if (target?.preview?.startsWith('blob:')) URL.revokeObjectURL(target.preview);
    sync(items.filter((i) => i.key !== key));
  }

  const full = items.length >= max;

  return (
    <div className="media-picker">
      {items.map((i) => (
        <figure className={`media-thumb is-${i.status}`} key={i.key}>
          {i.preview ? <img src={i.preview} alt="" /> : <span className="media-thumb-ph" />}
          {i.status !== 'done' && (
            <figcaption className="media-thumb-tag">
              {i.status === 'compressing' ? '压缩中…' : i.status === 'uploading' ? '上传中…' : '失败'}
            </figcaption>
          )}
          <button type="button" className="media-thumb-x" onClick={() => remove(i.key)} aria-label="移除这张图片">
            <IconX width={12} height={12} />
          </button>
          {i.status === 'done' && i.size > 0 && <span className="media-thumb-size">{formatBytes(i.size)}</span>}
        </figure>
      ))}

      {!full && (
        <button
          type="button"
          className="media-add"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          aria-label="添加图片"
        >
          <IconPlus width={18} height={18} />
          <span>照片</span>
        </button>
      )}

      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={pick} />
    </div>
  );
}
