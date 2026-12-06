'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const Ctx = createContext(null);

export function FeedbackProvider({ children }) {
  const [snack, setSnack] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const timer = useRef(null);
  const seq = useRef(0);

  const close = useCallback(() => {
    if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; }
    setSnack(null);
  }, []);

  const toast = useCallback((message, opts) => {
    if (timer.current !== null) clearTimeout(timer.current);
    const id = ++seq.current;
    setSnack({ id, message, actionLabel: opts?.actionLabel, onAction: opts?.onAction });
    timer.current = window.setTimeout(() => {
      setSnack((s) => (s?.id === id ? null : s));
    }, opts?.duration ?? 3200);
  }, []);

  const confirm = useCallback((opts) => new Promise((resolve) => {
    setConfirmState({ ...opts, resolve });
  }), []);

  const settle = useCallback((value) => {
    setConfirmState((s) => { s?.resolve(value); return null; });
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKey = (e) => { if (e.key === 'Escape') settle(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmState, settle]);

  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      {snack && (
        <div className="m3-snackbar-wrap" role="status" aria-live="polite">
          <div className="m3-snackbar" key={snack.id}>
            <span className="m3-snackbar-text">{snack.message}</span>
            {snack.actionLabel && (
              <button type="button" className="m3-snackbar-act" onClick={() => { snack.onAction?.(); close(); }}>
                {snack.actionLabel}
              </button>
            )}
          </div>
        </div>
      )}
      {confirmState && (
        <div
          className="m3-sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="m3-confirm-title"
          onClick={() => settle(false)}
        >
          <div className="m3-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="m3-sheet-handle" aria-hidden="true" />
            <h3 id="m3-confirm-title" className="m3-sheet-title">{confirmState.title}</h3>
            {confirmState.desc && <p className="m3-sheet-desc">{confirmState.desc}</p>}
            <div className="m3-sheet-actions">
              <button type="button" className="btn btn-ghost m3-sheet-btn" onClick={() => settle(false)}>
                {confirmState.cancelLabel ?? '取消'}
              </button>
              <button
                type="button"
                className={`btn m3-sheet-btn ${confirmState.danger ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => settle(true)}
              >
                {confirmState.confirmLabel ?? '确定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  return useCallback((msg, opts) => ctx?.toast(msg, opts), [ctx]);
}

export function useConfirm() {
  const ctx = useContext(Ctx);
  return useCallback(async (opts) => {
    if (!ctx) return window.confirm(opts.desc ? `${opts.title}\n${opts.desc}` : opts.title);
    return ctx.confirm(opts);
  }, [ctx]);
}
