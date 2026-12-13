'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Avatar from './Avatar';
import AvatarUploader from './AvatarUploader';
import { useToast, useConfirm } from './Feedback';
import { GRADES, CLASSES, normalizeKlass } from '@/lib/grades';
import { IconCheck, IconX, IconEdit, IconLogout, IconLock, IconShield } from './icons';

const AVATAR_SEEDS = [0, 1, 2, 3, 4, 5, 6, 7];

export default function MePanel({ user, stats }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [nickname, setNickname] = useState(user.nickname);
  const [bio, setBio] = useState(user.bio || '');
  const [grade, setGrade] = useState(GRADES.includes(user.grade) ? user.grade : '');
  const [klass, setKlass] = useState(normalizeKlass(user.klass));
  const [seed, setSeed] = useState(user.avatarSeed);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdError, setPwdError] = useState('');

  async function save() {
    setBusy(true);
    try {
      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname, bio, grade, klass, avatarSeed: seed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { toast(data?.error || '保存失败'); return; }
      toast('已保存');
      setEditing(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwdError('');
    setBusy(true);
    try {
      const res = await fetch('/api/me/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldPassword: oldPwd, newPassword: newPwd }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setPwdError(data?.error || '修改失败'); return; }
      setOldPwd(''); setNewPwd(''); setPwdOpen(false);
      toast('密码已修改');
    } finally {
      setBusy(false);
    }
  }

  async function resetAvatar() {
    const res = await fetch('/api/me/avatar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageId: null }),
    });
    if (!res.ok) { toast('操作失败，请重试'); return; }
    toast('已恢复默认头像');
    router.refresh();
  }

  async function logout() {
    const ok = await confirm({ title: '退出登录？', confirmLabel: '退出', danger: true });
    if (!ok) return;
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return (
    <>
      <div className="school-card" style={{ marginBottom: 14 }}>
        <div className="school-card-body" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <AvatarUploader user={user} name={nickname} seed={seed} size={64} />
          <div style={{ flex: 1, minWidth: 0 }}>
            {editing ? (
              <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={12} style={{ marginBottom: 6 }} />
            ) : (
              <h2 className="school-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {user.nickname}
                {user.role === 'admin' && <span className="tag tag-brand">管理员</span>}
              </h2>
            )}
            <p className="school-card-en">#{String(user.number).padStart(4, '0')}</p>
            {editing ? (
              <input className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={80} placeholder="一句话签名" style={{ marginTop: 6 }} />
            ) : (
              user.bio && <p className="small muted" style={{ margin: '6px 0 0' }}>{user.bio}</p>
            )}
          </div>
        </div>
        {editing && (
          <div className="school-card-body" style={{ paddingTop: 0 }}>
            <div className="me-school-row">
              <label className="me-school-cell">
                <span>年级</span>
                <select className="input me-select" value={grade} onChange={(e) => setGrade(e.target.value)}>
                  <option value="">未设置</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                  {grade && !GRADES.includes(grade) && (
                    <option value={grade}>{grade}（旧值，保存会清空）</option>
                  )}
                </select>
              </label>
              <label className="me-school-cell">
                <span>班级</span>
                <select className="input me-select" value={klass} onChange={(e) => setKlass(e.target.value)}>
                  <option value="">未设置</option>
                  {CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                  {klass && !CLASSES.includes(klass) && (
                    <option value={klass}>{klass}（旧值）</option>
                  )}
                </select>
              </label>
            </div>
            <p className="small muted" style={{ margin: '0 0 10px' }}>
              年级只能选初一到高三；填了年级后，广场的「同级」才能用。
            </p>
            <div className="small muted" style={{ marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>选一个头像底色，或点左上角相机上传照片</span>
              {user.avatarPath && (
                <button type="button" className="link-btn" onClick={resetAvatar}>用底色头像</button>
              )}
            </div>
            <div className="avatar-grid" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {AVATAR_SEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeed(s)}
                  className={`avatar-opt${seed === s ? ' active' : ''}`}
                  aria-label={`头像底色 ${s + 1}`}
                  style={{ border: seed === s ? '2px solid var(--brand-500)' : '1px solid var(--line)', borderRadius: '50%', padding: 0, background: 'none' }}
                >
                  <Avatar name={nickname} number={user.number} seed={s} size={38} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="school-card-body" style={{ paddingTop: 0, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {editing ? (
            <>
              <button type="button" className="btn btn-sm btn-primary" onClick={save} disabled={busy}>
                <IconCheck width={14} height={14} /> 保存
              </button>
              <button type="button" className="btn btn-sm" onClick={() => { setEditing(false); setNickname(user.nickname); setBio(user.bio || ''); setSeed(user.avatarSeed); setGrade(GRADES.includes(user.grade) ? user.grade : ''); setKlass(normalizeKlass(user.klass)); }}>
                <IconX width={14} height={14} /> 取消
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
                <IconEdit width={14} height={14} /> 编辑资料
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setPwdOpen((v) => !v)}>
                <IconLock width={14} height={14} /> 改密码
              </button>
              {user.role === 'admin' && (
                <Link href="/admin" className="btn btn-sm btn-primary">
                  <IconShield width={14} height={14} /> 管理后台
                </Link>
              )}
              <button type="button" className="btn btn-sm" onClick={logout} style={{ marginLeft: 'auto' }}>
                <IconLogout width={14} height={14} /> 退出
              </button>
            </>
          )}
        </div>
      </div>

      {pwdOpen && (
        <form className="card pad" onSubmit={changePassword} style={{ marginBottom: 14 }}>
          <div className="field" style={{ marginBottom: 10 }}>
            <label className="label" htmlFor="oldPwd">原密码</label>
            <input id="oldPwd" className="input" type="password" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)} required autoComplete="current-password" />
          </div>
          <div className="field" style={{ marginBottom: 10 }}>
            <label className="label" htmlFor="newPwd">新密码（至少 8 位，含字母和数字）</label>
            <input id="newPwd" className="input" type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required minLength={8} autoComplete="new-password" />
          </div>
          {pwdError && <p className="error-text">{pwdError}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>确认修改</button>
        </form>
      )}

      <div className="culture-grid">
        <dl className="culture-card"><dt>发帖</dt><dd>{stats.posts}</dd></dl>
        <dl className="culture-card"><dt>评论</dt><dd>{stats.comments}</dd></dl>
        <dl className="culture-card"><dt>榜单</dt><dd>{stats.boards}</dd></dl>
        <dl className="culture-card"><dt>好友</dt><dd>{stats.friends}</dd></dl>
      </div>
    </>
  );
}
