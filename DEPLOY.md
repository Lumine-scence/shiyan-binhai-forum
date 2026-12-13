# 托管部署说明

## 先说结论

本地已经完整跑通：`http://127.0.0.1:3210` 返回 200，全部 20+ 接口与页面可用。

**放到 WorkBuddy 托管，需要注意三件事**，其中第 1 条是硬性约束：

| 约束 | 原因 | 处理 |
|---|---|---|
| **Node 必须 ≥ 22.5** | 数据层用 Node 内置 `node:sqlite`，22.5 才引入，20.x 直接报错 | 选 22 LTS 或 24 LTS 运行时；若平台只给 20.x，见下方「换数据库」 |
| **数据目录要挂持久卷** | SQLite 是单文件，容器重建即丢 | 设 `FORUM_DATA_DIR` 指向持久卷 |
| **只能单实例** | SQLite 不支持多副本并发写 | 副本数固定 1，不要开自动扩缩容 |

另外：托管平台给的域名要设到 `NEXT_PUBLIC_SITE_URL`，否则 OG 分享图的绝对地址会指向 localhost。

## 方案 A：Docker（推荐，最稳）

项目根目录已有 `Dockerfile`：

```bash
docker build -t shiyan-binhai-forum .
docker run -d --name sybh-forum \
  -p 3210:3210 \
  -v /srv/sybh-data:/app/data \
  -e NEXT_PUBLIC_SITE_URL=https://your-domain.example \
  shiyan-binhai-forum
```

镜像基于 `node:22-alpine`，已包含 `node:sqlite` 所需运行时。`/app/data` 是持久卷挂载点。

## 方案 B：Node 运行时直接跑

平台若支持「Node 应用」类型托管：

```bash
# 构建命令
pnpm install && pnpm build

# 启动命令（FORUM_DATA_DIR 必须显式带上，否则会落回家目录的旧库）
FORUM_DATA_DIR=/root/.sybh-forum-data-v2 \
  node node_modules/next/dist/bin/next start -p $PORT -H 0.0.0.0
```

需要确认：

1. 运行时 Node 版本 ≥ 22.5 —— `node -e "require('node:sqlite')"` 能跑通即可
2. 环境变量 `FORUM_DATA_DIR` 指向平台的持久化目录
3. 启动命令里的 `-H 0.0.0.0` 不能省，否则只监听容器内回环

## 方案 C：静态导出（不适用）

这个项目**不能** `output: 'export'` 静态导出 —— 它有服务端渲染、Cookie 会话、SQLite 读写、验证码图片生成。必须用 Node 服务运行。

## 如果平台只给 Node 20 或更低

`node:sqlite` 用不了，把数据层换成 `better-sqlite3`（原生模块，需要能编译）或 `libsql`：

```bash
pnpm add better-sqlite3
```

然后改 `lib/db.js` 顶部两行：

```js
// 原
import { DatabaseSync } from 'node:sqlite';
// 改为
import Database from 'better-sqlite3';
```

并同步改 `migrate()` 里的调用风格（`prepare().run()` 基本兼容，`.all()/.get()` 返回结构一致，`exec()` 同名）。`lib/db.js` 里只有这一个 import 需要动。

## 首次部署检查清单

- [ ] `node -e "require('node:sqlite')"` 无报错
- [ ] `FORUM_DATA_DIR` 已设为持久卷路径
- [ ] `NEXT_PUBLIC_SITE_URL` 设为真实域名
- [ ] 启动命令带 `-H 0.0.0.0`
- [ ] 副本数 = 1
- [ ] 打开 `/login` 能出验证码图片
- [ ] 注册一个号，重启容器后账号还在（验证持久卷生效）
- [ ] 管理员 `#0001` 的密码已从种子默认值改掉

## 数据库备份（每次发布前强制执行）

**规矩：改完代码准备重新发布之前，先备份，再发布。** 线上的库在沙箱 `/root/.sybh-forum-data-v2`，
不会被发布覆盖，但一旦启动命令漏了 `FORUM_DATA_DIR`，站点会静默切到旧目录，看起来就像数据全丢了
（2026-12-13 实际发生过一次）。

具体命令、校验方法和基线计数见 `README.md` 的「发布前必做：备份数据库」一节。

本地单库场景也可以直接拷文件（WAL 模式下先 checkpoint）：

```bash
node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.FORUM_DB_PATH||'./data/forum.db');d.exec('PRAGMA wal_checkpoint(TRUNCATE)');"
cp data/forum.db backup-$(date +%F).db
```

**发布后立刻复核**：帖子数、最新发帖时间、管理员能否登录。三项都正常才算发完。

## 关于公网直连（不推荐）

本机当前是 `192.168.3.98` 内网地址，公网 IPv4 `218.69.72.6`，IPv6 有全局地址 `2408:8210:...`。

直接对外需要同时满足：路由器端口映射到 3210、Windows 防火墙放行入站（当前三个配置档都是 `DefaultInboundAction: NotConfigured`，默认拦截）、且公网 IP 不是运营商 NAT 后的共享地址。实测从外部抓取服务访问 `218.69.72.6:3210` 超时，说明当前不可达。

要走这条路，比托管麻烦得多，还要处理 HTTPS 证书、域名备案、DDoS 与安全加固。**建议直接走托管。**
