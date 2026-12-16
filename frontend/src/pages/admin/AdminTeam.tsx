import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Link2, MoreHorizontal, Plus, Search, ShieldCheck, ShieldOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { useSearchList } from "@/lib/useSearchList";
import { useConfirm } from "@/components/ConfirmProvider";
import type { AdminUserDTO, AdminUserListDTO, Role } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AdminTeam() {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const list = useSearchList<AdminUserDTO>(async ({ q, cursor }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cursor) params.set("cursor", cursor);
    const r = await api.get<AdminUserListDTO>(`/admin/users?${params}`);
    return { items: r.users, nextCursor: r.nextCursor, total: r.total };
  });

  const [addOpen, setAddOpen] = useState(false);
  const [resetUser, setResetUser] = useState<AdminUserDTO | null>(null);

  async function setRole(u: AdminUserDTO, role: Role) {
    try {
      await api.patch(`/admin/users/${u.id}`, { role });
      list.patchItem((x) => x.id === u.id, (x) => ({ ...x, role }));
      toast.success(role === "admin" ? `${u.email} 已成为管理员` : `${u.email} 已不再是管理员`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    }
  }

  async function removeUser(u: AdminUserDTO) {
    if (
      !(await confirm({
        title: `删除 ${u.email}？`,
        description: "这将删除该用户的账号和短链。",
        confirmLabel: "删除",
        destructive: true,
      }))
    )
      return;
    try {
      await api.delete(`/admin/users/${u.id}`);
      list.removeItem((x) => x.id === u.id);
      toast.success("用户已删除");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "删除失败");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={list.query}
            onChange={(e) => list.setQuery(e.target.value)}
            placeholder="按邮箱搜索…"
            className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <Button className="shrink-0" onClick={() => setAddOpen(true)}><Plus /> 添加成员</Button>
      </div>

      {list.loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : list.items.length === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
          未找到成员。
        </p>
      ) : (
        <ul className="space-y-2">
          {list.items.map((u) => {
            const isSelf = u.id === me?.id;
            return (
              <li key={u.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{u.email}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <Badge variant={u.role === "admin" ? "default" : "muted"}>{u.role === "admin" ? "管理员" : "普通用户"}</Badge>
                    {u.isPrimary && <Badge variant="secondary">主管理员</Badge>}
                    {isSelf && <span>你</span>}
                    <span>{u.linkCount} 条短链</span>
                    <span>· 加入于 {formatDate(u.createdAt)}</span>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="用户操作" title="更多操作"><MoreHorizontal /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {u.linkCount > 0 && (
                      <DropdownMenuItem
                        onClick={() =>
                          navigate(
                            `/admin/links?user=${u.id}&email=${encodeURIComponent(u.email)}`,
                          )
                        }
                      >
                        <Link2 /> 查看短链
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => setResetUser(u)}><KeyRound /> 重置密码</DropdownMenuItem>
                    {!u.isPrimary && !isSelf && (
                      <>
                        {u.role === "user" ? (
                          <DropdownMenuItem onClick={() => setRole(u, "admin")}><ShieldCheck /> 设为管理员</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => setRole(u, "user")}><ShieldOff /> 取消管理员</DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onClick={() => removeUser(u)}><Trash2 /> 删除用户</DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      )}

      {list.hasMore && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={list.loadMore} disabled={list.loadingMore}>
            {list.loadingMore ? "加载中…" : "加载更多"}
          </Button>
        </div>
      )}

      <AddMemberDialog open={addOpen} onOpenChange={setAddOpen} onAdded={(u) => list.addItem(u)} />
      <ResetPasswordDialog user={resetUser} onOpenChange={(o) => !o && setResetUser(null)} />
    </div>
  );
}

function AddMemberDialog({
  open,
  onOpenChange,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdded: (u: AdminUserDTO) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("user");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const { user } = await api.post<{ user: AdminUserDTO }>("/admin/users", { email, password, role });
      toast.success(`已添加 ${user.email}`);
      setEmail(""); setPassword(""); setRole("user");
      onOpenChange(false);
      onAdded(user);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "添加成员失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>添加成员</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="m-email">邮箱</Label>
            <Input id="m-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="m-pass">密码</Label>
            <Input id="m-pass" type="text" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 8 个字符" />
          </div>
          <div className="space-y-2">
            <Label>角色</Label>
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {(["user", "admin"] as Role[]).map((r) => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className={role === r ? "flex-1 rounded-md bg-card px-3 py-1.5 text-sm font-medium shadow-sm" : "flex-1 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground"}>
                  {r === "admin" ? "管理员" : "普通用户"}
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={saving}>{saving ? "添加中…" : "添加成员"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({
  user,
  onOpenChange,
}: {
  user: AdminUserDTO | null;
  onOpenChange: (o: boolean) => void;
}) {
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await api.post(`/admin/users/${user.id}/password`, { password });
      toast.success(`密码已重置——${user.email} 已退出登录`);
      setPassword("");
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "重置失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={user !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>重置密码</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            为 <span className="font-medium">{user?.email}</span> 设置新密码。对方将退出所有会话。
          </p>
          <div className="space-y-2">
            <Label htmlFor="r-pass">新密码</Label>
            <Input id="r-pass" type="text" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="至少 8 个字符" />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>{saving ? "保存中…" : "重置密码"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
