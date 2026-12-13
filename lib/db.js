import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// 优先用 Node 内置 node:sqlite（无原生模块，托管沙箱不会出现找不到 .node 二进制的问题），
// 本地 Node 版本过低时回退到 better-sqlite3
const require = createRequire(import.meta.url);
let openDatabase;
try {
  const { DatabaseSync } = require('node:sqlite');
  openDatabase = (file) => new DatabaseSync(file);
} catch {
  const Better = require('better-sqlite3');
  openDatabase = (file) => new Better(file);
}

// 数据目录可通过环境变量覆盖（容器/托管平台挂载持久卷时用）；
// 未设置时按「家目录 → 系统临时目录」的顺序找一个可写位置，
// 尽量避开会被重新发布覆盖的应用目录
function pickDataDir() {
  const candidates = [
    process.env.FORUM_DATA_DIR,
    path.join(os.homedir(), '.sybh-forum-data'),
    path.join(process.env.TMPDIR || os.tmpdir(), 'sybh-forum-data'),
  ].filter(Boolean);
  for (const dir of candidates) {
    try {
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // 换下一个候选目录
    }
  }
  return process.env.TMPDIR || os.tmpdir();
}

const DATA_DIR = pickDataDir();

const DB_PATH = process.env.FORUM_DB_PATH || path.join(DATA_DIR, 'forum.db');

// 备份接口需要拿到实际文件位置
export function dbFilePath() {
  return DB_PATH;
}

// 首次启动时用随包分发的种子库初始化数据
const SEED_DB = path.join(process.cwd(), 'data', 'forum.db');
if (!fs.existsSync(DB_PATH) && fs.existsSync(SEED_DB)) {
  fs.copyFileSync(SEED_DB, DB_PATH);
}

let _db = null;

export function db() {
  if (_db) return _db;
  _db = openDatabase(DB_PATH);
  _db.exec('PRAGMA journal_mode = WAL;');
  _db.exec('PRAGMA foreign_keys = ON;');
  migrate(_db);
  return _db;
}

function migrate(d) {
  d.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    number INTEGER UNIQUE NOT NULL,
    nickname TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    avatar_seed INTEGER NOT NULL DEFAULT 0,
    avatar_path TEXT,
    role TEXT NOT NULL DEFAULT 'member',
    bio TEXT DEFAULT '',
    grade TEXT DEFAULT '',
    klass TEXT DEFAULT '',
    muted_until INTEGER DEFAULT 0,
    deactivated INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    ua TEXT DEFAULT '',
    ip TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS captchas (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'post',
    body TEXT NOT NULL DEFAULT '',
    title TEXT,
    images TEXT DEFAULT '[]',
    grade TEXT DEFAULT '',
    anonymous INTEGER DEFAULT 0,
    pinned INTEGER DEFAULT 0,
    hidden INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    reply_to INTEGER,
    parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    images TEXT DEFAULT '[]',
    hidden INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS likes (
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS boards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    intro TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS board_options (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    intro TEXT DEFAULT '',
    image_path TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS board_votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board_id INTEGER NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
    option_id INTEGER NOT NULL REFERENCES board_options(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    client_token TEXT,
    created_at INTEGER NOT NULL
  );
  -- 每人每个榜单最多 5 票：同一候选只能投一次，不同候选可以各投一票
  DROP INDEX IF EXISTS idx_board_vote_user;
  DROP INDEX IF EXISTS idx_board_vote_client;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_board_vote_user_opt
    ON board_votes(board_id, user_id, option_id) WHERE user_id IS NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS idx_board_vote_client_opt
    ON board_votes(board_id, client_token, option_id) WHERE user_id IS NULL;

  CREATE TABLE IF NOT EXISTS polls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'single',
    closes_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS poll_options (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    ord INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS poll_votes (
    poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id INTEGER NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (poll_id, option_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    tag TEXT DEFAULT '公告',
    pinned INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    place TEXT DEFAULT '',
    starts_at INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS landmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    intro TEXT DEFAULT '',
    icon TEXT DEFAULT 'building',
    x REAL NOT NULL,
    y REAL NOT NULL,
    ord INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    message TEXT DEFAULT '',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS friendships (
    a_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    b_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (a_id, b_id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    to_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    read_at INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    body TEXT NOT NULL,
    href TEXT DEFAULT '',
    read_at INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS images (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mime TEXT NOT NULL,
    bytes BLOB NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tag TEXT DEFAULT '',
    title TEXT NOT NULL,
    desc TEXT DEFAULT '',
    cta_label TEXT DEFAULT '',
    cta_href TEXT DEFAULT '/',
    image TEXT,
    gradient TEXT,
    ord INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS campus_photos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    image_path TEXT NOT NULL,
    caption TEXT DEFAULT '',
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    category TEXT DEFAULT '功能建议',
    body TEXT NOT NULL,
    contact TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open',
    reply TEXT DEFAULT '',
    handled_by INTEGER,
    handled_at INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_feedback_user ON feedback(user_id);
  CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  -- 榜单候选的评论（候选详情页用）
  CREATE TABLE IF NOT EXISTS board_option_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    option_id INTEGER NOT NULL REFERENCES board_options(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL DEFAULT '',
    images TEXT DEFAULT '[]',
    hidden INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_boc_option ON board_option_comments(option_id, created_at);

  CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at);
  CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(from_id, to_id, created_at);
  `);

  // 增量列：老库补字段（CREATE TABLE IF NOT EXISTS 不会改已存在的表）
  const cols = (table) => {
    try {
      return d.prepare(`PRAGMA table_info(${table})`).all().map((r) => r.name);
    } catch {
      return [];
    }
  };
  if (!cols('posts').includes('edited_at')) {
    d.exec('ALTER TABLE posts ADD COLUMN edited_at INTEGER DEFAULT 0');
  }
  if (!cols('posts').includes('grade')) {
    d.exec("ALTER TABLE posts ADD COLUMN grade TEXT DEFAULT ''");
  }
  if (!cols('comments').includes('edited_at')) {
    d.exec('ALTER TABLE comments ADD COLUMN edited_at INTEGER DEFAULT 0');
  }
  if (!cols('comments').includes('parent_id')) {
    d.exec('ALTER TABLE comments ADD COLUMN parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE');
  }
  if (!cols('comments').includes('images')) {
    d.exec("ALTER TABLE comments ADD COLUMN images TEXT DEFAULT '[]'");
  }
  // 地标：封面图、图集、创建者、最后修改时间（详情页与多人协作编辑用）
  if (!cols('landmarks').includes('image')) {
    d.exec("ALTER TABLE landmarks ADD COLUMN image TEXT DEFAULT ''");
  }
  if (!cols('landmarks').includes('images')) {
    d.exec("ALTER TABLE landmarks ADD COLUMN images TEXT DEFAULT '[]'");
  }
  if (!cols('landmarks').includes('created_by')) {
    d.exec('ALTER TABLE landmarks ADD COLUMN created_by INTEGER DEFAULT 0');
  }
  if (!cols('landmarks').includes('updated_at')) {
    d.exec('ALTER TABLE landmarks ADD COLUMN updated_at INTEGER DEFAULT 0');
  }
}
