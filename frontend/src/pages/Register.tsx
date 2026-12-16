import { lazy, Suspense, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2, LockKeyhole, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { useConfig } from "@/lib/config";
import { ApiError } from "@/lib/api";
import type { HumanPayload } from "@/components/HumanCheck";
// Lazy: keep the captcha bundle off the sign-up critical path.
const HumanCheck = lazy(() =>
  import("@/components/HumanCheck").then((m) => ({ default: m.HumanCheck })),
);
import { cn } from "@/lib/utils";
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

/** 0–4: length and character variety. Deliberately simple and predictable. */
function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^a-zA-Z0-9]/.test(pw)) s++;
  return s;
}

const STRENGTH = [
  { label: "太短了", color: "bg-muted-foreground/30", text: "text-muted-foreground" },
  { label: "弱", color: "bg-red-500", text: "text-red-600" },
  { label: "一般", color: "bg-amber-500", text: "text-amber-600" },
  { label: "良好", color: "bg-emerald-500", text: "text-emerald-600" },
  { label: "强", color: "bg-emerald-600", text: "text-emerald-600" },
];

export function Register() {
  const { user, loading, register } = useAuth();
  const { config } = useConfig();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closed, setClosed] = useState(!config.registrationEnabled);
  // Honeypot — invisible to humans; bots that fill it are rejected.
  const [website, setWebsite] = useState("");

  // Human check (invisible / game, per admin setting).
  const checkOn = config.challengeMode !== "disabled";
  const [human, setHuman] = useState<HumanPayload | null>(null);
  const [hcNonce, setHcNonce] = useState(0);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const emailError =
    email.trim().length > 0 &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "邮箱格式不正确，例如 name@example.com"
      : null;
  const score = passwordScore(password);
  const strength = STRENGTH[score];
  const longEnough = password.length >= 8;
  const matches = confirm.length > 0 && password === confirm;
  const mismatch = confirm.length > 0 && password !== confirm;
  const humanReady = !checkOn || human !== null;
  const canSubmit =
    !submitting &&
    longEnough &&
    matches &&
    email.trim().length > 0 &&
    !emailError &&
    humanReady;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await register(email, password, { ...(human ?? {}), website });
      toast.success("账号已创建");
      navigate("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        if (/verification/i.test(err.message)) {
          // Challenge expired or was already used — mint a fresh one quietly.
          toast.error("请再试一次验证");
          setHuman(null);
          setHcNonce((n) => n + 1);
        } else {
          setClosed(true);
        }
      } else {
        toast.error(err instanceof ApiError ? err.message : "注册失败");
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
          <CardTitle className="display text-2xl">创建账号</CardTitle>
          <CardDescription>几秒钟即可开始生成短链。</CardDescription>
        </CardHeader>
        <CardContent>
          {closed ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="inline-flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <LockKeyhole className="size-5" />
              </div>
              <p className="text-sm text-muted-foreground">
                注册目前已关闭，请稍后再来。
              </p>
            </div>
          ) : (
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
                  placeholder="你的邮箱"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(emailError) || undefined}
                  aria-describedby={emailError ? "register-email-error" : undefined}
                />
                {emailError && (
                  <p id="register-email-error" role="alert" className="text-xs text-red-600">
                    {emailError}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">密码</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={
                      (password.length > 0 && !longEnough) || undefined
                    }
                    aria-describedby={
                      password.length > 0 ? "register-password-hint" : undefined
                    }
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "隐藏密码" : "显示密码"}
                    title={showPw ? "隐藏密码" : "显示密码"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {password.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((i) => (
                        <span
                          key={i}
                          className={cn(
                            "h-1 flex-1 rounded-full bg-muted",
                            score >= i && strength.color,
                          )}
                        />
                      ))}
                    </div>
                    <p id="register-password-hint" className={cn("text-xs", strength.text)} aria-live="polite">
                      {strength.label}
                      {!longEnough && "——至少 8 个字符"}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm">确认密码</Label>
                <div className="relative">
                  <Input
                    id="confirm"
                    type={showPw ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    aria-invalid={mismatch || undefined}
                    aria-describedby={mismatch ? "register-confirm-error" : undefined}
                    className="pr-10"
                  />
                  {confirm.length > 0 && (
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                      {matches ? (
                        <Check className="size-4 text-emerald-600" />
                      ) : (
                        <X className="size-4 text-red-500" />
                      )}
                    </span>
                  )}
                </div>
                {mismatch && (
                  <p id="register-confirm-error" role="alert" className="text-xs text-red-600">两次输入的密码不一致。</p>
                )}
              </div>

              {checkOn && !closed && (
                <Suspense fallback={<div className="h-24 animate-pulse rounded-xl border bg-muted/30" />}>
                  <HumanCheck action="register" nonce={hcNonce} onChange={setHuman} />
                </Suspense>
              )}

              <Button type="submit" className="w-full" disabled={!canSubmit}>
                {submitting && <Loader2 className="animate-spin" />}
                创建账号
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                创建账号即表示你同意{" "}
                <Link to="/terms" className="underline hover:text-foreground">
                  服务条款
                </Link>{" "}
                与{" "}
                <Link to="/privacy" className="underline hover:text-foreground">
                  隐私政策
                </Link>
                .
              </p>
            </form>
          )}
        </CardContent>
      </Card>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        已有账号？{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          登录
        </Link>
      </p>
    </div>
  );
}
