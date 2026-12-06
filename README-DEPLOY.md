# 实验滨海论坛 · 部署包

天津市实验中学滨海学校校内论坛，从 `ab008e7eb7b1eea31.app.workbuddy.host/boards/12` 复刻的完整实现，品牌已整体替换为「实验滨海」。

---

## 一、最快启动（Windows）

```powershell
# 在本目录执行
.\start.ps1
```

打开 http://localhost:3210 即可。

## 二、最快启动（Linux / macOS / Docker）

```bash
npm install          # 或 pnpm install
npm start            # 端口 3210
```

Docker：

```bash
docker build -t sybh-forum .
docker run -d -p 3210:3210 -v $(pwd)/data:/app/data sybh-forum
```

---

## 三、托管到 WorkBuddy / 云平台

### 硬性要求（3 条）

| 要求 | 说明 | 不满足的后果 |
|---|---|---|
| **Node ≥ 22.5** | 数据层用 Node 内置 `node:sqlite` | 启动直接报错 |
| **数据目录挂持久卷** | SQLite 单文件，容器重建即丢 | 数据全部丢失 |
| **副本数固定 1** | SQLite 不支持多副本并发写 | 数据库损坏 |

### 平台配置

```
构建命令：  npm install && npm run build
启动命令：  node node_modules/next/dist/bin/next start -p $PORT -H 0.0.0.0
环境变量：  FORUM_DATA_DIR=/app/data
           NEXT_PUBLIC_SITE_URL=https://你的域名
```

> 启动命令里的 `-H 0.0.0.0` 不能省，否则容器外访问不到。

### 如果平台只提供 Node 20 或更低

把 `lib/db.js` 顶部的 `node:sqlite` 换成 `better-sqlite3`：

```bash
npm install better-sqlite3
```

```js
// lib/db.js 第 1 行
import Database from 'better-sqlite3';   // 原来是 import { DatabaseSync } from 'node:sqlite';

// 第 18 行附近
_db = new Database(DB_PATH);             // 原来是 new DatabaseSync(DB_PATH);
```

其余 `prepare().run()/.get()/.all()/exec()` 调用写法兼容，无需改动。

---

## 四、账号与数据

- 数据库文件：`FORUM_DATA_DIR/forum.db`（首次启动自动创建，不进版本库）
- 管理员：编号 **#0001**，昵称「管理员」
- 初始密码：环境变量 `FORUM_ADMIN_PASSWORD`；未配置时随机生成，见首次启动日志
- 新注册用户从 **#0002** 起顺延
- **上线前请立即修改管理员密码**（个人中心 → 改密码）

### 备份

```bash
node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('./data/forum.db');d.exec('PRAGMA wal_checkpoint(TRUNCATE)');"
cp data/forum.db backup-$(date +%F).db
```

---

## 五、预置内容

| 内容 | 数量 |
|---|---|
| 榜单 | 6 个（年度最佳教师、最受欢迎社团、食堂人气菜品、最美校园角落、校队战力榜、学霸笔记榜），37 个候选，1368 票 |
| 投票 | 5 个（4 个进行中 + 1 个已截止），含单选与多选 |
| 帖子 | 13 条，含配图、点赞、评论 |
| 校园地标 | 14 处（校门、主教学楼、实验楼、图书馆、体育馆、田径场、球类场地、食堂、宿舍、报告厅、AI 实验室、心理中心、校史馆、求是校区） |
| 公告 / 活动 | 4 条公告 + 3 项活动 |

---

## 六、品牌信息（已核对）

| 项目 | 内容 |
|---|---|
| 全称 | 天津市实验中学滨海学校 |
| 英文名 | TIANJIN EXPERIMENTAL BINHAI HIGH SCHOOL（取自校徽外环） |
| 校训 | 实事求是 |
| 校风 | 忠诚 · 报国 · 勤奋 · 进取 |
| 教风 | 敬业 · 爱生 · 严谨 · 探求 |
| 学风 | 勤学 · 善问 · 博闻 · 务实 |
| 建校 | 2015 年 9 月 |
| 性质 | 国有公办全日制完全中学 |
| 举办方 | 天津市教育委员会 · 滨海新区教育体育局 |
| 地址 | 天津市滨海新区北塘街道欣嘉园欣荣道 80 号 |
| 新校区 | 求是校区（2025 年秋季启用） |
| 主色 | `#00843D` 实验绿（取自校徽与校服） |

素材位置：
- 校徽 `public/logos/emblem-*.png`（浅色）+ `emblem-dark-*.png`（深色主题）
- 校园实景 `public/img/campus-*.jpg`

---

## 七、功能清单

**已实现并测试通过**

- 注册（免学号、自动发编号、SVG 图形验证码）、登录、退出、改密码
- 发帖、点赞、评论、搜索、最新/最热排序
- 榜单：创建、提名候选、投票/改投/撤回、前三名领奖台、候选改名与删除
- 投票：单选/多选（最多 3 项）、截止时间、实时结果百分比
- 私信：会话列表、对话气泡、未读标记（仅互为好友可私信）
- 好友：搜索、申请、接受/拒绝
- 动态：公告、活动、我的通知
- 校园地图：14 处地标交互导览 + 实景图集
- 个人中心：改昵称/签名/年级班级、换头像底色、改密码
- 深色模式：全站切换，圆形扩散动画

**已知待优化**（不影响使用）

- 校园地图底图上的地标点位是示意布局，非精确测绘坐标
- 头像为字母+渐变底色方案，未接入真实头像上传

---

## 八、技术栈

Next.js 15.5（App Router）· React 19 · SQLite（`node:sqlite`）· 纯 CSS 设计系统（831 个类，浅色/深色双主题）

无 UI 框架依赖，无原生编译模块，`npm install` 即可跑。

---

## 九、目录结构

```
app/
  (forum)/            登录后的页面（顶栏 / 底栏 / 发帖悬浮按钮）
    page.jsx          首页：轮播 + 搜索 + 热榜 + 发帖 + 动态流
    boards/           榜单列表与详情
    polls/            投票
    announcements/    动态
    campus/           校园地图
    messages/         私信与好友
    me/               个人中心
    compose/          发新帖
    t/[id]/           帖子详情
    u/[number]/       他人主页
  login/              登录注册欢迎页
  api/                REST 接口（20 个路由）
  components/         客户端组件
  base.css            原站设计系统（已重着色为实验绿）
  extra.css           本站自定义样式
lib/
  db.js               SQLite 连接与建表
  auth.js             会话、密码、权限
  data.js             数据聚合
  seed.js             种子数据
  captcha.js          SVG 验证码
  site.js             品牌配置（校名、校训、地标）
  format.js           客户端格式化工具
public/
  logos/              校徽（浅色/深色）
  img/                校园实景
data/
  forum.db            数据库（含种子数据）
```

---

## 十、排障

| 现象 | 原因 | 处理 |
|---|---|---|
| `Cannot find module 'node:sqlite'` | Node < 22.5 | 升级 Node，或换 better-sqlite3 |
| 容器外访问不到 | 未绑 `0.0.0.0` | 启动加 `-H 0.0.0.0` |
| 重启后数据没了 | 没挂持久卷 | 设 `FORUM_DATA_DIR` 到持久卷 |
| 验证码不显示 | 未带 Cookie | 确认反向代理透传 `Set-Cookie` |
| 分享图指向 localhost | 未设公开地址 | 设 `NEXT_PUBLIC_SITE_URL` |
