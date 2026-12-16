import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useConfig } from "@/lib/config";
import { formatDate, timeAgo } from "@/lib/format";
import type { ApiKeyCreatedDTO, ApiKeyDTO, ApiKeyListDTO } from "@shared/types";
import { useConfirm } from "@/components/ConfirmProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Hint } from "@/components/ui/tooltip";
import {
  Card,
  CardContent,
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

// The MCP tool catalogue, for display. kind drives the chip's status dot.
const MCP_TOOLS: { name: string; kind: "read" | "write" | "destructive" }[] = [
  { name: "get_overview", kind: "read" },
  { name: "create_link", kind: "write" },
  { name: "list_links", kind: "read" },
  { name: "get_link", kind: "read" },
  { name: "update_link", kind: "write" },
  { name: "delete_link", kind: "destructive" },
  { name: "get_link_stats", kind: "read" },
  { name: "get_link_activity", kind: "read" },
  { name: "list_domains", kind: "read" },
  { name: "list_projects", kind: "read" },
  { name: "bulk_import", kind: "write" },
  { name: "get_qr", kind: "read" },
];

const KIND_DOT: Record<string, string> = {
  read: "bg-emerald-500",
  write: "bg-sky-500",
  destructive: "bg-red-500",
};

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

function CopyIcon({ value, label = "复制" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Hint label={label}>
      <button
        type="button"
        aria-label={label}
        onClick={() => {
          void navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="shrink-0 p-1 text-muted-foreground transition-colors hover:text-foreground"
      >
        {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
      </button>
    </Hint>
  );
}

/** A curl example shown like the Domains page's DNS records: bordered mono rows.
 *  No overflow-hidden on the container — it would clip the copy tooltip. */
function CodeRow({ label, code }: { label: string; code: string }) {
  return (
    <div className="rounded-lg border bg-background">
      <div className="flex items-center justify-between border-b px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <CopyIcon value={code} />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">{code}</pre>
    </div>
  );
}

export function ApiKeys() {
  const { config } = useConfig();
  const confirm = useConfirm();
  const [keys, setKeys] = useState<ApiKeyDTO[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  // The freshly minted secret — surfaced inline above the list, shown once.
  const [reveal, setReveal] = useState<{ key: string; name: string } | null>(null);

  useEffect(() => {
    api
      .get<ApiKeyListDTO>("/keys")
      .then((r) => setKeys(r.keys))
      .catch(() => toast.error("加载 API 密钥失败"));
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const r = await api.post<ApiKeyCreatedDTO>("/keys", { name: name.trim() });
      setKeys((k) => [r.apiKey, ...(k ?? [])]);
      setReveal({ key: r.key, name: r.apiKey.name });
      setName("");
      setCreateOpen(false);
      toast.success("API 密钥已创建");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "创建密钥失败");
    } finally {
      setCreating(false);
    }
  }

  async function revoke(k: ApiKeyDTO) {
    const ok = await confirm({
      title: `吊销“${k.name}”？`,
      description: "使用此密钥的一切都将立即停止工作。",
      confirmLabel: "吊销",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/keys/${k.id}`);
      setKeys((list) => (list ?? []).filter((x) => x.id !== k.id));
      toast.success("密钥已吊销");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "吊销失败");
    }
  }

  // Docs always show the canonical public origin, never a dev host.
  const origin = config.appOrigin || window.location.origin;
  const keyPlaceholder = "sk_YOUR_KEY";
  const mcpName = config.appName.toLowerCase().replace(/\s+/g, "-") || "shortlink";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="display text-3xl">API 密钥</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            在你自己的代码中创建和管理短链——功能与仪表盘相同，使用 Bearer 令牌认证。
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} disabled={!config.apiEnabled}>
          <Plus /> 新建密钥
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <HowStep n={1} title="创建密钥" desc="以将使用它的应用或脚本命名。" />
        <HowStep n={2} title="以 Bearer 令牌发送" desc={`调用 ${origin}/api/v1 时带上 Authorization 请求头。`} />
        <HowStep n={3} title="可随时吊销" desc="删除密钥会立即切断使用它的一切。" />
      </div>

      {!config.apiEnabled && (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          公开 API 目前已被管理员关闭——重新启用前无法创建或使用密钥。
        </p>
      )}

      {/* One-time key reveal — stays until dismissed. */}
      {reveal && (
        <Card className="border-primary/40">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">
                “{reveal.name}”已就绪——请立即复制密钥
              </p>
              <Badge variant="secondary">仅显示一次</Badge>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
              <code className="min-w-0 flex-1 break-all font-mono text-xs">{reveal.key}</code>
              <CopyIcon value={reveal.key} label="复制密钥" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                请将其妥善保存——之后无法再次显示。
              </p>
              <Button variant="outline" size="sm" onClick={() => setReveal(null)}>
                完成
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {keys === null ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center">
          <KeyRound className="mx-auto size-7 text-muted-foreground/60" />
          <p className="mt-2 text-sm font-medium">暂无 API 密钥</p>
          <p className="text-sm text-muted-foreground">
            创建一个，即可开始使用 API 开发。
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <KeyRound className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{k.name}</div>
                <div className="truncate font-mono text-xs text-muted-foreground">
                  {k.prefix}••••••••
                </div>
              </div>
              <div className="hidden flex-col items-end text-xs text-muted-foreground sm:flex">
                <span>{k.lastUsedAt ? `${timeAgo(k.lastUsedAt)}使用过` : "从未使用"}</span>
                <span>创建时间 {formatDate(k.createdAt)}</span>
              </div>
              <Hint label="吊销">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => revoke(k)}
                  aria-label="吊销密钥"
                >
                  <Trash2 />
                </Button>
              </Hint>
            </li>
          ))}
        </ul>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">快速开始</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            接口位于{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {origin}/api/v1
            </code>{" "}
            ，接受 JSON。另有：<code className="font-mono text-xs">PATCH /links/:id</code>、{" "}
            <code className="font-mono text-xs">DELETE /links/:id</code>,{" "}
            <code className="font-mono text-xs">GET /domains</code>,{" "}
            <code className="font-mono text-xs">GET /projects</code>.
          </p>
          <CodeRow
            label="创建短链"
            code={`curl -X POST ${origin}/api/v1/links \\
  -H "Authorization: Bearer ${keyPlaceholder}" \\
  -H "Content-Type: application/json" \\
  -d '{"destination": "https://example.com", "slug": "my-link"}'`}
          />
          <CodeRow
            label="列出你的短链"
            code={`curl ${origin}/api/v1/links \\
  -H "Authorization: Bearer ${keyPlaceholder}"`}
          />
          <CodeRow
            label="查看短链统计"
            code={`curl "${origin}/api/v1/links/LINK_ID/stats?range=7d" \\
  -H "Authorization: Bearer ${keyPlaceholder}"`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">连接 AI 智能体（MCP）</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            内置 MCP 服务器让智能体用同一把密钥创建、编辑和分析短链——将其指向{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{origin}/mcp</code>.
          </p>
          {!config.mcpEnabled && (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              MCP 服务器目前已被管理员关闭。
            </p>
          )}
          <CodeRow
            label="Claude Code"
            code={`claude mcp add --transport http ${mcpName} ${origin}/mcp \\
  --header "Authorization: Bearer ${keyPlaceholder}"`}
          />
          <CodeRow
            label="Claude Desktop / Cursor (mcp-remote)"
            code={`{
  "mcpServers": {
    "${mcpName}": {
      "command": "npx",
      "args": ["mcp-remote", "${origin}/mcp",
               "--header", "Authorization: Bearer ${keyPlaceholder}"]
    }
  }
}`}
          />
          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              可用工具
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MCP_TOOLS.map((t) => (
                <span
                  key={t.name}
                  className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 font-mono text-[11px]"
                >
                  <span className={`size-1.5 rounded-full ${KIND_DOT[t.kind]}`} />
                  {t.name}
                </span>
              ))}
            </div>
            <p className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-500" /> 读取
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-sky-500" /> 写入
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-red-500" /> 破坏性操作
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建 API 密钥</DialogTitle>
            <DialogDescription>
              以使用它的对象命名——可随时吊销。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="key-name">名称</Label>
              <Input
                id="key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Zapier 集成"
                maxLength={40}
                required
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" disabled={creating || !name.trim()}>
              {creating && <Loader2 className="animate-spin" />}
              创建密钥
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
