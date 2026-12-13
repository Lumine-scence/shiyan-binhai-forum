'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar';
import { useToast } from './Feedback';
import { IconSend, IconPlus, IconCheck, IconX, IconChat } from './icons';
import { relTime, padNumber } from '@/lib/format';

export default function MessagesClient({ me }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const withId = Number(params.get('with') || 0);

  const [data, setData] = useState({ conversations: [], thread: [], peer: null });
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [friends, setFriends] = useState({ friends: [], incoming: [], outgoing: [] });
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const bottom = useRef(null);

  async function load() {
    const res = await fetch(`/api/messages${withId ? `?with=${withId}` : ''}`);
    if (res.ok) {
      const d = await res.json();
      setData(d);
      // 读完对话后刷新一次，让顶栏/底栏的未读角标同步
      if (withId && d.conversations?.some((c) => c.other?.id === withId && c.unread > 0)) {
        router.refresh();
      }
    }
    setLoading(false);
  }
  async function loadFriends() {
    const res = await fetch('/api/friends');
    if (res.ok) setFriends(await res.json());
  }

  useEffect(() => { load(); }, [withId]);
  useEffect(() => { loadFriends(); }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [data.thread.length]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !withId || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toId: withId, body }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) { toast(d?.error || '发送失败'); return; }
      setText('');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function searchUsers(q) {
    setSearch(q);
    if (!q.trim()) { setResults([]); return; }
    const res = await fetch(`/api/users/search?q=${encodeURIComponent(q.trim())}`);
    if (res.ok) {
      const d = await res.json();
      setResults(d.users || []);
    }
  }

  async function addFriend(userId) {
    const res = await fetch('/api/friends', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) { toast(d?.error || '操作失败'); return; }
    toast(d?.becameFriends ? '你们已成为好友' : '好友申请已发送');
    setResults([]); setSearch('');
    loadFriends(); load();
    router.refresh();
  }

  async function respond(id, accept) {
    const res = await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id, accept }),
    });
    const d = await res.json().catch(() => null);
    if (!res.ok) { toast(d?.error || '操作失败'); return; }
    toast(accept ? '已接受好友申请' : '已拒绝');
    loadFriends(); load();
    router.refresh();
  }

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">MESSAGE</span>
            <h1 className="page-title">私信</h1>
          </div>
          <div className="page-head-side">
            <button type="button" className="btn btn-sm" onClick={() => setShowAdd((v) => !v)}>
              <IconPlus width={14} height={14} /> 加好友
            </button>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          只有互为好友才能私信；管理员可以给任何人发消息，给管理员发消息也不用先加好友。
        </p>
      </div>

      {showAdd && (
        <div className="card pad" style={{ marginTop: 12 }}>
          <div className="field">
            <label className="label" htmlFor="userSearch">搜索同学（昵称或编号）</label>
            <input
              id="userSearch"
              className="input"
              value={search}
              onChange={(e) => searchUsers(e.target.value)}
              placeholder="输入昵称或 #编号"
              autoComplete="off"
            />
          </div>
          {results.length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {results.map((r) => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={r.nickname} number={r.number} seed={r.avatarSeed} size={32} admin={r.role === 'admin'} src={r.avatarPath} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b style={{ fontSize: 13.5 }}>{r.nickname}</b>
                    <span className="author-num small"> {padNumber(r.number)}</span>
                  </div>
                  {r.role === 'admin' || me?.role === 'admin' ? (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => router.push(`/messages?with=${r.id}`)}>
                      发私信
                    </button>
                  ) : (
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => addFriend(r.id)}>加好友</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {friends.incoming.length > 0 && (
        <>
          <section className="section-head">
            <h2 className="section-title">好友申请 · {friends.incoming.length}</h2>
          </section>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {friends.incoming.map((r) => (
              <div className="card pad" key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12 }}>
                <Avatar name={r.from.nickname} number={r.from.number} seed={r.from.avatarSeed} size={34} src={r.from.avatarPath} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ fontSize: 13.5 }}>{r.from.nickname}</b>
                  <span className="author-num small"> {padNumber(r.from.number)}</span>
                  <div className="small muted">{relTime(r.createdAt)}</div>
                </div>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => respond(r.id, true)}>
                  <IconCheck width={13} height={13} /> 接受
                </button>
                <button type="button" className="btn btn-sm" onClick={() => respond(r.id, false)}>
                  <IconX width={13} height={13} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {withId && data.peer ? (
        <>
          <section className="section-head">
            <h2 className="section-title">
              与 {data.peer.nickname} 的对话
              <span className="author-num small"> {padNumber(data.peer.number)}</span>
            </h2>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => router.push('/messages')}>全部会话</button>
          </section>
          <div className="comment-list" style={{ maxHeight: 460, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.thread.length === 0 && <p className="muted small" style={{ textAlign: 'center', padding: 20 }}>还没有消息，打个招呼吧</p>}
            {data.thread.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.mine ? 'flex-end' : 'flex-start',
                  maxWidth: '78%',
                  background: m.mine ? 'var(--brand-600)' : 'var(--surface-2)',
                  color: m.mine ? '#fff' : 'var(--text)',
                  padding: '9px 13px',
                  borderRadius: 14,
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  wordBreak: 'break-word',
                }}
              >
                {m.body}
                <div style={{ fontSize: 10, opacity: 0.7, marginTop: 4, textAlign: 'right' }}>{relTime(m.createdAt)}</div>
              </div>
            ))}
            <div ref={bottom} />
          </div>
          <form onSubmit={send} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="说点什么…" maxLength={1000} />
            <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()}>
              <IconSend width={15} height={15} />
            </button>
          </form>
        </>
      ) : (
        <>
          <section className="section-head">
            <h2 className="section-title">会话 · {data.conversations.length}</h2>
          </section>
          {data.conversations.length === 0 ? (
            <div className="empty" style={{ padding: '36px 16px' }}>
              <IconChat width={40} height={40} style={{ opacity: 0.2 }} />
              <p className="muted">还没有会话，先加个好友吧</p>
            </div>
          ) : (
            <div className="bd-list">
              {data.conversations.map((c) => (
                <button
                  key={c.other.id}
                  type="button"
                  className="bd-board card"
                  style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}
                  onClick={() => router.push(`/messages?with=${c.other.id}`)}
                >
                  <Avatar name={c.other.nickname} number={c.other.number} seed={c.other.avatarSeed} size={38} admin={c.other.role === 'admin'} src={c.other.avatarPath} />
                  <span className="bd-board-main" style={{ marginLeft: 10 }}>
                    <span className="bd-board-title">
                      {c.other.nickname}
                      {c.unread > 0 && <span className="m3-badge" style={{ marginLeft: 8 }}>{c.unread}</span>}
                    </span>
                    <span className="bd-board-intro">{c.lastMessage?.mine ? '我：' : ''}{c.lastMessage?.body}</span>
                    <span className="bd-board-meta">{relTime(c.lastMessage?.createdAt)}</span>
                  </span>
                  <span className="bd-board-arrow" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          )}

          {friends.friends.length > 0 && (
            <>
              <section className="section-head">
                <h2 className="section-title">好友 · {friends.friends.length}</h2>
              </section>
              <div className="gallery" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px,1fr))' }}>
                {friends.friends.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="card"
                    style={{ padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                    onClick={() => router.push(`/messages?with=${f.id}`)}
                  >
                    <Avatar name={f.nickname} number={f.number} seed={f.avatarSeed} size={40} admin={f.role === 'admin'} src={f.avatarPath} />
                    <b style={{ fontSize: 12.5 }}>{f.nickname}</b>
                    <span className="small muted">{padNumber(f.number)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      <div style={{ height: 16 }} />
    </div>
  );
}
