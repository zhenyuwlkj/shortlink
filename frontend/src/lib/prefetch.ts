/**
 * 路由预取：导航链接 hover/focus 时提前下载对应懒加载 chunk，
 * 点击时即可直接渲染。与 App.tsx 中 React.lazy 的 import 指向同一模块，
 * 构建工具会去重为同一个 chunk，预取不会产生重复下载。
 */
const LOADERS: Record<string, () => Promise<unknown>> = {
  "/login": () => import("@/pages/Login"),
  "/register": () => import("@/pages/Register"),
  "/setup": () => import("@/pages/Setup"),
  "/terms": () => import("@/pages/Legal"),
  "/privacy": () => import("@/pages/Legal"),
  "/dashboard": () => import("@/pages/Dashboard"),
  "/dashboard/links/new": () => import("@/pages/LinkEditor"),
  "/domains": () => import("@/pages/Domains"),
  "/apikeys": () => import("@/pages/ApiKeys"),
  "/account": () => import("@/pages/Account"),
  "/admin": () => import("@/pages/Admin"),
};

const started = new Set<string>();

/** 预取某个路由的 chunk；同一路由只触发一次，失败静默（真正导航时会重试）。 */
export function prefetchRoute(to: string): void {
  // 编辑页 /dashboard/links/:id/edit 与新建页共用 LinkEditor chunk。
  const key = /^\/dashboard\/links\/[^/]+\/edit$/.test(to)
    ? "/dashboard/links/new"
    : to;
  const loader = LOADERS[key];
  if (!loader || started.has(key)) return;
  started.add(key);
  loader().catch(() => {
    // 预取失败不打扰用户；移出记录，允许下次 hover 或真正导航时重试。
    started.delete(key);
  });
}

/** 给导航链接用的 hover/focus 预取处理器：<Link {...prefetchProps("/login")} /> */
export function prefetchProps(to: string) {
  const run = () => prefetchRoute(to);
  return { onMouseEnter: run, onFocus: run };
}
