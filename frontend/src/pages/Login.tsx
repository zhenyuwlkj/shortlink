import { lazy, Suspense, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useConfig } from "@/lib/config";
import { ApiError } from "@/lib/api";
import type { HumanPayload } from "@/components/HumanCheck";
// Lazy: keep the whole captcha (8 games + 11 themes + recorder + PoW) out of the
// login critical-path bundle; it streams in while the user reads the form.
const HumanCheck = lazy(() =>
  import("@/components/HumanCheck").then((m) => ({ default: m.HumanCheck })),
);
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Logo } from "@/components/Logo";

export function Login() {
  const { user, loading, login } = useAuth();
  const { config } = useConfig();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // 字段级中文校验提示（失焦或提交后才显示，避免一输入就报错）。
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [submitting, setSubmitting] = useState(false);
  // Honeypot — invisible to humans; bots that fill it are rejected.
  const [website, setWebsite] = useState("");
  // Human check (invisible / game, per admin setting).
  const checkOn = config.challengeMode !== "disabled";
  const [human, setHuman] = useState<HumanPayload | null>(null);
  const [hcNonce, setHcNonce] = useState(0);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const emailError = !email.trim()
    ? "请输入邮箱"
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "邮箱格式不正确，例如 name@example.com"
      : null;
  const passwordError = !password ? "请输入密码" : null;
  const showEmailError = Boolean(touched.email && emailError);
  const showPasswordError = Boolean(touched.password && passwordError);
  const canSubmit =
    !submitting && !emailError && !passwordError && (!checkOn || human !== null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await login(email, password, { ...(human ?? {}), website });
      toast.success("欢迎回来");
      navigate("/dashboard");
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        /verification/i.test(err.message)
      ) {
        // Challenge expired or was already used — mint a fresh one quietly.
        toast.error("请再试一次验证");
        setHuman(null);
        setHcNonce((n) => n + 1);
      } else {
        toast.error(err instanceof ApiError ? err.message : "登录失败");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm py-8">
      <div className="mb-6 flex justify-center">
        <Logo />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="display text-2xl">登录</CardTitle>
          <CardDescription>欢迎回来，请输入你的信息。</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {/* Honeypot: hidden from humans (and screen readers); bots fill it. */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                aria-invalid={showEmailError || undefined}
                aria-describedby={showEmailError ? "login-email-error" : undefined}
              />
              {showEmailError && (
                <p id="login-email-error" role="alert" className="text-xs text-red-600">
                  {emailError}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                aria-invalid={showPasswordError || undefined}
                aria-describedby={
                  showPasswordError ? "login-password-error" : undefined
                }
              />
              {showPasswordError && (
                <p id="login-password-error" role="alert" className="text-xs text-red-600">
                  {passwordError}
                </p>
              )}
            </div>

            {checkOn && (
              <Suspense fallback={<div className="h-24 animate-pulse rounded-xl border bg-muted/30" />}>
                <HumanCheck action="login" nonce={hcNonce} onChange={setHuman} />
              </Suspense>
            )}

            <Button type="submit" className="w-full" disabled={!canSubmit}>
              {submitting && <Loader2 className="animate-spin" />}
              登录
            </Button>
          </form>
        </CardContent>
      </Card>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        还没有账号？{" "}
        <Link to="/register" className="font-medium text-primary hover:underline">
          立即注册
        </Link>
      </p>
    </div>
  );
}
