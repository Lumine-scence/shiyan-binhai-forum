# 实验滨海论坛 —— 生产镜像
# node:sqlite 需要 Node 22.5+（推荐 22 LTS / 24 LTS）
FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- 依赖层 ----
FROM base AS deps
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && \
    (pnpm install --frozen-lockfile --prod=false || npm install) 

# ---- 构建层 ----
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
RUN corepack enable && (pnpm build || npm run build)

# ---- 运行层 ----
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3210
ENV HOSTNAME=0.0.0.0
# 数据目录：挂载持久卷到这里，否则重启数据会丢
ENV FORUM_DATA_DIR=/app/data

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/lib ./lib

RUN mkdir -p /app/data
VOLUME ["/app/data"]
EXPOSE 3210

CMD ["node", "node_modules/next/dist/bin/next", "start", "-p", "3210", "-H", "0.0.0.0"]
