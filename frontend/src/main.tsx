import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// 字体走 index.css 的中文黑体系统栈（PingFang/微软雅黑/Noto Sans SC），
// 不再引入泰文字体（原 IBM Plex Sans Thai 四个字重基本无用，白占体积）。
// HumanCheck 的 Press Start 2P 在其组件内单独引入，不受影响。
import "./index.css";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("未找到根元素");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
