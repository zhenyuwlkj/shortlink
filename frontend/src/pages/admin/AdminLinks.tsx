import { useState } from "react";
import {
  Copy,
  Download,
  ExternalLink,
  MoreHorizontal,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate, formatNumber } from "@/lib/format";
import { useSearchList } from "@/lib/useSearchList";
import type { AdminLinkDTO, AdminLinkListDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/ConfirmProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function AdminLinks({
  userId,
  userLabel,
  onClearFilter,
}: {
  userId?: string;
  userLabel?: string;
  onClearFilter?: () => void;
}) {
  const confirm = useConfirm();
  const list = useSearchList<AdminLinkDTO>(async ({ q, cursor }) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (cursor) params.set("cursor", cursor);
    if (userId) params.set("userId", userId);
    const r = await api.get<AdminLinkListDTO>(`/admin/links?${params}`);
    return { items: r.links, nextCursor: r.nextCursor, total: r.total };
  });

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulking, setBulking] = useState(false);

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setSelected((s) =>
      s.size === list.items.length ? new Set() : new Set(list.items.map((l) => l.id)),
    );
  }

  async function bulk(action: "pause" | "activate" | "delete") {
    const ids = [...selected];
    if (ids.length === 0) return;
    if (
      action === "delete" &&
      !(await confirm({
        title: `删除 ${ids.length} 条短链？`,
        description: "此操作无法撤销。",
        confirmLabel: "删除",
        destructive: true,
      }))
    )
      return;
    setBulking(true);
    try {
      await api.post("/admin/links/bulk", { ids, action });
      if (action === "delete") {
        ids.forEach((id) => list.removeItem((x) => x.id === id));
      } else {
        const isActive = action === "activate";
        ids.forEach((id) => list.patchItem((x) => x.id === id, (x) => ({ ...x, isActive })));
      }
      setSelected(new Set());
      toast.success(`已更新 ${ids.length} 条短链`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "批量操作失败");
    } finally {
      setBulking(false);
    }
  }

  async function copyLink(l: AdminLinkDTO) {
    try {
      await navigator.clipboard.writeText(l.shortUrl);
      toast.success("已复制到剪贴板");
    } catch {
      toast.error("复制失败");
    }
  }

  async function remove(l: AdminLinkDTO) {
    if (
      !(await confirm({
        title: `删除 /${l.slug}？`,
        description: "此操作无法撤销。",
        confirmLabel: "删除",
        destructive: true,
      }))
    )
      return;
    try {
      await api.delete(`/admin/links/${l.id}`);
      list.removeItem((x) => x.id === l.id);
      toast.success("短链已删除");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "删除失败");
    }
  }

  const allChecked = list.items.length > 0 && selected.size === list.items.length;

  return (
    <div className="space-y-4">
      {userId && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border bg-muted/40 px-3 py-2 text-sm">
          <span className="min-w-0 break-all">
            正在显示 <span className="font-medium">{userLabel}</span> 的短链
          </span>
          <button onClick={onClearFilter} className="inline-flex shrink-0 items-center gap-1 text-muted-foreground hover:text-foreground">
            <X className="size-3.5" /> 清除
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-full sm:min-w-[16rem] sm:basis-auto">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={list.query}
            onChange={(e) => list.setQuery(e.target.value)}
            placeholder="搜索后缀、链接、标题或所有者…"
            aria-label="搜索短链"
            className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <Button asChild variant="outline">
          <a href="/api/admin/export/links.csv">
            <Download /> 导出 CSV
          </a>
        </Button>
        {list.total !== undefined && (
          <span className="shrink-0 whitespace-nowrap text-sm text-muted-foreground">
            {list.total.toLocaleString()} 条短链
          </span>
        )}
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2">
          <span className="px-2 text-sm font-medium">已选 {selected.size} 条</span>
          <Button size="sm" variant="outline" disabled={bulking} onClick={() => bulk("activate")}>启用</Button>
          <Button size="sm" variant="outline" disabled={bulking} onClick={() => bulk("pause")}>暂停</Button>
          <Button size="sm" variant="outline" disabled={bulking} onClick={() => bulk("delete")} className="text-destructive">删除</Button>
          <button onClick={() => setSelected(new Set())} className="ml-auto px-2 text-sm text-muted-foreground hover:text-foreground">清除选择</button>
        </div>
      )}

      {!list.loading && list.items.length > 0 && (
        <div className="flex w-fit items-center gap-2 px-1 text-sm text-muted-foreground">
          <Checkbox
            checked={allChecked}
            indeterminate={selected.size > 0 && !allChecked}
            onCheckedChange={toggleAll}
            aria-label="全选本页"
          />
          <span className="cursor-pointer hover:text-foreground" onClick={toggleAll}>
            全选本页
          </span>
        </div>
      )}

      {list.loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[68px] w-full" />)}
        </div>
      ) : list.items.length === 0 ? (
        <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">未找到短链。</p>
      ) : (
        <ul className="space-y-2">
          {list.items.map((l) => (
            <li
              key={l.id}
              className={cn(
                "flex items-start gap-3 rounded-lg border bg-card p-3",
                selected.has(l.id) && "ring-1 ring-primary",
              )}
            >
              <Checkbox
                checked={selected.has(l.id)}
                onCheckedChange={() => toggle(l.id)}
                aria-label={`选择 ${l.slug}`}
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate font-medium">/{l.slug}</span>
                  {!l.isActive && (
                    <Badge variant="muted" className="shrink-0">已暂停</Badge>
                  )}
                  {l.projectName && (
                    <Badge variant="secondary" className="max-w-[40%] min-w-0 shrink truncate">
                      {l.projectName}
                    </Badge>
                  )}
                </div>
                <div className="truncate text-xs text-muted-foreground">{l.destination}</div>
                <div className="mt-1 truncate text-xs text-muted-foreground">
                  {l.ownerEmail} · {formatNumber(l.clickCount)} 次点击 · {formatDate(l.createdAt)}
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="shrink-0" aria-label="短链操作" title="更多操作"><MoreHorizontal /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem asChild>
                    <a href={l.shortUrl} target="_blank" rel="noreferrer"><ExternalLink /> 打开</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyLink(l)}><Copy /> 复制短链</DropdownMenuItem>
                  <DropdownMenuItem onClick={async () => {
                    try {
                      await api.patch(`/admin/links/${l.id}`, { isActive: !l.isActive });
                      list.patchItem((x) => x.id === l.id, (x) => ({ ...x, isActive: !x.isActive }));
                      toast.success(l.isActive ? "短链已暂停" : "短链已启用");
                    } catch (err) { toast.error(err instanceof ApiError ? err.message : "更新失败"); }
                  }}>
                    {l.isActive ? "暂停短链" : "启用短链"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={() => remove(l)}><Trash2 /> 删除</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}

      {list.hasMore && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={list.loadMore} disabled={list.loadingMore}>
            {list.loadingMore ? "加载中…" : "加载更多"}
          </Button>
        </div>
      )}
    </div>
  );
}
