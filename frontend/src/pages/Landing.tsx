import { Link, Navigate } from "react-router-dom";
import { ArrowRight, BarChart3, QrCode, ShieldCheck, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useConfig } from "@/lib/config";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Zap,
    title: "边缘加速跳转",
    body: "短链经全球边缘缓存解析，无论访客身在何处都很快。",
  },
  {
    icon: BarChart3,
    title: "真实数据统计",
    body: "点击量、独立访客、国家、来源与设备——尽在一个清爽的仪表盘中。",
  },
  {
    icon: QrCode,
    title: "二维码",
    body: "每条短链都有可定制的二维码，可下载清晰的 PNG 或矢量 SVG。",
  },
  {
    icon: ShieldCheck,
    title: "私密且安全",
    body: "账号准入、加固的会话，访客 IP 只存哈希——绝不保存原文。",
  },
];

export function Landing() {
  const { user, loading } = useAuth();
  const { config } = useConfig();
  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="space-y-16 py-6 sm:space-y-24 sm:py-12">
      <section className="mx-auto max-w-2xl text-center">
        <h1 className="display text-balance text-4xl sm:text-5xl">
          短链，配上真实数据。
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-muted-foreground sm:text-lg">
          {config.appName} 将长链接变成可追踪的短链——每条都配有二维码。创建账号即可开始使用。
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/register">
              开始使用 <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link to="/login">登录</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-4xl">
        <div className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-card p-6 sm:p-7">
              <Icon className="size-5 text-primary" strokeWidth={2} />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
