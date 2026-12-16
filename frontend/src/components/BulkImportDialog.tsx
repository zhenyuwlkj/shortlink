import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useShortHost } from "@/lib/config";
import type { BulkImportResultDTO, DomainDTO, DomainListDTO } from "@shared/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Row {
  destination: string;
  slug?: string;
  tags?: string[];
}

/** Parse pasted/CSV text: one link per line — `destination[,slug[,tags]]` where
 *  tags are space/|/;-separated. A bare domain gets https:// added. */
function parseRows(text: string): Row[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [dest = "", slug = "", tagStr = ""] = line.split(",").map((s) => s.trim());
      let destination = dest;
      if (destination && !/^[a-z][a-z0-9+.-]*:\/\//i.test(destination)) {
        destination = `https://${destination}`;
      }
      const tags = tagStr
        ? tagStr.split(/[ |;]+/).map((t) => t.trim()).filter(Boolean)
        : undefined;
      return { destination, slug: slug || undefined, tags };
    })
    .filter((r) => r.destination);
}

export function BulkImportDialog({
  open,
  onOpenChange,
  onImported,
  projectId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onImported: () => void;
  /** Import the batch into this project (the dashboard's selected one). */
  projectId?: string | null;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BulkImportResultDTO | null>(null);
  // Host the whole batch lands on (null = the default short host).
  const [domainId, setDomainId] = useState<string | null>(null);
  const [domains, setDomains] = useState<DomainDTO[]>([]);
  const shortHost = useShortHost();

  const rows = useMemo(() => parseRows(text), [text]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .get<DomainListDTO>("/domains")
      .then((r) => {
        if (active)
          setDomains(
            r.domains.filter((d) => d.status === "verified" || d.status === "active"),
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  function reset() {
    setText("");
    setResult(null);
  }

  function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText((prev) => (prev ? `${prev}\n` : "") + String(reader.result));
    reader.readAsText(file);
    e.target.value = "";
  }

  async function run() {
    if (rows.length === 0) return;
    if (rows.length > 500) {
      toast.error("每次导入最多 500 条短链");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<BulkImportResultDTO>("/links/import", {
        rows: rows.map((r) => ({ ...r, domainId: domainId ?? undefined })),
        projectId: projectId ?? undefined,
      });
      setResult(res);
      if (res.created.length) onImported();
      toast.success(`已导入 ${res.created.length} 条短链`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "导入失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>导入短链</DialogTitle>
          <DialogDescription>
            每行一条短链：<code>destination,slug,tags</code>——slug 与标签可选（标签以空格分隔）。裸域名会自动补上 https://。
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-3 text-sm">
              <span className="font-medium text-emerald-600">已创建 {result.created.length} 条</span>
              {result.errors.length > 0 && (
                <span className="text-destructive">
                  {" "}
                  · 跳过 {result.errors.length} 条
                </span>
              )}
            </div>
            {result.errors.length > 0 && (
              <div className="max-h-48 space-y-1 overflow-auto rounded-lg border p-2 text-xs">
                {result.errors.map((e) => (
                  <div key={e.index} className="flex gap-2">
                    <span className="shrink-0 text-muted-foreground">#{e.index + 1}</span>
                    <span className="min-w-0 flex-1 truncate" title={e.destination}>
                      {e.destination}
                    </span>
                    <span className="shrink-0 text-destructive">{e.reason}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={reset}>
                继续导入
              </Button>
              <Button onClick={() => onOpenChange(false)}>完成</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {domains.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">在以下域名创建</span>
                <select
                  value={domainId ?? ""}
                  onChange={(e) => setDomainId(e.target.value || null)}
                  className="h-8 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="导入短链使用的域名"
                >
                  <option value="">{shortHost}（默认）</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.hostname}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder={"example.com/page,promo,marketing q1\nhttps://blog.site/post"}
              aria-label="CSV 短链数据"
              className="w-full rounded-lg border bg-background p-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <Upload className="size-4" />
                上传 .csv
                <input type="file" accept=".csv,.txt" className="sr-only" onChange={onFile} />
              </label>
              <span className="text-xs text-muted-foreground">
                {rows.length} 条短链待导入
              </span>
            </div>
            <div className="flex justify-end">
              <Button onClick={run} disabled={busy || rows.length === 0}>
                {busy && <Loader2 className="animate-spin" />}
                导入 {rows.length > 0 ? rows.length : ""}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
