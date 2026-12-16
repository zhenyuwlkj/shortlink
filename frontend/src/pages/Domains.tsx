import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { DomainDTO, DomainListDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/components/CopyButton";
import { useConfirm } from "@/components/ConfirmProvider";
import { useConfig } from "@/lib/config";

const HOST_RE = /^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})+$/;

/** Reduce a pasted value to a bare hostname (mirrors the server's domainSchema). */
function normalizeHost(v: string): string {
  return v
    .trim()
    .toLowerCase()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^\.+|\.+$/g, "");
}

function statusBadge(status: string) {
  if (status === "active")
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3.5" /> 已上线
      </Badge>
    );
  if (status === "verified")
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3.5" /> 已验证
      </Badge>
    );
  return <Badge variant="muted">需要设置</Badge>;
}

function RecordRow({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center gap-3 border-b px-3 py-2.5 last:border-b-0">
      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <code className="min-w-0 flex-1 truncate font-mono text-sm" title={value}>
        {value}
      </code>
      {copy && <CopyButton value={value} />}
    </div>
  );
}

/** A DNS record shown as a clean three-row table (Type / Name / Value).
 *  No overflow-hidden — it would clip the copy buttons' tooltips. */
function DnsRecord({ type, name, value }: { type: string; name: string; value: string }) {
  return (
    <div className="rounded-lg border bg-background">
      <RecordRow label="类型" value={type} />
      <RecordRow label="名称" value={name} copy />
      <RecordRow label="值" value={value} copy />
    </div>
  );
}

function NoticeBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 text-sm text-muted-foreground">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
      <p>{children}</p>
    </div>
  );
}

function HowStep({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
        {n}
      </span>
      <p className="mt-2.5 text-sm font-semibold">{title}</p>
      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

export function Domains() {
  const [mode, setMode] = useState<"dns" | "saas">("dns");
  const [domains, setDomains] = useState<DomainDTO[] | null>(null);
  const [hostname, setHostname] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const confirm = useConfirm();
  const { config } = useConfig();
  const cleanupDays = config.domainUnverifiedDays;

  const toggle = (id: string) =>
    setOpen((s) => {
      const next = new Set(s);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  useEffect(() => {
    api
      .get<DomainListDTO>("/domains")
      .then((r) => {
        setMode(r.mode);
        setDomains(r.domains);
      })
      .catch(() => toast.error("加载域名失败"));
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    const cleaned = normalizeHost(hostname);
    if (!HOST_RE.test(cleaned)) return;
    setAdding(true);
    try {
      const { domain } = await api.post<{ domain: DomainDTO }>("/domains", {
        hostname: cleaned,
      });
      setDomains((d) => [domain, ...(d ?? [])]);
      setOpen((s) => new Set(s).add(domain.id)); // expand the one just added
      setHostname("");
      toast.success("域名已添加——请按步骤完成连接");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "添加域名失败");
    } finally {
      setAdding(false);
    }
  }

  async function check(d: DomainDTO) {
    setBusy(d.id);
    try {
      const { domain } = await api.post<{ domain: DomainDTO }>(`/domains/${d.id}/check`);
      setDomains((list) => (list ?? []).map((x) => (x.id === domain.id ? domain : x)));
      toast.success(
        domain.status === "active"
          ? "域名已上线！"
          : domain.status === "verified"
            ? "域名已验证！"
            : "仍在等待 DNS 生效",
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "尚未就绪");
    } finally {
      setBusy(null);
    }
  }

  async function remove(d: DomainDTO) {
    if (
      !(await confirm({
        title: `移除 ${d.hostname}？`,
        confirmLabel: "移除",
        destructive: true,
      }))
    )
      return;
    setBusy(d.id);
    try {
      await api.delete(`/domains/${d.id}`);
      setDomains((list) => (list ?? []).filter((x) => x.id !== d.id));
      toast.success("域名已移除");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "删除失败");
    } finally {
      setBusy(null);
    }
  }

  const cleanedHost = normalizeHost(hostname);
  const validHost =
    cleanedHost.length > 0 && cleanedHost.length <= 253 && HOST_RE.test(cleanedHost);
  const typed = hostname.trim().length > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="display text-3xl">自定义域名</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          使用你自己的域名提供短链服务，例如{" "}
          <span className="font-medium text-foreground">go.yourbrand.com/abc</span>，而非默认域名。
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <HowStep n={1} title="添加你的域名" desc="在下方输入框中填入你拥有的子域名。" />
        <HowStep
          n={2}
          title="添加一条 DNS 记录"
          desc={
            mode === "saas"
              ? "将我们提供的 CNAME + TXT 记录粘贴到你的域名 DNS 中。"
              : "将我们提供的 TXT 记录粘贴到你的域名 DNS 中。"
          }
        />
        <HowStep
          n={3}
          title="正式上线"
          desc={
            mode === "saas"
              ? "解析生效后，将自动以 TLS 连接。"
              : "验证通过后，管理员会完成连接，你的短链即可在该域名上使用。"
          }
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="domain">你的域名</Label>
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Globe className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="domain"
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
              placeholder="例如 go.yourbrand.com"
              className="pl-9"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </div>
          <Button type="submit" disabled={adding || !validHost} className="sm:w-auto">
            {adding ? <Loader2 className="animate-spin" /> : <Plus />} 添加域名
          </Button>
        </form>
        {typed && !validHost ? (
          <p className="text-xs text-destructive">
            请输入有效域名，例如 go.brand.com——不要带 http:// 或路径。
          </p>
        ) : validHost && cleanedHost !== hostname.trim().toLowerCase() ? (
          <p className="text-xs text-muted-foreground">
            将添加为{" "}
            <span className="font-medium text-foreground">{cleanedHost}</span>.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            你掌控的域名或子域名——下一步我们会给出需要添加的准确 DNS 记录。
          </p>
        )}
      </div>

      {domains === null ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[58px] w-full" />
          ))}
        </div>
      ) : domains.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center">
          <Globe className="mx-auto size-7 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-medium">暂无自定义域名</p>
          <p className="text-sm text-muted-foreground">在上方添加一个，让你的短链带上品牌域名。</p>
        </div>
      ) : (
        <div className="space-y-2">
          {domains.map((d) => {
            const done = d.status === "active" || d.status === "verified";
            const loading = busy === d.id;
            const isOpen = open.has(d.id);
            return (
              <Card key={d.id}>
                <CardContent className="p-2.5 sm:p-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggle(d.id)}
                      aria-expanded={isOpen}
                      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 py-1 text-left hover:bg-accent/50"
                    >
                      <ChevronRight
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform",
                          isOpen && "rotate-90",
                        )}
                      />
                      <span className="truncate font-semibold">{d.hostname}</span>
                      {statusBadge(d.status)}
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(d)}
                      disabled={loading}
                      aria-label="移除域名"
                      title="移除域名"
                    >
                      <Trash2 />
                    </Button>
                  </div>

                  {isOpen && (
                    <div className="mt-3 border-t px-1.5 pt-4">
                      {!done && d.records.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-sm text-muted-foreground">
                            在你的 DNS 服务商（Cloudflare、Namecheap、GoDaddy…）处添加{d.records.length > 1 ? "这些记录" : "这条记录"}，然后检查连接。
                          </p>
                          {cleanupDays > 0 && (
                            <p className="text-xs font-medium text-amber-600 dark:text-amber-500">
                              请在{" "}
                              {Math.max(
                                0,
                                Math.ceil(
                                  cleanupDays -
                                    (Date.now() - new Date(d.createdAt).getTime()) / 86_400_000,
                                ),
                              )}{" "}
                              天内完成验证，否则该域名将被自动移除。
                            </p>
                          )}
                          {d.records.map((r, i) => (
                            <DnsRecord key={i} type={r.type} name={r.name} value={r.value} />
                          ))}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-0.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => check(d)}
                              disabled={loading}
                            >
                              <RefreshCw className={loading ? "animate-spin" : ""} /> 检查连接
                            </Button>
                            <span className="text-xs text-muted-foreground">
                              DNS 生效可能需要几分钟
                              {d.mode === "saas" ? "——TLS 证书将自动签发。" : "。"}
                            </span>
                          </div>
                        </div>
                      )}

                      {d.status === "verified" && d.mode === "dns" && (
                        <NoticeBox>
                          所有权已确认。管理员将连接{" "}
                          <strong className="text-foreground">{d.hostname}</strong> 并签发 TLS 证书——之后不久你的短链即可上线。
                        </NoticeBox>
                      )}

                      {d.status === "active" && (
                        <NoticeBox>
                          已上线——你的短链现在可在{" "}
                          <strong className="text-foreground">{d.hostname}</strong> 上使用。
                        </NoticeBox>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
