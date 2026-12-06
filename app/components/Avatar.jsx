'use client';

import { avatarColor } from '@/lib/format';

// 与设计系统一致：.avatar 是外层定位容器，.avatar-letter 是内层填充层
export default function Avatar({ name = '?', number = 0, seed = 0, size = 38, admin = false, src = null }) {
  const letter = (name || '?').trim().slice(0, 1);
  const radius = '50%';
  return (
    <span
      className={`avatar${admin ? ' avatar-admin' : ''}`}
      style={{ width: size, height: size, borderRadius: radius }}
      role="img"
      aria-label={name}
      title={name}
    >
      {src ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: radius }}
        />
      ) : (
        <span
          className="avatar-letter"
          aria-hidden="true"
          style={{
            fontSize: Math.max(11, Math.round(size * 0.42)),
            borderRadius: radius,
            background: avatarColor(seed || number, number),
          }}
        >
          {letter}
        </span>
      )}
      {admin && <span className="avatar-crown" aria-hidden="true">★</span>}
    </span>
  );
}
