# 逍遥短链 — 前后端分离架构

```
frontend/          React + Vite 前端（中文界面）
  index.html       入口（lang=zh-CN，标题「逍遥短链」）
  public/          静态资源
  src/             组件、页面、lib（文案为原生简体中文，无运行时翻译层）
backend/
  src/             Cloudflare Worker + Hono API（路由、DB、Durable Objects）
shared/            前后端共享类型与常量（types.ts / defaults.ts / captcha.ts / brandPages.ts）
drizzle/           D1/Postgres 迁移（schema 未改动）
wrangler.jsonc     Worker 配置，main=backend/src/index.ts，assets=frontend/dist/client
vite.config.ts     root=frontend，@ 别名指向 frontend/src，@shared 指向 shared
```

- 构建：`npm run build` → `frontend/dist/client`（静态资源）+ `frontend/dist/shortlink`（Worker）
- 类型检查：`npm run typecheck`（前端 / 后端 / Node 脚本三套 tsconfig）
- 后端 API 契约与数据库 schema 与重构前一致，D1 已有数据可直接沿用。
