// Single source of truth for the handful of values that need a default *before*
// an admin has configured anything (first-run installer + pre-setup fallbacks).
// Everything else is read from admin settings / config at runtime — nothing
// brand-specific should be hardcoded anywhere but here.

import type { BrandCopy } from "./types";

export const DEFAULT_APP_NAME = "逍遥短链";
export const DEFAULT_BRAND_COLOR = "#e5392e";
export const DEFAULT_OG_TEMPLATE = "minimal";
export const DEFAULT_OG_FONT = "ibm-plex-thai";

/** Default copy for every worker-served branded page. The renderers read from a
 *  resolved BrandCopy (admin override merged onto this) — never a literal. */
export const DEFAULT_BRAND_COPY: BrandCopy = {
  errors: {
    "not-found": {
      heading: "短链不存在",
      sub: "此地址没有对应的短链，可能输入有误或已被删除。",
    },
    expired: {
      heading: "短链已过期",
      sub: "此短链已到期，无法继续使用。",
    },
    disabled: {
      heading: "短链不可用",
      sub: "此短链已被其所有者停用。",
    },
    "rate-limited": {
      heading: "尝试次数过多",
      sub: "短时间内请求过多，请稍后再试。",
    },
    error: {
      heading: "出错了",
      sub: "发生了意外错误，请稍后再试。",
    },
  },
  password: {
    heading: "受保护的短链",
    sub: "此短链受密码保护，请输入密码后继续。",
    label: "密码",
    button: "解锁短链",
  },
  interstitial: {
    heading: "继续前请确认",
    sub: "此短链将带你前往外部网站。",
    leaving: "你即将前往",
    continue: "继续前往",
  },
  homeCta: "返回首页",
  support: { label: "", url: "" },
};
