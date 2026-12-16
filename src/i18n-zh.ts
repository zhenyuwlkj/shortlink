// 简体中文界面翻译层：仓库暂无 i18n 框架，这里用词典 + MutationObserver
// 翻译用户可见文案（文本节点与 placeholder/title/aria-label 属性）。
const dict: Record<string, string> = {
  "Sign in": "登录", "Sign up": "注册", "Sign out": "退出登录", "Log in": "登录", "Log out": "退出登录",
  "Create account": "创建账号", "Email": "邮箱", "Password": "密码", "Confirm": "确认密码",
  "Confirm password": "确认密码", "Current password": "当前密码", "New password": "新密码",
  "Forgot password?": "忘记密码？", "Reset password": "重置密码", "Name": "名称", "Username": "用户名",
  "Welcome back": "欢迎回来", "Welcome": "欢迎", "Loading": "加载中", "Loading…": "加载中…", "Loading...": "加载中…",
  "Welcome — let’s get set up": "欢迎 — 开始设置", "Welcome — let's get set up": "欢迎 — 开始设置",
  "Create your admin account and configure the basics. This runs only once.": "创建管理员账号并完成基本配置，此步骤仅运行一次。",
  "First-run setup": "首次设置", "Setup token": "设置令牌", "The SETUP_TOKEN you configured": "你配置的 SETUP_TOKEN",
  "Application": "应用", "App name": "应用名称", "Brand color": "品牌颜色", "Admin account": "管理员账号",
  "Allow public sign-ups": "允许公开注册", "You can change this later in Admin.": "之后可在管理后台修改。",
  "Complete setup": "完成设置", "Set on the server via": "在服务器上通过以下方式设置",
  "Terms": "服务条款", "Privacy": "隐私政策", "Terms of Service": "服务条款", "Privacy Policy": "隐私政策",
  "Dashboard": "控制台", "Links": "短链", "Link": "短链", "My links": "我的短链", "All links": "全部短链",
  "Create link": "创建短链", "Create a link": "创建短链", "New link": "新建短链", "Shorten": "缩短",
  "Shorten URL": "缩短链接", "Long URL": "长链接", "Destination URL": "目标链接", "Destination": "目标地址",
  "URL": "链接", "Custom alias": "自定义后缀", "Alias": "后缀", "Back-half": "后缀", "Slug": "后缀",
  "Title": "标题", "Description": "描述", "Tags": "标签", "Tag": "标签", "Folder": "文件夹", "Folders": "文件夹",
  "Domain": "域名", "Domains": "域名", "Custom domains": "自定义域名", "Add domain": "添加域名",
  "Analytics": "数据统计", "Statistics": "统计", "Stats": "统计", "Clicks": "点击量", "Click": "点击",
  "Total clicks": "总点击量", "Unique clicks": "独立点击", "Visitors": "访客", "Referrers": "来源",
  "Referrer": "来源", "Countries": "国家/地区", "Country": "国家/地区", "Devices": "设备", "Device": "设备",
  "Browsers": "浏览器", "Browser": "浏览器", "Operating systems": "操作系统", "Last 7 days": "最近 7 天",
  "Last 30 days": "最近 30 天", "Last 24 hours": "最近 24 小时", "Today": "今天", "Yesterday": "昨天",
  "Settings": "设置", "Profile": "个人资料", "Account": "账号", "Admin": "管理后台", "Users": "用户",
  "API keys": "API 密钥", "API key": "API 密钥", "Create API key": "创建 API 密钥", "QR code": "二维码",
  "QR codes": "二维码", "Download": "下载", "Copy": "复制", "Copied": "已复制", "Copy link": "复制短链",
  "Edit": "编辑", "Delete": "删除", "Save": "保存", "Save changes": "保存更改", "Cancel": "取消",
  "Create": "创建", "Add": "添加", "Remove": "移除", "Search": "搜索", "Filter": "筛选", "Sort": "排序",
  "Export": "导出", "Import": "导入", "Archive": "归档", "Archived": "已归档", "Active": "启用中",
  "Disabled": "已停用", "Enable": "启用", "Disable": "停用", "Enabled": "已启用", "Status": "状态",
  "Created": "创建时间", "Updated": "更新时间", "Expires": "过期时间", "Expiration": "过期", "Never": "永不过期",
  "Password protection": "密码保护", "Protected": "已保护", "Public": "公开", "Private": "私有",
  "Home": "首页", "Back": "返回", "Next": "下一步", "Previous": "上一步", "Continue": "继续",
  "Get started": "开始使用", "Learn more": "了解更多", "Features": "功能", "Pricing": "价格",
  "Free": "免费", "Upgrade": "升级", "Plan": "套餐", "Billing": "账单",
  "Short URL": "短链接", "Short link": "短链", "Original URL": "原始链接", "Redirect": "跳转",
  "Redirects": "跳转", "Permanent": "永久", "Temporary": "临时", "Preview": "预览", "Open": "打开",
  "Visit": "访问", "Share": "分享", "Duplicate": "复制一份", "Rename": "重命名", "Details": "详情",
  "Overview": "概览", "General": "通用", "Security": "安全", "Notifications": "通知",
  "Appearance": "外观", "Theme": "主题", "Light": "浅色", "Dark": "深色", "System": "跟随系统",
  "Language": "语言", "Workspace": "工作区", "Team": "团队", "Members": "成员", "Invite": "邀请",
  "Role": "角色", "Owner": "所有者", "Administrator": "管理员", "Member": "成员",
  "No links yet": "暂无短链", "No results": "无结果", "No data": "暂无数据", "Something went wrong": "出错了",
  "Error": "错误", "Success": "成功", "Saved": "已保存", "Deleted": "已删除", "Created successfully": "创建成功",
  "Are you sure?": "确定吗？", "This action cannot be undone.": "此操作无法撤销。",
  "Paste a long URL": "粘贴长链接", "Enter a URL": "输入链接", "Search links": "搜索短链",
  "Search…": "搜索…", "Search...": "搜索…", "Optional": "可选", "Required": "必填",
  "Toggle theme": "切换主题", "Menu": "菜单", "Close": "关闭", "Confirm delete": "确认删除",
  "Link created": "短链已创建", "Link updated": "短链已更新", "Link deleted": "短链已删除",
  "Total links": "短链总数", "Active links": "启用中的短链", "Expired": "已过期", "Expired links": "已过期短链",
  "Click analytics": "点击统计", "Top links": "热门短链", "Recent links": "最近的短链",
  "Branded links": "品牌短链", "Custom domain": "自定义域名", "Verify": "验证", "Verified": "已验证",
  "Pending": "待处理", "Failed": "失败", "Retry": "重试", "Refresh": "刷新", "View": "查看",
  "View analytics": "查看统计", "View details": "查看详情", "More": "更多", "Actions": "操作",
  "Date": "日期", "Time": "时间", "Location": "地区", "Unknown": "未知", "Other": "其他",
  "Desktop": "桌面端", "Mobile": "移动端", "Tablet": "平板", "Direct": "直接访问",
  "UTM parameters": "UTM 参数", "Campaign": "活动", "Source": "来源", "Medium": "媒介",
  "Notes": "备注", "Note": "备注", "Comment": "评论", "Comments": "评论",
  "a fast, clean URL shortener.": "快速、简洁的短链工具。",
  "URL Shortener": "短链工具", "Shortlink — URL Shortener": "Shortlink — 短链工具",
};
const patterns: [RegExp, string][] = [
  [/^(\d[\d,]*) clicks?$/, "$1 次点击"],
  [/^(\d[\d,]*) links?$/, "$1 条短链"],
  [/^(\d[\d,]*) visitors?$/, "$1 位访客"],
  [/^(\d+) days? ago$/, "$1 天前"],
  [/^(\d+) hours? ago$/, "$1 小时前"],
  [/^(\d+) minutes? ago$/, "$1 分钟前"],
  [/^Page (\d+) of (\d+)$/, "第 $1 / $2 页"],
];
function translateText(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  const hit = dict[trimmed];
  if (hit) return raw.replace(trimmed, hit);
  for (const [re, rep] of patterns) {
    if (re.test(trimmed)) return raw.replace(trimmed, trimmed.replace(re, rep));
  }
  return raw;
}
function walk(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let n: Node | null;
  while ((n = walker.nextNode())) nodes.push(n as Text);
  for (const t of nodes) {
    const parent = t.parentElement;
    if (!parent || parent.closest("script,style,code,pre,textarea")) continue;
    const next = translateText(t.nodeValue ?? "");
    if (next !== t.nodeValue) t.nodeValue = next;
  }
  if (root instanceof Element || root instanceof Document) {
    root.querySelectorAll?.("[placeholder],[title],[aria-label]").forEach((el) => {
      for (const attr of ["placeholder", "title", "aria-label"]) {
        const v = el.getAttribute(attr);
        if (v) {
          const next = translateText(v);
          if (next !== v) el.setAttribute(attr, next);
        }
      }
    });
  }
}
export function initZhCN() {
  document.documentElement.lang = "zh-CN";
  const run = () => {
    walk(document.body);
    const t = translateText(document.title);
    if (t !== document.title) document.title = t;
  };
  run();
  const obs = new MutationObserver(() => run());
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });
}
