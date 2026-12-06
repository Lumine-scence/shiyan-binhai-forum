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
