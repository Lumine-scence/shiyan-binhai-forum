'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

export function useCaptcha(enabled = true) {
  const [nonce, setNonce] = useState(0);
  const refresh = useCallback(() => setNonce(Date.now()), []);
  useEffect(() => {
    if (enabled && nonce === 0) refresh();
  }, [enabled, nonce, refresh]);
  return { nonce, refresh };
}

export function CaptchaField({ code, onChange, nonce, onRefresh, inputRef, id = 'captcha' }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>验证码</label>
      <div className="captcha-row">
        <input
          id={id}
          ref={inputRef}
          className="input captcha-input"
          value={code}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder="图上 4 个字符"
          maxLength={4}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          required
        />
        <button
          type="button"
          className="captcha-img"
          onClick={onRefresh}
          title="看不清？点一下换一张"
          aria-label="换一张验证码"
        >
          {nonce > 0 && <img src={`/api/auth/captcha?t=${nonce}`} alt="验证码图片" width={132} height={44} draggable={false} />}
        </button>
      </div>
      <p className="captcha-hint">不区分大小写 · 看不清点图片换一张</p>
    </div>
  );
}
