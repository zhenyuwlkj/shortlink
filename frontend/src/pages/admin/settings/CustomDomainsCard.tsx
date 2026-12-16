import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { useConfig } from "@/lib/config";
import type { SettingsDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsCard } from "./SettingsCard";
import type { SettingsPatch } from "./useSettingsData";

export function CustomDomainsCard({
  settings,
  loading,
  patch,
}: {
  settings: SettingsDTO | null;
  loading: boolean;
  patch: SettingsPatch;
}) {
  return (
    <SettingsCard
      title="自定义域名"
      description={
        <>
          可选。填入 Cloudflare for SaaS 凭据后，成员域名将自动连接（CNAME + TLS）。留空则仅使用免费的 DNS 验证。
        </>
      }
      loading={loading}
      skeleton={<Skeleton className="h-9 w-full" />}
    >
      {settings && <CustomDomainsForm initial={settings} patch={patch} />}
    </SettingsCard>
  );
}

function CustomDomainsForm({ initial, patch }: { initial: SettingsDTO; patch: SettingsPatch }) {
  const [cfToken, setCfToken] = useState("");
  const [cfZoneId, setCfZoneId] = useState(initial.cfZoneId);
  const [cfFallbackHost, setCfFallbackHost] = useState(initial.cfFallbackHost);
  const [maxCustomHostnames, setMaxCustomHostnames] = useState(initial.maxCustomHostnames);
  const [unverifiedDays, setUnverifiedDays] = useState(initial.domainUnverifiedDays);
  const [cfConfigured, setCfConfigured] = useState(initial.cfConfigured);
  const [saving, setSaving] = useState(false);
  const [purging, setPurging] = useState(false);
  const { refresh: refreshConfig } = useConfig();

  async function clearCache() {
    setPurging(true);
    try {
      await api.post("/admin/cache/purge");
      await refreshConfig();
      toast.success("缓存已清除——公开站点现已反映你的更改");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "清除缓存失败");
    } finally {
      setPurging(false);
    }
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const body: Partial<SettingsDTO & { cfApiToken: string }> = {
        cfZoneId,
        cfFallbackHost,
        maxCustomHostnames,
        domainUnverifiedDays: unverifiedDays,
      };
      if (cfToken.trim()) body.cfApiToken = cfToken.trim();
      // Custom-domain creds aren't part of the public config — skip its refresh.
      const updated = await patch(body, { refreshConfig: false });
      setCfConfigured(updated.cfConfigured);
      setCfToken("");
      toast.success("自定义域名设置已保存");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="cfToken">
          Cloudflare API 令牌{" "}
          {cfConfigured && (
            <span className="font-normal text-emerald-600">· 已配置</span>
          )}
        </Label>
        <Input
          id="cfToken"
          type="password"
          value={cfToken}
          onChange={(e) => setCfToken(e.target.value)}
          placeholder={cfConfigured ? "••••••••（留空则保留）" : "具有 SSL 与证书编辑权限的令牌"}
          autoComplete="off"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cfZone">区域 ID</Label>
        <Input id="cfZone" value={cfZoneId} onChange={(e) => setCfZoneId(e.target.value)} placeholder="你的 Cloudflare 区域 ID" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cfFallback">
          回退主机{" "}
          <span className="font-normal text-muted-foreground">（可选——成员将 CNAME 指向它）</span>
        </Label>
        <Input id="cfFallback" value={cfFallbackHost} onChange={(e) => setCfFallbackHost(e.target.value)} placeholder="默认为本应用的域名" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="maxCustomHostnames">自定义主机名上限（成本上限）</Label>
        <div className="flex items-center gap-2">
          <Input
            id="maxCustomHostnames"
            type="number"
            min={0}
            max={100000}
            value={maxCustomHostnames}
            onChange={(e) =>
              setMaxCustomHostnames(Math.max(0, Math.floor(Number(e.target.value) || 0)))
            }
            className="w-24"
          />
          <span className="text-sm text-muted-foreground">
            个 SaaS 主机名（0 = 无上限）
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Cloudflare for SaaS 包含 100 个免费自定义主机名，超出后按主机名计费。达到此数量后将阻止添加域名。默认 95（留有安全余量）。
        </p>
        {initial.customHostnameUsage && (
          <p className="text-xs">
            当前使用：{" "}
            <span className="font-medium">{initial.customHostnameUsage.total}</span> 个自定义主机名{" "}
            <span className="text-muted-foreground">
              · {initial.customHostnameUsage.active} 个已生效 ·{" "}
              {initial.customHostnameUsage.pending} 个待处理
            </span>
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="unverifiedDays">自动移除未验证域名</Label>
        <div className="flex items-center gap-2">
          <Input
            id="unverifiedDays"
            type="number"
            min={0}
            max={3650}
            value={unverifiedDays}
            onChange={(e) =>
              setUnverifiedDays(Math.max(0, Math.floor(Number(e.target.value) || 0)))
            }
            className="w-24"
          />
          <span className="text-sm text-muted-foreground">
            天后移除（0 = 永不）
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          成员会在域名被移除前看到倒计时。
        </p>
      </div>
      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        保存
      </Button>
      <div className="space-y-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={clearCache}
          disabled={purging}
        >
          {purging && <Loader2 className="animate-spin" />}
          清除缓存的配置与 SEO
        </Button>
        <p className="text-xs text-muted-foreground">
          强制公开站点立即刷新品牌、社交（OG）标签与应用源站——否则 KV 缓存会在约 1 小时内更新。更改域名或品牌后请使用。
        </p>
      </div>
    </form>
  );
}
