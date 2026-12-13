'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Avatar from './Avatar';
import { useToast, useConfirm } from './Feedback';
import { relTime, formatDateTime, padNumber } from '@/lib/format';
import AdminBanners from './AdminBanners';
import AdminFeedback from './AdminFeedback';
import AdminLandmarks from './AdminLandmarks';
import { IconUsers, IconGrid, IconMegaphone, IconSpark, IconShield, IconTrash, IconEdit, IconStar, IconMap, IconChat } from './icons';

const TABS = [
  { key: 'users', label: '用户', Icon: IconUsers },
  { key: 'posts', label: '内容', Icon: IconGrid },
  { key: 'feedback', label: '反馈', Icon: IconChat },
  { key: 'announce', label: '公告', Icon: IconMegaphone },
  { key: 'activity', label: '活动', Icon: IconSpark },
  { key: 'banner', label: '轮播', Icon: IconStar },
  { key: 'map', label: '地图', Icon: IconMap },
];

const FOREVER = 4102444800000;

const MUTE_OPTIONS = [
  { label: '1 小时', minutes: 60 },
  { label: '1 天', minutes: 1440 },
  { label: '3 天', minutes: 4320 },
  { label: '7 天', minutes: 10080 },
  { label: '30 天', minutes: 43200 },
  { label: '永久', minutes: -1 },
];

const clampStyle = {
  display: '-webkit-box',
  WebkitLineClamp: '2',
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
};

function snippet(text, n = 80) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

export default function AdminPanel({ me, backupToken = '', initialUsers, initialPosts, initialAnnouncements, initialActivities }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();

  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState(initialUsers);
  const [posts, setPosts] = useState(initialPosts);
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [activities, setActivities] = useState(initialActivities);

  useEffect(() => { setUsers(initialUsers); }, [initialUsers]);
  useEffect(() => { setPosts(initialPosts); }, [initialPosts]);
  useEffect(() => { setAnnouncements(initialAnnouncements); }, [initialAnnouncements]);
  useEffect(() => { setActivities(initialActivities); }, [initialActivities]);

  async function request(url, method, payload) {
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '操作失败');
        return null;
      }
      return data;
    } catch {
      toast('网络有点问题，稍后再试');
      return null;
    }
  }

  // ---------- 用户 ----------
  const [q, setQ] = useState('');
  const [resetInfo, setResetInfo] = useState(null);
  const [bToken, setBToken] = useState(backupToken);
  const quiet = q.trim();
  const shownUsers = quiet
    ? users.filter((u) => u.nickname.includes(quiet) || String(u.number).includes(quiet))
    : users;

  async function muteUser(u, minutes) {
    const data = await request('/api/admin/users', 'PATCH', { id: u.id, action: 'mute', minutes });
    if (!data) return;
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, mutedUntil: data.mutedUntil } : x)));
    toast(`${u.nickname} 已被禁言`);
    router.refresh();
  }

  async function unmuteUser(u) {
    const data = await request('/api/admin/users', 'PATCH', { id: u.id, action: 'unmute' });
    if (!data) return;
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, mutedUntil: 0 } : x)));
    toast(`已解除 ${u.nickname} 的禁言`);
    router.refresh();
  }

  async function setBan(u, ban) {
    const ok = await confirm({
      title: ban ? `封禁 ${u.nickname}？` : `解封 ${u.nickname}？`,
      desc: ban ? '封号后 TA 会被立刻踢下线，且无法再登录，但帖子与榜单保留。' : '解封后 TA 可以重新登录。',
      confirmLabel: ban ? '封号' : '解封',
      danger: ban,
    });
    if (!ok) return;
    const data = await request('/api/admin/users', 'PATCH', { id: u.id, action: ban ? 'ban' : 'unban' });
    if (!data) return;
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, deactivated: ban } : x)));
    toast(ban ? '已封号' : '已解封');
    router.refresh();
  }

  async function setRole(u, promote) {
    const ok = await confirm({
      title: promote ? `把 ${u.nickname} 设为管理员？` : `取消 ${u.nickname} 的管理员？`,
      desc: promote
        ? '管理员可以删任意帖子、禁言封号、发公告、管理榜单，请确认对方可信。'
        : '取消后 TA 会立刻失去管理后台与所有管理权限。',
      confirmLabel: promote ? '设为管理员' : '取消管理员',
      danger: !promote,
    });
    if (!ok) return;
    const data = await request('/api/admin/users', 'PATCH', { id: u.id, action: promote ? 'promote' : 'demote' });
    if (!data) return;
    const role = promote ? 'admin' : 'member';
    setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, role } : x)));
    toast(promote ? '已设为管理员' : '已取消管理员');
    router.refresh();
  }

  async function resetPassword(u) {
    const ok = await confirm({
      title: `重置 ${u.nickname} 的密码？`,
      desc: '会生成一个 8 位小写字母的新密码并显示给你，对方的旧密码立刻失效、同时被踢下线。',
      confirmLabel: '重置密码',
      danger: true,
    });
    if (!ok) return;
    const data = await request('/api/admin/users', 'PATCH', { id: u.id, action: 'resetpwd' });
    if (!data?.password) return;
    setResetInfo({ nickname: u.nickname, number: u.number, password: data.password });
    toast('密码已重置');
    router.refresh();
  }

  async function regenBackupToken() {
    const ok = await confirm({
      title: '重新生成备份密钥？',
      desc: '旧的密钥会立即失效，已经在用的自动备份脚本需要换成新密钥。',
      confirmLabel: '重新生成',
      danger: true,
    });
    if (!ok) return;
    const data = await request('/api/admin/backup', 'POST');
    if (!data?.token) return;
    setBToken(data.token);
    toast('新密钥已生成');
  }

  async function copyBackupToken() {
    if (!bToken) return;
    try {
      await navigator.clipboard.writeText(bToken);
      toast('密钥已复制');
    } catch {
      toast('复制失败，请手动选中');
    }
  }

  // ---------- 帖子 ----------
  async function patchPost(p, patch) {
    const data = await request('/api/admin/posts', 'PATCH', { id: p.id, ...patch });
    if (!data) return;
    setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
    if (patch.pinned !== undefined) toast(patch.pinned ? '已置顶' : '已取消置顶');
    if (patch.hidden !== undefined) toast(patch.hidden ? '已隐藏，仅管理员可见' : '已恢复显示');
    router.refresh();
  }

  async function deletePost(p) {
    const ok = await confirm({ title: '删除这条帖子？', desc: '连带评论、点赞一起删除，不可恢复。', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const data = await request('/api/admin/posts', 'DELETE', { id: p.id });
    if (!data) return;
    setPosts((list) => list.filter((x) => x.id !== p.id));
    toast('已删除');
    router.refresh();
  }

  // ---------- 公告 ----------
  const [anTitle, setAnTitle] = useState('');
  const [anBody, setAnBody] = useState('');
  const [anTag, setAnTag] = useState('公告');
  const [anPinned, setAnPinned] = useState(true);
  const [anBusy, setAnBusy] = useState(false);

  async function publishAnnouncement(e) {
    e.preventDefault();
    if (anBusy) return;
    setAnBusy(true);
    try {
      const data = await request('/api/admin/announcements', 'POST', {
        title: anTitle, body: anBody, tag: anTag, pinned: anPinned,
      });
      if (!data) return;
      setAnTitle(''); setAnBody('');
      toast('公告已发布');
      router.refresh();
    } finally {
      setAnBusy(false);
    }
  }

  async function toggleAnnouncementPin(a) {
    const data = await request('/api/admin/announcements', 'PATCH', { id: a.id, pinned: !a.pinned });
    if (!data) return;
    setAnnouncements((list) => list.map((x) => (x.id === a.id ? { ...x, pinned: !a.pinned } : x)));
    router.refresh();
  }

  async function deleteAnnouncement(a) {
    const ok = await confirm({ title: '删除这条公告？', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const data = await request('/api/admin/announcements', 'DELETE', { id: a.id });
    if (!data) return;
    setAnnouncements((list) => list.filter((x) => x.id !== a.id));
    toast('已删除');
    router.refresh();
  }

  // ---------- 活动 ----------
  const [acTitle, setAcTitle] = useState('');
  const [acBody, setAcBody] = useState('');
  const [acPlace, setAcPlace] = useState('');
  const [acWhen, setAcWhen] = useState('');
  const [acBusy, setAcBusy] = useState(false);

  async function publishActivity(e) {
    e.preventDefault();
    if (acBusy) return;
    if (!acWhen) { toast('请选择开始时间'); return; }
    setAcBusy(true);
    try {
      const ts = new Date(acWhen).getTime();
      if (!Number.isFinite(ts)) { toast('开始时间格式不对'); return; }
      const data = await request('/api/admin/activities', 'POST', {
        title: acTitle, body: acBody, place: acPlace, startsAt: ts,
      });
      if (!data) return;
      setAcTitle(''); setAcBody(''); setAcPlace(''); setAcWhen('');
      toast('活动已发布');
      router.refresh();
    } finally {
      setAcBusy(false);
    }
  }

  async function deleteActivity(a) {
    const ok = await confirm({ title: '删除这项活动？', confirmLabel: '删除', danger: true });
    if (!ok) return;
    const data = await request('/api/admin/activities', 'DELETE', { id: a.id });
    if (!data) return;
    setActivities((list) => list.filter((x) => x.id !== a.id));
    toast('已删除');
    router.refresh();
  }

  return (
    <div className="admin">
      <div className="admin-stats">
        <div className="admin-stat"><span>账号</span><b>{users.length}</b></div>
        <div className="admin-stat"><span>封号</span><b>{users.filter((u) => u.deactivated).length}</b></div>
        <div className="admin-stat"><span>禁言中</span><b>{users.filter((u) => !u.deactivated && u.mutedUntil > Date.now()).length}</b></div>
        <div className="admin-stat"><span>隐藏帖</span><b>{posts.filter((p) => p.hidden).length}</b></div>
      </div>

      <div className="tabs" role="tablist" aria-label="管理分区">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon width={16} height={16} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <section>
          {resetInfo && (
            <div className="card pad admin-reset-result">
              <div className="admin-form-head">
                <IconShield width={16} height={16} />
                <span>已重置 {resetInfo.nickname}（#{String(resetInfo.number).padStart(4, '0')}）的密码</span>
              </div>
              <p className="admin-reset-pwd">{resetInfo.password}</p>
              <p className="small muted">这串只显示这一次，请复制后当面或私下告诉对方，让对方登录后立刻改掉。</p>
              <button type="button" className="btn btn-sm" onClick={() => setResetInfo(null)}>知道了</button>
            </div>
          )}

          <div className="admin-toolbar">
            <input
              className="input"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="按昵称或编号筛选"
              aria-label="筛选用户"
            />
            <span className="small muted">共 {shownUsers.length} 位</span>
          </div>

          {shownUsers.length === 0 ? (
            <div className="empty" style={{ padding: '28px 16px' }}><p className="muted">没有匹配的账号</p></div>
          ) : (
            <div className="admin-list">
              {shownUsers.map((u) => {
                const muted = !u.deactivated && u.mutedUntil > Date.now();
                const isSelf = u.id === me.id;
                return (
                  <div className={`admin-row card${u.deactivated ? ' is-off' : ''}`} key={u.id}>
                    <Avatar name={u.nickname} number={u.number} seed={u.avatarSeed} size={38} admin={u.role === 'admin'} src={u.avatarPath} />
                    <div className="admin-row-main">
                      <div className="admin-row-head">
                        <b>{u.nickname}</b>
                        <span className="author-num">{padNumber(u.number)}</span>
                        {u.role === 'admin' && <span className="tag tag-brand">管理员</span>}
                        {u.deactivated && <span className="tag tag-danger">已封号</span>}
                        {muted && <span className="tag tag-warn">{u.mutedUntil >= FOREVER ? '永久禁言' : `禁言至 ${formatDateTime(u.mutedUntil)}`}</span>}
                      </div>
                      <div className="small muted">{u.postCount} 帖 · 加入于 {relTime(u.createdAt)}</div>
                    </div>
                    <div className="admin-row-actions">
                      {isSelf ? (
                        <span className="small muted">这是你自己</span>
                      ) : u.role === 'admin' ? (
                        <button type="button" className="btn btn-sm" onClick={() => setRole(u, false)}>取消管理员</button>
                      ) : (
                        <>
                          <button type="button" className="btn btn-sm" onClick={() => setRole(u, true)}>设为管理员</button>
                          <button type="button" className="btn btn-sm" onClick={() => resetPassword(u)}>重置密码</button>
                          {u.deactivated ? (
                            <button type="button" className="btn btn-sm" onClick={() => setBan(u, false)}>解封</button>
                          ) : (
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setBan(u, true)}>封号</button>
                          )}
                          {muted ? (
                            <button type="button" className="btn btn-sm" onClick={() => unmuteUser(u)}>解除禁言</button>
                          ) : (
                            <MutePicker disabled={u.deactivated} onPick={(minutes) => muteUser(u, minutes)} />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {tab === 'posts' && (
        <section>
          {posts.length === 0 ? (
            <div className="empty" style={{ padding: '28px 16px' }}><p className="muted">还没有帖子</p></div>
          ) : (
            <div className="admin-list">
              {posts.map((p) => (
                <div className={`admin-row card${p.hidden ? ' is-off' : ''}`} key={p.id}>
                  <div className="admin-row-main">
                    <div className="admin-row-head">
                      {p.pinned && <span className="tag tag-brand">置顶</span>}
                      {p.hidden && <span className="tag tag-danger">已隐藏</span>}
                      {p.kind === 'poll' && <span className="tag">投票</span>}
                      {p.anonymous && <span className="tag tag-anon">匿名</span>}
                      <span className="small muted">
                        {p.anonymous ? `真实发布人：${p.authorNickname} #${String(p.authorNumber).padStart(4, '0')}` : `${p.authorNickname} · `}
                        {relTime(p.createdAt)}
                      </span>
                    </div>
                    <Link href={`/t?id=${p.id}`} className="admin-post-title">
                      {p.title || snippet(p.body) || '（空）'}
                    </Link>
                    {p.title && p.body && <p className="small muted" style={{ ...clampStyle, margin: '4px 0 0' }}>{snippet(p.body, 60)}</p>}
                  </div>
                  <div className="admin-row-actions">
                    <Link href={`/t?id=${p.id}&edit=1`} className="btn btn-sm">
                      <IconEdit width={14} height={14} /> 编辑
                    </Link>
                    <button type="button" className="btn btn-sm" onClick={() => patchPost(p, { pinned: !p.pinned })}>
                      {p.pinned ? '取消置顶' : '置顶'}
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => patchPost(p, { hidden: !p.hidden })}>
                      {p.hidden ? '恢复显示' : '隐藏'}
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => deletePost(p)} aria-label="删除帖子">
                      <IconTrash width={14} height={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'announce' && (
        <section>
          <form className="card pad admin-form" onSubmit={publishAnnouncement}>
            <div className="admin-form-head">
              <IconMegaphone width={16} height={16} />
              <span>发布公告</span>
            </div>
            <div className="field">
              <label className="label" htmlFor="anTitle">标题</label>
              <input id="anTitle" className="input" value={anTitle} onChange={(e) => setAnTitle(e.target.value)} maxLength={60} placeholder="例如：本周五下午全校消防演练" required />
            </div>
            <div className="field">
              <label className="label" htmlFor="anBody">正文</label>
              <textarea id="anBody" className="textarea" value={anBody} onChange={(e) => setAnBody(e.target.value)} maxLength={1000} rows={3} placeholder="说清楚时间、地点、要带什么" />
            </div>
            <div className="admin-form-grid">
              <div className="field">
                <label className="label" htmlFor="anTag">标签</label>
                <input id="anTag" className="input" value={anTag} onChange={(e) => setAnTag(e.target.value)} maxLength={6} placeholder="公告" />
              </div>
              <label className="admin-check">
                <input type="checkbox" checked={anPinned} onChange={(e) => setAnPinned(e.target.checked)} />
                <span>置顶显示</span>
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={anBusy}>
              {anBusy ? '发布中…' : '发布公告'}
            </button>
          </form>

          <div className="admin-list">
            {announcements.length === 0 ? (
              <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">还没有公告</p></div>
            ) : announcements.map((a) => (
              <div className="admin-row card" key={a.id}>
                <div className="admin-row-main">
                  <div className="admin-row-head">
                    <span className={`tag${a.pinned ? ' tag-brand' : ''}`}>{a.pinned ? '置顶' : a.tag}</span>
                    <span className="small muted">{relTime(a.createdAt)}</span>
                  </div>
                  <b className="admin-post-title">{a.title}</b>
                  {a.body && <p className="small muted" style={{ ...clampStyle, margin: '4px 0 0' }}>{snippet(a.body, 70)}</p>}
                </div>
                <div className="admin-row-actions">
                  <button type="button" className="btn btn-sm" onClick={() => toggleAnnouncementPin(a)}>
                    {a.pinned ? '取消置顶' : '置顶'}
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteAnnouncement(a)} aria-label="删除公告">
                    <IconTrash width={14} height={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'activity' && (
        <section>
          <form className="card pad admin-form" onSubmit={publishActivity}>
            <div className="admin-form-head">
              <IconSpark width={16} height={16} />
              <span>发布活动</span>
            </div>
            <div className="field">
              <label className="label" htmlFor="acTitle">活动名称</label>
              <input id="acTitle" className="input" value={acTitle} onChange={(e) => setAcTitle(e.target.value)} maxLength={60} placeholder="例如：秋季田径运动会" required />
            </div>
            <div className="field">
              <label className="label" htmlFor="acBody">说明</label>
              <textarea id="acBody" className="textarea" value={acBody} onChange={(e) => setAcBody(e.target.value)} maxLength={1000} rows={3} placeholder="项目、报名方式、注意事项" />
            </div>
            <div className="admin-form-grid">
              <div className="field">
                <label className="label" htmlFor="acPlace">地点</label>
                <input id="acPlace" className="input" value={acPlace} onChange={(e) => setAcPlace(e.target.value)} maxLength={40} placeholder="田径运动场" />
              </div>
              <div className="field">
                <label className="label" htmlFor="acWhen">开始时间</label>
                <input id="acWhen" className="input" type="datetime-local" value={acWhen} onChange={(e) => setAcWhen(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={acBusy}>
              {acBusy ? '发布中…' : '发布活动'}
            </button>
          </form>

          <div className="admin-list">
            {activities.length === 0 ? (
              <div className="empty" style={{ padding: '24px 16px' }}><p className="muted">还没有活动</p></div>
            ) : activities.map((a) => (
              <div className="admin-row card" key={a.id}>
                <div className="admin-row-main">
                  <div className="admin-row-head">
                    <span className="tag">活动</span>
                    {a.place && <span className="small muted">{a.place}</span>}
                    <span className="small muted" style={{ marginLeft: 'auto' }}>
                      {a.startsAt ? formatDateTime(a.startsAt) : '未定时间'}
                    </span>
                  </div>
                  <b className="admin-post-title">{a.title}</b>
                  {a.body && <p className="small muted" style={{ ...clampStyle, margin: '4px 0 0' }}>{snippet(a.body, 70)}</p>}
                </div>
                <div className="admin-row-actions">
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => deleteActivity(a)} aria-label="删除活动">
                    <IconTrash width={14} height={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'banner' && <AdminBanners />}

      {tab === 'map' && <AdminLandmarks />}

      {tab === 'feedback' && <AdminFeedback />}

      <div className="card pad admin-backup">
        <div className="admin-form-head">
          <IconShield width={16} height={16} />
          <span>数据备份</span>
        </div>
        <p className="small muted" style={{ margin: '0 0 8px' }}>
          整站数据（含帖子、私信、上传的图片）都存在一个 SQLite 文件里，下载这一个文件就是一整份快照。
        </p>
        <div className="admin-backup-actions">
          <a className="btn btn-sm btn-primary" href="/api/admin/backup" download>下载数据库快照</a>
          <button type="button" className="btn btn-sm" onClick={copyBackupToken} disabled={!bToken}>复制备份密钥</button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={regenBackupToken}>重新生成密钥</button>
        </div>
        <p className="admin-backup-token">{bToken || '还没有密钥，点「重新生成密钥」生成一个'}</p>
        <p className="small muted" style={{ margin: 0 }}>
          自动备份脚本用这个密钥下载，不需要在脚本里写登录密码；重新生成后旧脚本要换新密钥。
        </p>
      </div>

      <p className="small muted" style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 6 }}>
        <IconShield width={14} height={14} />
        管理操作会立即生效；被删的帖子与榜单候选无法恢复。
      </p>
    </div>
  );
}

function MutePicker({ disabled, onPick }) {
  const [minutes, setMinutes] = useState(MUTE_OPTIONS[1].minutes);
  return (
    <span className="admin-mute">
      <select
        className="input admin-select"
        value={minutes}
        onChange={(e) => setMinutes(Number(e.target.value))}
        disabled={disabled}
        aria-label="禁言时长"
      >
        {MUTE_OPTIONS.map((o) => (
          <option key={o.minutes} value={o.minutes}>{o.label}</option>
        ))}
      </select>
      <button type="button" className="btn btn-sm" disabled={disabled} onClick={() => onPick(minutes)}>
        禁言
      </button>
    </span>
  );
}
