import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Rocket } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useConfig } from "@/lib/config";
import { useAuth } from "@/lib/auth";
import type { UserDTO } from "@shared/types";
import { DEFAULT_APP_NAME, DEFAULT_BRAND_COLOR } from "@shared/defaults";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BrandMark } from "@/components/Logo";
import { ColorPicker } from "@/components/ColorPicker";

export function Setup() {
  const navigate = useNavigate();
  const { refresh: refreshConfig } = useConfig();
  const { refresh: refreshAuth } = useAuth();

  const [token, setToken] = useState("");
  const [appName, setAppName] = useState(DEFAULT_APP_NAME);
  const [brandColor, setBrandColor] = useState(DEFAULT_BRAND_COLOR);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [registrationEnabled, setRegistrationEnabled] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // Synchronous guard so a double-submit can't fire two setup POSTs (the second
  // would hit the one-shot claim and surface a misleading "already completed").
  const submittingRef = useRef(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (password !== confirm) {
      toast.error("Passwords don't match");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await api.post<{ user: UserDTO }>("/setup", {
        token,
        appName,
        brandColor,
        email,
        password,
        registrationEnabled,
      });
      await Promise.all([refreshConfig(), refreshAuth()]);
      toast.success("Setup complete — welcome!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "设置失败");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg py-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <BrandMark className="size-12 text-xl" />
        <h1 className="display mt-3 text-3xl sm:text-4xl">
          欢迎 — 开始设置
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          创建管理员账号并完成基本配置，此步骤仅运行一次。
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">首次设置</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="token">设置令牌</Label>
              <Input
                id="token"
                type="password"
                required
                autoFocus
                placeholder="你配置的 SETUP_TOKEN"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                在服务器上通过以下方式设置 <code>wrangler secret put SETUP_TOKEN</code>.
              </p>
            </div>

            <div className="space-y-4 border-t pt-4">
              <p className="text-sm font-medium">应用</p>
              <div className="space-y-2">
                <Label htmlFor="appName">应用名称</Label>
                <Input
                  id="appName"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="brandColor">品牌颜色</Label>
                <ColorPicker value={brandColor} onChange={setBrandColor} />
              </div>
            </div>

            <div className="space-y-4 border-t pt-4">
              <p className="text-sm font-medium">管理员账号</p>
              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="password">密码</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm">确认密码</Label>
                  <Input
                    id="confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-4 border-t pt-4">
              <span>
                <span className="block text-sm font-medium">
                  允许公开注册
                </span>
                <span className="block text-xs text-muted-foreground">
                  之后可在管理后台修改。
                </span>
              </span>
              <Switch
                checked={registrationEnabled}
                onCheckedChange={setRegistrationEnabled}
              />
            </label>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="animate-spin" /> : <Rocket />}
              完成设置
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
