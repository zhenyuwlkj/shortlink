import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Globe,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Plus,
  QrCode,
  Shield,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { prefetchProps } from "@/lib/prefetch";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

/** 中文后台布局：登录后左侧导航 + 顶部栏；未登录为简洁顶栏。 */
export function Layout() {
  const { user, logout } = useAuth();
  const { config } = useConfig();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await logout();
      toast.success("已退出登录");
      navigate("/login");
    } catch {
      toast.error("退出登录失败，请重试");
    }
  }

  const nav = user
    ? [
        { to: "/dashboard", label: "控制台", icon: LayoutDashboard },
        { to: "/dashboard/links/new", label: "新建短链", icon: Plus },
        { to: "/domains", label: "自定义域名", icon: Globe },
        { to: "/apikeys", label: "API 密钥", icon: KeyRound },
        { to: "/account", label: "账号设置", icon: User },
        ...(user.role === "admin"
          ? [{ to: "/admin", label: "管理后台", icon: Shield }]
          : []),
      ]
    : [];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
      isActive
        ? "bg-primary/10 font-medium text-primary"
        : "text-muted-foreground hover:bg-accent hover:text-foreground",
    );

  return (
    <div className="flex min-h-dvh bg-background">
      {user && (
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r bg-card md:flex">
          <div className="flex h-16 items-center border-b px-5">
            <Link to="/dashboard" className="min-w-0 rounded-md" {...prefetchProps("/dashboard")}>
              <Logo />
            </Link>
          </div>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
            <p className="px-3 pb-1 pt-2 text-xs font-medium text-muted-foreground">
              功能菜单
            </p>
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass} end={item.to === "/dashboard"} {...prefetchProps(item.to)}>
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
            <p className="px-3 pb-1 pt-5 text-xs font-medium text-muted-foreground">
              快捷入口
            </p>
            <NavLink to="/dashboard" className={navLinkClass} end {...prefetchProps("/dashboard")}>
              <Link2 className="size-4 shrink-0" />
              我的短链
            </NavLink>
            <NavLink to="/dashboard/links/new" className={navLinkClass} {...prefetchProps("/dashboard/links/new")}>
              <QrCode className="size-4 shrink-0" />
              短链与二维码
            </NavLink>
          </nav>
          <div className="border-t p-4">
            <div className="flex items-center gap-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{user.email}</p>
                {user.role === "admin" ? (
                  <Badge variant="default" className="mt-0.5 w-fit">
                    管理员
                  </Badge>
                ) : (
                  <p className="text-xs text-muted-foreground">普通用户</p>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 w-full justify-start gap-2 text-muted-foreground"
              onClick={handleLogout}
            >
              <LogOut className="size-4" />
              退出登录
            </Button>
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4">
            <Link
              to={user ? "/dashboard" : "/"}
              className={cn("min-w-0 shrink overflow-hidden rounded-md", user && "md:invisible")}
              {...(user ? prefetchProps("/dashboard") : {})}
            >
              <Logo />
            </Link>
            <div className="flex min-w-0 items-center gap-1">
              {user && (
                <nav
                  aria-label="功能菜单"
                  className="flex min-w-0 items-center gap-1 overflow-x-auto md:hidden"
                >
                  {nav.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      aria-label={item.label}
                      title={item.label}
                      {...prefetchProps(item.to)}
                      className={({ isActive }) =>
                        cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-lg",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:bg-accent",
                        )
                      }
                    >
                      <item.icon className="size-4" />
                    </NavLink>
                  ))}
                </nav>
              )}
              <ThemeToggle />
              {user ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="shrink-0 gap-2 md:hidden"
                  onClick={handleLogout}
                >
                  <LogOut className="size-4" />
                  退出
                </Button>
              ) : (
                <Button asChild size="sm">
                  <Link to="/login" {...prefetchProps("/login")}>登录</Link>
                </Button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-8">
          <Outlet />
        </main>

        <footer className="border-t py-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-4 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between">
            <span className="min-w-0 break-words">{config.appName} — 快速、简洁的短链工具。</span>
            <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <Link to="/terms" className="hover:text-foreground" {...prefetchProps("/terms")}>
                服务条款
              </Link>
              <Link to="/privacy" className="hover:text-foreground" {...prefetchProps("/privacy")}>
                隐私政策
              </Link>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
