import { Link } from "react-router-dom";
import { FileText, ShieldCheck } from "lucide-react";
import { useConfig } from "@/lib/config";
import { BackLink } from "@/components/BackLink";
import type { ReactNode } from "react";

function Shell({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl py-2">
      <BackLink to="/" label="返回首页" />

      <div className="mt-6 flex items-center gap-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </span>
        <div>
          <h1 className="display text-3xl leading-none">{title}</h1>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            最后更新 · 2026 年 6 月
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-5 border-t pt-8 text-[15px] leading-7 text-muted-foreground [&_a]:font-medium [&_a]:text-primary hover:[&_a]:underline [&_h2]:mt-7 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_li]:pl-1 [&_p]:max-w-prose [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:max-w-prose [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        {children}
      </div>
    </div>
  );
}

export function Terms() {
  const { config } = useConfig();
  const app = config.appName;
  return (
    <Shell title="服务条款" icon={<FileText className="size-5" />}>
      <p>
        本条款规范你对 {app}（以下简称“本服务”）的使用，本服务由本实例的运营者运营。创建账号或使用本服务即表示你同意本条款；如不同意，请勿使用本服务。
      </p>

      <h2>你的账号</h2>
      <p>
        你须对账号下的活动负责，并妥善保管登录凭据。请提供准确的信息，如发现未经授权的访问请告知我们。我们可能会暂停或关闭违反本条款的账号。
      </p>

      <h2>可接受使用政策</h2>
      <p>
        <strong>你须对你创建的短链及其指向的目标负全部责任。</strong>不得将本服务用于任何违法活动，或链接到以下内容：
      </p>
      <ul>
        <li>恶意软件、钓鱼或欺诈性内容；</li>
        <li>垃圾信息或诈骗活动；</li>
        <li>侵犯知识产权、隐私或其他权利的内容；</li>
        <li>剥削未成年人的内容，或骚扰、威胁、仇恨言论；</li>
        <li>在你或你的受众所在地被禁止的任何内容，或为规避安全过滤而隐藏目标地址的内容。</li>
      </ul>

      <h2>你的短链</h2>
      <p>
        你保留对你的链接与元数据的所有权，并授予我们有限许可，以便为运行本服务而存储和提供这些内容。你保证每个目标均合法且你有权分享。我们不控制、不背书目标或第三方网站，也不对其负责；我们可能会停用短链、移除内容，或在适当情况下向执法机构披露信息。
      </p>

      <h2>担保与责任</h2>
      <p>
        本服务按“现状”提供，不附带任何形式的担保。在法律允许的最大范围内，我们不对间接或后果性损害承担责任，我们的总责任亦有限。<strong>你同意就因你的使用、你的短链，或你违反本条款或任何法律而产生的任何索赔对我们作出赔偿——你须对你对本服务的任何违法使用负全部责任。</strong>
      </p>

      <h2>终止与变更</h2>
      <p>
        你可随时删除账号；如有违规，我们可能会暂停你的访问。我们可能会更新本条款，继续使用即表示接受变更。本条款适用运营者所在地的法律；如任何部分不可执行，其余部分仍然有效。
      </p>

      <p>
        另请参阅我们的<Link to="/privacy">隐私政策</Link>。
      </p>
    </Shell>
  );
}

export function Privacy() {
  const { config } = useConfig();
  const app = config.appName;
  return (
    <Shell title="隐私政策" icon={<ShieldCheck className="size-5" />}>
      <p>
        本政策说明 {app}（由本实例的运营者运营）收集哪些信息及原因。我们只收集运行本服务所必需的信息。
      </p>

      <h2>我们收集什么</h2>
      <p>
        <strong>账号：</strong>你的邮箱，以及经安全哈希处理的密码。
        <br />
        <strong>短链：</strong>你创建的目标链接、别名与标题。
        <br />
        <strong>点击统计：</strong>短链被打开时，我们会记录时间、大致国家、来源网站、浏览器、操作系统、设备类型与访客的 IP 地址——用于统计访问量并向短链所有者展示数据。
      </p>

      <h2>我们如何使用</h2>
      <p>
        用于运行与保障本服务安全、向所有者展示统计数据，并防止滥用。我们不会出售你的数据，也不会将其用于广告或跨站追踪。我们仅与运行本服务所需的基础设施提供商共享数据，或在法律要求时共享。
      </p>

      <h2>Cookie</h2>
      <p>
        我们只使用一个严格必需的 Cookie 来保持你的登录状态——没有广告或追踪 Cookie。
      </p>

      <h2>保留期限与你的权利</h2>
      <p>
        数据会在你的账号与短链存续期间保留。删除短链会移除其统计数据；删除账号会移除你的数据，但备份与法律要求除外。你可随时编辑或删除你的短链与账号，也可联系本实例的运营者访问、导出或删除你的数据。
      </p>

      <h2>变更</h2>
      <p>
        我们可能会更新本政策；上方日期为最新版本的日期。如有任何隐私问题，请联系本实例的运营者。
      </p>

      <p>
        另请参阅我们的<Link to="/terms">服务条款</Link>。
      </p>
    </Shell>
  );
}
