'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CaptchaField, useCaptcha } from './Captcha';

export default function AuthClient({ next = '', changed = false }) {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [confirm, setConfirm] = useState('');
  const [captcha, setCaptcha] = useState('');
  const cap = useCaptcha(false);
  const captchaRef = useRef(null);

  const switchMode = (m) => {
    setMode(m);
    setError('');
    if (m === 'register') cap.refresh();
  };

  useEffect(() => {
    if (mode === 'register' && cap.nonce === 0) cap.refresh();
  }, [mode, cap]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && password !== confirm) {
      setError('两次输入的密码不一致');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login'
            ? { account, password }
            : { nickname, password, captcha }
        ),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || '操作失败，请重试');
        if (data?.captcha === 'refresh') {
          cap.refresh();
          captchaRef.current?.focus();
        }
        return;
      }
      router.replace(next || data?.redirect || '/');
      router.refresh();
    } catch {
      setError('网络有点问题，稍后再试一次');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      <div className="auth-card">
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab${mode === 'login' ? ' active' : ''}`}
            onClick={() => switchMode('login')}
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`tab${mode === 'register' ? ' active' : ''}`}
            onClick={() => switchMode('register')}
          >
            注册
          </button>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {changed && mode === 'login' && (
            <p className="auth-notice" role="status">
              密码已修改。请用<strong>新密码</strong>重新登录，输入框不会再自动填旧密码。
            </p>
          )}
          {mode === 'login' ? (
            <>
              <div className="field">
                <label className="label" htmlFor="account">论坛编号</label>
                <input
                  id="account"
                  className="input"
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  placeholder="#0006，或 昵称#0006"
                  autoComplete="username"
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="password">密码</label>
                <input
                  id="password"
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  autoComplete="new-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                />
              </div>
            </>
          ) : (
            <>
              <div className="field">
                <label className="label" htmlFor="nickname">
                  昵称 <span style={{ fontWeight: 400, opacity: 0.6 }}>（选填，最多 12 字）</span>
                </label>
                <input
                  id="nickname"
                  className="input"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="不填就是「未命名用户」"
                  maxLength={12}
                  autoComplete="nickname"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="newPassword">设置密码</label>
                <input
                  id="newPassword"
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少 8 位，含字母和数字"
                  autoComplete="new-password"
                  required
                  minLength={8}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="confirm">确认密码</label>
                <input
                  id="confirm"
                  className="input"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="再输入一次"
                  autoComplete="new-password"
                  required
                />
              </div>
              <CaptchaField
                code={captcha}
                onChange={setCaptcha}
                nonce={cap.nonce}
                onRefresh={cap.refresh}
                inputRef={captchaRef}
              />
            </>
          )}
          {error && <p className="error-text">{error}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? '处理中…' : mode === 'login' ? '进入论坛' : '注册并进入'}
          </button>
          {mode === 'register' && (
            <p className="small muted" style={{ margin: 0, lineHeight: 1.75 }}>
              不用学号：注册后系统按顺序发一个编号（#0001 起），它就是你的账号，昵称以后随时能改。
            </p>
          )}
        </form>
      </div>
      <p className="auth-foot">忘记编号或密码？联系论坛管理员，凭昵称帮你找回。</p>
    </div>
  );
}
