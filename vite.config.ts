import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import path from "node:path";

/**
 * 把稳定的第三方库拆成独立 vendor chunk：业务代码更新时浏览器可继续
 * 复用缓存的 vendor；recharts 体积大且只在统计/分析页用，单独拆出后
 * 仍随懒加载页面按需下载，不进首屏。
 * 注意：@cloudflare/vite-plugin 会同时构建 client 与 worker 两个环境，
 * worker 侧不引用这些包，manualChunks 对它无影响（返回 undefined 即可）。
 */
function manualChunks(id: string): string | undefined {
  if (!id.includes("node_modules")) return undefined;
  // 只拆 recharts 本体，其 d3 等依赖交给打包器自然落入异步 chunk；
  // 若把全部 d3-* 一并强制合并，反而会把未用到的模块拖进该 chunk。
  if (/[\\/]node_modules[\\/]recharts[\\/]/.test(id)) {
    return "vendor-recharts";
  }
  // Radix 按包拆（dialog/dropdown/popover/switch/slot 各自独立）：
  // 若合并成单个 vendor-radix，首屏会被迫预加载全部原语（实测首屏
  // JS 约 461kB），按包拆后 popover/switch 等仍随懒加载页面下载
  // （首屏约 456kB，与不拆分的约 453kB 相当，收益在 vendor 缓存复用）。
  const radix = id.match(/[\\/]node_modules[\\/]@radix-ui[\\/]([^\\/]+)[\\/]/);
  if (radix) {
    return `vendor-radix-${radix[1].replace(/^react-/, "")}`;
  }
  if (
    /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(
      id,
    )
  ) {
    return "vendor-react";
  }
  return undefined;
}

export default defineConfig({
  root: "frontend",
  plugins: [react(), tailwindcss(), cloudflare({ configPath: "../wrangler.jsonc" })],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./frontend/src"),
      "@shared": path.resolve(import.meta.dirname, "./shared"),
    },
  },
  build: {
    // 保持默认的按 chunk 拆分 CSS（懒加载页面各自带样式，不进首屏 CSS）。
    cssCodeSplit: true,
    // recharts 单独拆出后约 330kB，默认 500kB 警告线下主包已远低于阈值；
    // 设 600kB 避免已知大 chunk 刷屏，同时仍能拦住真正的体积失控。
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
});
