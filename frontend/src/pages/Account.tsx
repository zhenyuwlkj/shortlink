import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  ShieldAlert,
  Smartphone,
  Tablet,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { SessionDTO, SessionListDTO } from "@shared/types";
import { formatDate, timeAgo } from "@/lib/format";
import { Hint } from "@/components/ui/tooltip";
import { useConfirm } from "@/components/ConfirmProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AccountDTO {
  email: string;
  role: string;
  createdAt: string;
  activeSessions: number;
}

export function Account() {
  const { logout } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const [info, setInfo] = useState<AccountDTO | null>(null);
  const [sessions, setSessions] = useState<SessionDTO[] | null>(null);

  // Change password
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // Delete account
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePw, setDeletePw] = useState("");
  const [deleting, setDeleting] = useState(false);

  function load() {
    api
      .get<AccountDTO>("/account")
      .then(setInfo)
      .catch(() => toast.error("加载账号信息失败"));
    api
      .get<SessionListDTO>("/account/sessions")
      .then((r) => setSessions(r.sessions))
      .catch(() => {});
  }
  useEffect(load, []);

  async function revokeSession(s: SessionDTO) {
    const ok = await confirm({
      title: "确定退出此设备吗？",
      description: `${s.browser ?? "未知浏览器"}（${s.os ?? "未知系统"}）将需要重新登录。`,
      confirmLabel: "退出设备",
    });
    if (!ok) return;
    try {
      await api.delete(`/account/sessions/${s.id}`);
      load();
      toast.success("该设备已退出登录");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "退出该设备失败");
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    try {
      await api.patch("/account/password", {
        currentPassword: curPw,
        newPassword: newPw,
      });
      setCurPw("");
      setNewPw("");
      load();
      toast.success("密码已修改——其他设备已退出登录");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "修改密码失败");
    } finally {
      setSavingPw(false);
    }
  }

  async function signOutOthers() {
    const ok = await confirm({
      title: "确定退出其他所有设备吗？",
      description: "其他所有设备与浏览器都将需要重新登录。",
      confirmLabel: "退出其他设备",
    });
    if (!ok) return;
    try {
      const r = await api.post<{ revoked: number }>("/account/sessions/revoke-others");
      load();
      toast.success(
        r.revoked > 0
          ? `已退出其他 ${r.revoked} 个会话`
          : "没有其他活跃会话",
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "退出其他设备失败");
    }
  }

  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    setDeleting(true);
    try {
      await api.delete("/account", { currentPassword: deletePw });
      toast.success("账号已删除");
      await logout().catch(() => {});
      navigate("/");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "删除账号失败");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="display text-3xl">账号</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          你的登录信息与活跃会话。
        </p>
      </div>

      {/* Summary */}
      {info === null ? (
        <Skeleton className="h-[72px] w-full" />
      ) : (
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <User className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium">{info.email}</span>
              {info.role === "admin" && <Badge>管理后台</Badge>}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              加入于 {formatDate(info.createdAt)}
            </div>
          </div>
        </div>
      )}

      {/* Active sessions */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Monitor className="size-4 text-muted-foreground" /> 活跃会话
              </CardTitle>
              <CardDescription>
                此账号当前登录的所有位置。
              </CardDescription>
            </div>
            {sessions !== null && sessions.length > 1 && (
              <Button variant="outline" size="sm" onClick={signOutOthers}>
                <LogOut /> 退出其他设备
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {sessions === null ? (
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            <ul className="divide-y">
              {sessions.map((s) => {
                const DeviceIcon =
                  s.deviceType === "mobile"
                    ? Smartphone
                    : s.deviceType === "tablet"
                      ? Tablet
                      : Monitor;
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <DeviceIcon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span className="truncate">
                          {[s.browser, s.os].filter(Boolean).join(" · ") ||
                            "未知设备"}
                        </span>
                        {s.current && (
                          <Badge variant="success" className="shrink-0">
                            当前设备
                          </Badge>
                        )}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {s.country ? `${s.country} · ` : ""}
                        活跃于 {timeAgo(s.lastActiveAt)} · 登录于{" "}
                        {formatDate(s.createdAt)}
                      </div>
                    </div>
                    {!s.current && (
                      <Hint label="退出此设备">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="退出此设备"
                          onClick={() => revokeSession(s)}
                        >
                          <Trash2 />
                        </Button>
                      </Hint>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="size-4 text-muted-foreground" /> 修改密码
            </CardTitle>
            <CardDescription>
              修改密码后，其他所有设备都会退出登录。
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="cur-pw">当前密码</Label>
                <Input
                  id="cur-pw"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">新密码</Label>
                <Input
                  id="new-pw"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  placeholder="至少 8 个字符"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={savingPw || !curPw || newPw.length < 8}>
                {savingPw && <Loader2 className="animate-spin" />}
                修改密码
              </Button>
            </form>
          </CardContent>
        </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="size-4 text-destructive" /> 危险区域
          </CardTitle>
          <CardDescription>
            删除账号将永久移除所有短链、域名与 API 密钥。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" className="text-destructive" onClick={() => setDeleteOpen(true)}>
            删除账号…
          </Button>
        </CardContent>
      </Card>

      <Dialog open={deleteOpen} onOpenChange={(o) => { setDeleteOpen(o); if (!o) setDeletePw(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>删除你的账号？</DialogTitle>
            <DialogDescription>
              所有短链将立即失效，此操作无法撤销。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={deleteAccount} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="del-pw">用密码确认</Label>
              <Input
                id="del-pw"
                type="password"
                autoComplete="current-password"
                required
                value={deletePw}
                onChange={(e) => setDeletePw(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="destructive"
              className="w-full"
              disabled={deleting || !deletePw}
            >
              {deleting && <Loader2 className="animate-spin" />}
              删除我的账号
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
