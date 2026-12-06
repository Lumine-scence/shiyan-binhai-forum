'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Avatar from './Avatar';
import { useToast } from './Feedback';
import { compressImage, uploadImage } from '@/lib/image-client';
import { IconCamera } from './icons';

/** 头像上传：点相机 → 选图 → 居中裁方 → 压到 300KB 内 → 上传并设为头像 */
export default function AvatarUploader({ user, name, seed, size = 64 }) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const { blob } = await compressImage(file, { maxDim: 360, square: true, maxBytes: 300 * 1024 });
      const local = URL.createObjectURL(blob);
      setPreview(local);
      const up = await uploadImage(blob);
      const res = await fetch('/api/me/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId: up.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || '设置头像失败');
      toast('头像已更新');
      router.refresh();
    } catch (err) {
      setPreview(null);
      toast(err.message || '上传失败，请重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="av-up">
      <Avatar
        name={name}
        number={user.number}
        seed={seed}
        size={size}
        admin={user.role === 'admin'}
        src={preview || user.avatarPath}
      />
      <button
        type="button"
        className={`av-up-btn${busy ? ' is-busy' : ''}`}
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        aria-label="更换头像"
        title="更换头像"
      >
        <IconCamera width={13} height={13} />
      </button>
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={pick} />
    </span>
  );
}
