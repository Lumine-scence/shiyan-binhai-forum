#!/usr/bin/env bash
# 实验滨海论坛 · 一键启动（Linux / macOS）
set -e

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "✗ 未找到 Node.js，请先安装 Node 22.5+：https://nodejs.org/"
  exit 1
fi

NODE_VER=$(node -p "process.versions.node")
MAJOR=$(echo "$NODE_VER" | cut -d. -f1)
MINOR=$(echo "$NODE_VER" | cut -d. -f2)
if [ "$MAJOR" -lt 22 ] || { [ "$MAJOR" -eq 22 ] && [ "$MINOR" -lt 5 ]; }; then
  echo "⚠ Node $NODE_VER 低于 22.5，node:sqlite 不可用。"
  echo "  请升级 Node，或按 README-DEPLOY.md 换成 better-sqlite3。"
fi
echo "✓ Node: $NODE_VER"

if [ ! -d node_modules/next ]; then
  echo "→ 安装依赖…"
  if command -v pnpm >/dev/null 2>&1; then
    pnpm install --ignore-scripts
  else
    npm install --ignore-scripts
  fi
fi

PORT="${PORT:-3210}"

echo ""
echo "═══════════════════════════════════════"
echo "  实验滨海论坛"
echo "  天津市实验中学滨海学校 · 校内论坛"
echo "═══════════════════════════════════════"
echo "  访问地址： http://localhost:$PORT"
echo "  管理员：   #0001（初始密码见首次启动日志，或设 FORUM_ADMIN_PASSWORD）"
echo "  按 Ctrl+C 停止"
echo ""

NODE_ENV=production exec node node_modules/next/dist/bin/next start -p "$PORT" -H 0.0.0.0
