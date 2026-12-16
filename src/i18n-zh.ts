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


  "— a fast, clean URL shortener.": "— 快速、简洁的短链工具。",
  "a fast, clean URL shortener.": "快速、简洁的短链工具。",
  "Paste a long link to shorten...": "粘贴长链接以缩短…", "Paste a long link to shorten…": "粘贴长链接以缩短…",
  "Search your links...": "搜索你的短链…", "Search your links…": "搜索你的短链…", "Search your links": "搜索你的短链",
  "Project settings": "项目设置", "New project": "新建项目", "Import links": "导入短链",
  "Paste a link to shorten": "粘贴要缩短的链接", "Edit link": "编辑短链", "Link actions": "短链操作",
  "More actions": "更多操作", "Notifications": "通知", "just now": "刚刚", "clicks": "次点击", "link": "条短链",
  "Create a short link": "创建短链", "Customise your short link, or let us generate one for you.": "自定义你的短链，或让我们为你生成。",
  "Customize your short link, or let us generate one for you.": "自定义你的短链，或让我们为你生成。",
  "Leave blank to auto-generate": "留空则自动生成", "Generate": "生成", "Random": "随机",
  "Open Graph": "社交分享预览", "Social preview": "社交分享预览", "Preview image": "预览图",
  "QR code will point to your short link.": "二维码将指向你的短链。", "Logo": "标志", "Upload logo": "上传标志",
  "Foreground": "前景色", "Background": "背景色", "Frame": "边框", "Shape": "形状", "Square": "方形",
  "Rounded": "圆角", "Dots": "圆点", "Download PNG": "下载 PNG", "Download SVG": "下载 SVG",
  "Advanced options": "高级选项", "Advanced": "高级", "Expiry": "过期", "Expires at": "过期时间",
  "Max clicks": "最大点击次数", "Click limit": "点击上限", "Unlimited": "无限制",
  "Geo targeting": "地区定向", "Device targeting": "设备定向", "Language targeting": "语言定向",
  "A/B testing": "A/B 测试", "Split": "分流", "Weight": "权重", "Add destination": "添加目标地址",
  "Fallback URL": "备用链接", "Redirect type": "跳转类型", "301 Permanent": "301 永久跳转",
  "302 Temporary": "302 临时跳转", "Interstitial": "跳转确认页", "Show interstitial": "显示跳转确认页",
  "Analytics for": "统计：", "All time": "全部时间", "Last 90 days": "最近 90 天", "Custom range": "自定义范围",
  "Unique visitors": "独立访客", "Total": "总计", "Conversion": "转化", "Conversions": "转化",
  "Top countries": "热门国家/地区", "Top referrers": "热门来源", "Top devices": "热门设备",
  "Top browsers": "热门浏览器", "Clicks over time": "点击趋势", "No clicks yet": "暂无点击",
  "No analytics data yet": "暂无统计数据", "Export CSV": "导出 CSV", "Share analytics": "分享统计",
  "Serve short links from a domain you own — like": "使用你自己的域名提供短链服务，例如",
  "— instead of the default one.": "，而不是默认域名。", "Add a custom domain": "添加自定义域名",
  "Domain name": "域名", "e.g. go.example.com": "例如 go.example.com", "DNS records": "DNS 记录",
  "Add the following DNS record": "添加以下 DNS 记录", "Type": "类型", "Host": "主机", "Value": "值",
  "Check DNS": "检查 DNS", "Verification pending": "等待验证", "Domain verified": "域名已验证",
  "Default domain": "默认域名", "Set as default": "设为默认", "Remove domain": "移除域名",
  "No custom domains yet": "暂无自定义域名", "Your domains": "你的域名",
  "Use the API to create and manage links programmatically.": "通过 API 以编程方式创建和管理短链。",
  "Create a new API key": "创建新的 API 密钥", "Key name": "密钥名称", "Last used": "上次使用",
  "Never used": "从未使用", "Revoke": "吊销", "Revoke key": "吊销密钥", "Copy key": "复制密钥",
  "This key will only be shown once.": "此密钥仅显示一次。", "No API keys yet": "暂无 API 密钥",
  "Account settings": "账号设置", "Display name": "显示名称", "Change password": "修改密码",
  "Update password": "更新密码", "Delete account": "删除账号", "Danger zone": "危险区域",
  "This will permanently delete your account and all your links.": "这将永久删除你的账号和全部短链。",
  "Email address": "邮箱地址", "Save profile": "保存资料", "Profile updated": "资料已更新",
  "Admin dashboard": "管理后台", "Site settings": "站点设置", "General settings": "通用设置",
  "Allow registration": "允许注册", "Allow public registration": "允许公开注册",
  "Registration is currently closed.": "当前已关闭注册。", "Maintenance mode": "维护模式",
  "Total users": "用户总数", "Total links created": "已创建短链总数", "Recent signups": "最近注册",
  "User management": "用户管理", "Make admin": "设为管理员", "Remove admin": "取消管理员",
  "Ban user": "封禁用户", "Unban": "解封", "Banned": "已封禁", "Suspend": "停用", "Suspended": "已停用",
  "This page doesn’t exist. Check the address, or head back home.": "此页面不存在。请检查地址，或返回首页。",
  "This page doesn't exist. Check the address, or head back home.": "此页面不存在。请检查地址，或返回首页。",
  "Back home": "返回首页", "Link not found": "短链不存在", "This link doesn’t exist or has expired.": "此短链不存在或已过期。",
  "This link doesn't exist or has expired.": "此短链不存在或已过期。",
  "Couldn't reach the server": "无法连接服务器", "Couldn’t reach the server": "无法连接服务器",
  "We couldn't load the app configuration. Check your connection and try again.": "无法加载应用配置，请检查网络后重试。",
  "We couldn’t load the app configuration. Check your connection and try again.": "无法加载应用配置，请检查网络后重试。",
  "Don't have an account?": "还没有账号？", "Don’t have an account?": "还没有账号？",
  "Already have an account?": "已有账号？", "Create one": "立即注册", "Sign in to your account": "登录你的账号",
  "Enter your email": "输入邮箱", "Enter your password": "输入密码", "Remember me": "记住我",
  "Invalid email or password": "邮箱或密码不正确", "Account created": "账号已创建",
  "Check your email": "请查收邮箱", "Verification email sent": "验证邮件已发送",
  "Shorten your links": "缩短你的链接", "Branded short links": "品牌短链", "Link management": "短链管理",
  "Track every click": "追踪每一次点击", "Custom QR codes": "自定义二维码",
  "Everything you need": "你需要的一切都在这里", "Start shortening": "开始缩短",
  "No credit card required": "无需信用卡", "Free forever": "永久免费",
  "Are you sure you want to delete this link?": "确定要删除这条短链吗？",
  "Link copied": "短链已复制", "Copied to clipboard": "已复制到剪贴板",
  "Something went wrong. Please try again.": "出错了，请重试。", "Please enter a valid URL": "请输入有效的链接",
  "That alias is already taken": "该后缀已被占用", "Alias is already taken": "该后缀已被占用",
  "Saved successfully": "保存成功", "Deleted successfully": "删除成功", "Updated successfully": "更新成功",
  "Select all": "全选", "Deselect all": "取消全选", "Bulk delete": "批量删除", "Bulk actions": "批量操作",
  "selected": "已选", "Showing": "显示", "of": "共", "per page": "每页", "Rows per page": "每页行数",
  "First": "首页", "Last": "末页", "Go to page": "跳转到页", "Sort by": "排序方式",
  "Newest first": "最新优先", "Oldest first": "最早优先", "Most clicks": "点击最多",
  "Name (A-Z)": "名称（A-Z）", "Grid view": "网格视图", "List view": "列表视图",
  "Project": "项目", "Projects": "项目", "Create project": "创建项目", "Project name": "项目名称",
  "Delete project": "删除项目", "Rename project": "重命名项目", "All projects": "全部项目",
  "Import": "导入", "Import from CSV": "从 CSV 导入", "Upload CSV": "上传 CSV",
  "Download template": "下载模板", "Rows imported": "已导入行数", "Import complete": "导入完成",
  "Password required": "需要密码", "This link is password protected": "此短链受密码保护",
  "Enter password": "输入密码", "Unlock": "解锁", "Incorrect password": "密码不正确",
  "You are being redirected": "正在为你跳转", "Continue to destination": "继续前往目标地址",
  "Report abuse": "举报滥用", "Last updated": "最后更新", "Effective date": "生效日期",
  "Toggle menu": "切换菜单", "Open menu": "打开菜单", "Close menu": "关闭菜单",
  "m": "分钟", "h": "小时", "d": "天", "ago": "前",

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

Object.assign(dict, {
  "Destination URL(s)": "目标链接", "Add another destination": "添加另一个目标地址",
  "Weighted random redirect — set relative traffic weights per destination.": "加权随机跳转 — 为每个目标地址设置相对流量权重。",
  "Custom back-half": "自定义后缀", "Domain preview:": "域名预览：", "Randomise": "随机生成", "Randomize": "随机生成",
  "AI title": "AI 标题", "Suggest a title": "建议标题", "Suggest": "建议", "Social preview (Open Graph)": "社交分享预览（Open Graph）",
  "Overrides the page's og:title.": "覆盖页面的 og:title。", "Overrides the page’s og:title.": "覆盖页面的 og:title。",
  "Social preview image": "社交分享预览图", "Upload an image (max 5 MB) or paste an image URL": "上传图片（最大 5 MB）或粘贴图片链接",
  "Upload image": "上传图片", "Choose file": "选择文件", "Remove image": "移除图片",
  "Password-protect this link": "为此短链设置密码保护", "Visitors must enter this password before redirecting.": "访客必须输入此密码才能跳转。",
  "Link password": "短链密码", "Leave blank to keep the current password": "留空则保留当前密码",
  "Expiry & limits": "过期与限制", "Expire at": "过期时间", "Max clicks (0 = unlimited)": "最大点击次数（0 = 无限制）",
  "Clicks before the link stops working.": "达到此点击次数后短链将失效。",
  "Smart routing": "智能路由", "Send visitors to different destinations based on their device or country.": "根据访客的设备或国家/地区发送到不同目标地址。",
  "Device rule": "设备规则", "Country rule": "国家/地区规则", "Add rule": "添加规则",
  "Fallback destination": "备用目标地址", "When no rule matches": "无规则匹配时",
  "UTM builder": "UTM 生成器", "UTM source": "UTM 来源", "UTM medium": "UTM 媒介", "UTM campaign": "UTM 活动",
  "UTM term": "UTM 关键词", "UTM content": "UTM 内容", "Apply UTM": "应用 UTM",
  "Create link": "创建短链", "Save link": "保存短链", "Delete link": "删除短链",
  "Link settings": "短链设置", "QR style": "二维码样式", "Customize QR": "定制二维码",
  "Foreground color": "前景色", "Background color": "背景色", "Corner style": "边角样式",
  "Logo in center": "中心标志", "Scan to open": "扫码打开", "Copy image": "复制图片",
  "Clicks (last 30 days)": "点击量（最近 30 天）", "Last click": "最近点击", "First click": "首次点击",
  "No clicks in this period": "此期间暂无点击", "By country": "按国家/地区", "By device": "按设备",
  "By browser": "按浏览器", "By referrer": "按来源", "By OS": "按操作系统",
  "Domain settings": "域名设置", "Connect a domain": "连接域名", "Point your DNS": "配置你的 DNS",
  "API documentation": "API 文档", "Base URL": "基础地址", "Authorization": "授权",
  "Bearer token": "Bearer 令牌", "Scopes": "权限范围", "Read": "只读", "Write": "读写",
  "Profile settings": "个人资料设置", "Avatar": "头像", "Change avatar": "更换头像",
  "Two-factor authentication": "双重验证", "Sessions": "登录会话", "Sign out all devices": "退出所有设备",
  "Site name": "站点名称", "Registration": "注册", "Open registration": "开放注册",
  "Closed registration": "关闭注册", "Invite only": "仅限邀请", "Default plan": "默认套餐",
  "System health": "系统健康", "Database": "数据库", "Storage": "存储", "Cache": "缓存",
  "Audit log": "审计日志", "Recent activity": "最近活动", "View all": "查看全部",
  "7m ago": "7 分钟前", "URL Shortener": "短链工具",
});
patterns.push([/^(\d+)m ago$/, "$1 分钟前"], [/^(\d+)h ago$/, "$1 小时前"], [/^(\d+)d ago$/, "$1 天前"]);

Object.assign(dict, {
  "Create a branded link & QR": "创建品牌短链与二维码",
  "One link with campaign tracking, device routing and a social card.": "一条短链，集活动追踪、设备路由与社交卡片于一体。",
  "Type or paste a link (https://…)": "输入或粘贴链接（https://…）", "Type or paste a link (https://...)": "输入或粘贴链接（https://…）",
  "Where the short link sends people by default.": "短链默认跳转到的地址。",
  "Custom back-half (optional)": "自定义后缀（可选）", "Custom back-half": "自定义后缀", "(optional)": "（可选）",
  "Suggest a slug + social card from the destination page": "根据目标页面建议后缀与社交卡片",
  "Optimize": "优化", "Saving to": "保存到", "— switch projects on the dashboard.": "— 可在仪表盘切换项目。",
  "Press Enter or comma to add. Up to 20.": "按回车或逗号添加，最多 20 个。",
  "Password protect": "密码保护", "Visitors enter a password to open the link.": "访客需输入密码才能打开短链。",
  "Campaign tracking (UTM)": "活动追踪（UTM）", "Tag traffic so your analytics tools attribute it": "为流量打标，便于统计工具归因",
  "Open apps on mobile, web on desktop": "移动端打开应用，桌面端打开网页",
  "Country routing": "国家/地区路由", "Send visitors to a different URL by country": "按国家/地区将访客发送到不同链接",
  "No card — shares as a plain link": "无卡片 — 以普通链接分享", "Your short link": "你的短链",
  "Copy short link": "复制短链", "Character count": "字符数", "Link preview": "链接预览",
  "Plain link": "普通链接", "No preview card — shares as a plain link.": "无预览卡片 — 以普通链接分享。",
  "Generated after you create the link": "创建短链后生成",
  "Total links": "短链总数", "Total clicks": "总点击量", "Clicks today": "今日点击",
  "All projects": "全部项目", "Default project": "默认项目", "Sort": "排序",
  "Newest": "最新", "Oldest": "最早", "Most clicked": "点击最多",
  "No links match your search": "没有匹配搜索的短链", "Create your first link": "创建你的第一条短链",
  "Get started by creating a short link.": "创建一条短链开始使用。",
  "Edit": "编辑", "Stats": "统计", "QR": "二维码", "Duplicate": "复制一份",
  "Archive": "归档", "Unarchive": "取消归档", "Delete": "删除",
  "Last 7 days": "最近 7 天", "Last 30 days": "最近 30 天", "All time": "全部时间",
  "Clicks by day": "每日点击", "Top referrers": "热门来源", "Top countries": "热门国家/地区",
  "Devices": "设备", "Browsers": "浏览器", "Operating systems": "操作系统",
  "No data for this period": "此期间暂无数据", "Unique": "独立访客",
  "Download QR": "下载二维码", "Copy QR": "复制二维码", "Style": "样式", "Colors": "颜色",
  "Add a domain": "添加域名", "Verify domain": "验证域名", "DNS setup": "DNS 设置",
  "Create key": "创建密钥", "Key created": "密钥已创建", "Copy now": "立即复制",
  "You won't be able to see it again.": "之后将无法再次查看。", "You won’t be able to see it again.": "之后将无法再次查看。",
  "Account": "账号", "Change email": "修改邮箱", "Email changed": "邮箱已修改",
  "Password changed": "密码已修改", "Current password is incorrect": "当前密码不正确",
  "Users": "用户", "Links": "短链", "Domains": "域名", "Settings": "设置",
  "Registration open": "开放注册", "Registration closed": "关闭注册",
  "Allow sign-ups": "允许注册", "Require email verification": "要求邮箱验证",
  "Site title": "站点标题", "Announcement": "公告", "Save settings": "保存设置",
  "Settings saved": "设置已保存", "User deleted": "用户已删除", "Role updated": "角色已更新",
  "Welcome back": "欢迎回来", "Sign in to continue": "登录后继续",
  "Create your account": "创建你的账号", "Already have an account? Sign in": "已有账号？登录",
  "Don't have an account? Sign up": "还没有账号？注册", "Don’t have an account? Sign up": "还没有账号？注册",
  "Shorten, brand and track your links": "缩短、品牌化并追踪你的链接",
  "The open-source URL shortener": "开源短链工具", "Get started free": "免费开始",
  "Link not found": "短链不存在", "This short link doesn't exist or has been removed.": "此短链不存在或已被删除。",
  "This short link doesn’t exist or has been removed.": "此短链不存在或已被删除。",
  "Go home": "返回首页", "404": "404",
});

Object.assign(dict, {
  "Add UTM tracking, device routing & social card": "添加 UTM 追踪、设备路由与社交卡片",
  "Notifications alt+T": "通知", "marketing, q1-campaign...": "营销、q1-活动…",
  "my-link": "我的短链", "your-link": "你的短链",
});

patterns.push([/URL Shortener/, "短链工具"]);
Object.assign(dict, { "marketing, q1-campaign...": "营销、q1-活动…" });
