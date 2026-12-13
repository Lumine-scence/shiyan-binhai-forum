# 实验滨海论坛

天津市实验中学滨海学校校内论坛 —— 从 `ab008e7eb7b1eea31.app.workbuddy.host/boards/12` 复刻的完整实现，品牌、配色、文案、图片全部替换为「实验滨海」。

## 功能

| 模块 | 说明 |
|---|---|
| 注册 / 登录 | 免学号注册，自动发放 #编号；SVG 图形验证码；scrypt 密码哈希；HttpOnly 会话 Cookie |
| 校园广场 | 发帖、点赞、评论、搜索、最新/最热排序 |
| 榜单 | 创建榜单、提名候选、投票/改投/撤回、前三名领奖台、候选改名与删除 |
| 投票 | 单选/多选（最多 3 项）、截止时间、实时结果与百分比条 |
| 私信 | 会话列表、对话气泡、未读标记；**仅互为好友可私信** |
| 好友 | 搜索同学、发起申请、接受/拒绝、双向建立 |
| 动态 | 公告、近期活动、我的通知 |
| 校园地图 | 14 处地标交互导览 + 校园实景图集 |
| 个人中心 | 改昵称/签名/年级班级、换头像底色、改密码、退出 |
| 深色模式 | 全站切换，含 View Transition 圆形扩散动画 |

## 技术栈

- **Next.js 15.5**（App Router，服务端组件 + 服务端 action 风格 API 路由）
- **React 19**
- **SQLite**，使用 Node 内置 `node:sqlite`（**要求 Node ≥ 22.5**，无需安装原生模块）
- 无 UI 框架，纯 CSS 设计系统（831 个类，浅色/深色双主题令牌）

## 本地运行

```bash
# 要求 Node 22.5+ / 24+
node -v

pnpm install        # 或 npm install
pnpm build
pnpm start          # http://localhost:3210
```

首次启动会自动建库并写入种子数据（6 个榜单、4 个投票、8 条帖子、14 处地标、公告与活动）。

开发模式：`pnpm dev`

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3210` | 监听端口 |
| `FORUM_DATA_DIR` | `./data` | 数据目录（**托管时必须挂持久卷**） |
| `FORUM_DB_PATH` | `$FORUM_DATA_DIR/forum.db` | 数据库文件路径 |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3210` | 站点公开地址，用于 OG 分享图绝对路径 |

## 数据与账号

- 数据库：SQLite（WAL 模式），默认落在 `FORUM_DATA_DIR` 下，**不进版本库**
- 首次启动自动建表，并创建唯一的管理员账号 `#0001`
- 初始密码：优先读环境变量 `FORUM_ADMIN_PASSWORD`；未设置则随机生成，并在首次启动日志里打印一次
- 新注册用户从 `#0002` 起顺延

## 品牌素材

- 校徽：`public/logos/emblem-*.png`（浅色）与 `emblem-dark-*.png`（深色主题），取自学校真实校徽，透明底处理
- 校园实景：`public/img/campus-*.jpg`（校门、航拍、报告厅、田径场、中庭雕塑等）
- 配色：主色 `#00843D`（实验绿，取自校徽与校服），红砖 `#A6402D` 作辅助
- 校训：实事求是；校风 忠诚·报国·勤奋·进取；教风 敬业·爱生·严谨·探求；学风 勤学·善问·博闻·务实

## 发布前必做：备份数据库（强制）

线上真实数据在托管沙箱的 `/root/.sybh-forum-data-v2/forum.db`，**既不在版本库，也不会随发布上传**。
每次改代码 / 样式 / 素材后重新发布之前，**必须先备份一份**；发布参数一旦写错（最典型的是漏掉
`FORUM_DATA_DIR`），站点会静默回退到旧目录，表现为“数据丢了”。

**方式一：日常自动备份（推荐，已在跑）**

脚本 `C:\Users\Lumine\Documents\sybh-backup\backup-sybh.ps1`，计划任务 `SYBH-Forum-Backup` 开机后自动执行，
快照落到 `%USERPROFILE%\OneDrive\sybh-backup\sybh-forum-<yyyy-MM-dd_HHmm>.db`，自动保留最近 30 份。

**方式二：改动前手动补一份**

```bash
# Git Bash / macOS
curl -s -c cj.txt "https://sybh-forum.app.workbuddy.host/?sharecode=QMOFVX7TEQ"
curl -s -b cj.txt -o "sybh-forum-$(date +%Y-%m-%d_%H%M).db" \
  "https://sybh-forum.app.workbuddy.host/api/admin/backup"
```

```powershell
# PowerShell
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-WebRequest "https://sybh-forum.app.workbuddy.host/?sharecode=QMOFVX7TEQ" -WebSession $s -UseBasicParsing | Out-Null
Invoke-WebRequest "https://sybh-forum.app.workbuddy.host/api/admin/backup" -WebSession $s -OutFile "sybh-forum-$(Get-Date -Format yyyy-MM-dd_HHmm).db" -UseBasicParsing
```

**备份后必须验一下（防止拿到错误页或旧库）**

```bash
NODE_OPTIONS=--experimental-sqlite node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('sybh-forum-xxx.db',{readOnly:true});console.log('users',d.prepare('select count(*) c from users').get().c,'posts',d.prepare('select count(*) c from posts').get().c,'comments',d.prepare('select count(*) c from comments').get().c)"
```

计数应与上一次记录持平或更大（2026-12-13 18:53 基线：511 用户 / 46 帖 / 108 评论）。明显变小就说明备份拿的是旧库，先别发布。

**发布启动命令必须带数据目录**

```
FORUM_DATA_DIR=/root/.sybh-forum-data-v2 NODE_OPTIONS=--experimental-sqlite npm run start
```

`lib/db.js` 的查找顺序是 `FORUM_DATA_DIR → ~/.sybh-forum-data → 临时目录`，漏掉环境变量会命中
12-05 遗留的旧目录，线上立刻“回到过去”。发布后顺手核一下帖子数与登录，确认还是真库。

## 部署

见 `DEPLOY.md`。

## 目录结构

```
app/
  (forum)/          登录后的论坛页面（layout 带顶栏/底栏/FAB）
    page.jsx        首页：轮播 + 搜索 + 热榜 + 发帖 + 动态流
    boards/         榜单列表与详情
    polls/          投票列表
    announcements/  公告、活动、我的消息
    campus/         校园地图
    messages/       私信与好友
    me/             个人中心
    compose/        发新帖
    t/[id]/         帖子详情 + 评论
    u/[number]/     他人主页
  login/            登录注册欢迎页
  api/              REST 接口
  components/       客户端组件
  base.css          原站设计系统（已重着色）
  extra.css         本站自定义样式
lib/
  db.js             SQLite 连接与建表
  auth.js           会话、密码、权限
  data.js           数据聚合与序列化
  seed.js           种子数据
  captcha.js        SVG 验证码生成
  site.js           站点品牌配置（校名、校训、地标）
public/
  logos/ img/       校徽与校园图
```
