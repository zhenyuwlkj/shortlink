import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import type { SettingsDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SettingsCard } from "./SettingsCard";
import type { SettingsPatch } from "./useSettingsData";

const toLines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export function LimitsCard({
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
      title="限制与安全"
      description="成员创建短链时适用的护栏。"
      loading={loading}
    >
      {settings && <LimitsForm initial={settings} patch={patch} />}
    </SettingsCard>
  );
}

function LimitsForm({ initial, patch }: { initial: SettingsDTO; patch: SettingsPatch }) {
  const [blockedDomains, setBlockedDomains] = useState(initial.blockedDomains.join("\n"));
  const [extraReserved, setExtraReserved] = useState(initial.extraReserved.join("\n"));
  const [maxLinks, setMaxLinks] = useState(initial.maxLinksPerUser);
  const [authRateLimit, setAuthRateLimit] = useState(initial.authRateLimit);
  const [createRateLimit, setCreateRateLimit] = useState(initial.createRateLimit);
  const [maxDomains, setMaxDomains] = useState(initial.maxDomainsPerUser);
  const [maxAliases, setMaxAliases] = useState(initial.maxAliasesPerLink);
  const [apiEnabled, setApiEnabled] = useState(initial.apiEnabled ?? true);
  const [apiRateLimit, setApiRateLimit] = useState(initial.apiRateLimit ?? 120);
  const [maxApiKeys, setMaxApiKeys] = useState(initial.maxApiKeysPerUser ?? 10);
  const [mcpEnabled, setMcpEnabled] = useState(initial.mcpEnabled ?? true);
  const [slugLength, setSlugLength] = useState(initial.slugLength ?? 6);
  const [accountHoldDays, setAccountHoldDays] = useState(initial.accountHoldDays ?? 180);
  const [emailBlockDays, setEmailBlockDays] = useState(initial.emailBlockDays ?? 180);
  const [clicksRetentionDays, setClicksRetentionDays] = useState(initial.clicksRetentionDays ?? 0);
  const [exportMaxRows, setExportMaxRows] = useState(initial.exportMaxRows ?? 10000);
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await patch({
        blockedDomains: toLines(blockedDomains),
        extraReserved: toLines(extraReserved),
        maxLinksPerUser: Math.max(0, Math.floor(maxLinks) || 0),
        authRateLimit: Math.max(0, Math.floor(authRateLimit) || 0),
        createRateLimit: Math.max(0, Math.floor(createRateLimit) || 0),
        maxDomainsPerUser: Math.max(0, Math.floor(maxDomains) || 0),
        maxAliasesPerLink: Math.max(0, Math.floor(maxAliases) || 0),
        apiEnabled,
        apiRateLimit: Math.max(0, Math.floor(apiRateLimit) || 0),
        maxApiKeysPerUser: Math.max(0, Math.floor(maxApiKeys) || 0),
        mcpEnabled,
        slugLength: Math.min(32, Math.max(3, Math.floor(slugLength) || 6)),
        accountHoldDays: Math.max(0, Math.floor(accountHoldDays) || 0),
        emailBlockDays: Math.max(0, Math.floor(emailBlockDays) || 0),
        clicksRetentionDays: Math.max(0, Math.floor(clicksRetentionDays) || 0),
        exportMaxRows: Math.max(0, Math.floor(exportMaxRows) || 0),
      });
      toast.success("限制设置已保存");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="blocked">
          被屏蔽的目标域名{" "}
          <span className="font-normal text-muted-foreground">（每行一个）</span>
        </Label>
        <textarea
          id="blocked"
          rows={3}
          value={blockedDomains}
          onChange={(e) => setBlockedDomains(e.target.value)}
          placeholder={"malware.example\nspam.test"}
          className="w-full rounded-lg border bg-transparent px-3 py-2 font-mono text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-xs text-muted-foreground">
          指向这些域名（或其子域名）的短链将被拒绝。
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="reserved">
          保留后缀{" "}
          <span className="font-normal text-muted-foreground">（每行一个）</span>
        </Label>
        <textarea
          id="reserved"
          rows={3}
          value={extraReserved}
          onChange={(e) => setExtraReserved(e.target.value)}
          placeholder={"pricing\nblog"}
          className="w-full rounded-lg border bg-transparent px-3 py-2 font-mono text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="maxLinks">
          每位成员的短链上限{" "}
          <span className="font-normal text-muted-foreground">（0 = 无上限）</span>
        </Label>
        <Input
          id="maxLinks"
          type="number"
          min={0}
          value={maxLinks}
          onChange={(e) => setMaxLinks(Number(e.target.value))}
          className="max-w-[12rem]"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="slugLength">
          随机后缀长度{" "}
          <span className="font-normal text-muted-foreground">(3–32)</span>
        </Label>
        <Input
          id="slugLength"
          type="number"
          min={3}
          max={32}
          value={slugLength}
          onChange={(e) => setSlugLength(Number(e.target.value))}
          className="max-w-[12rem]"
        />
        <p className="text-[11px] text-muted-foreground">
          用于自动生成的短链（无自定义后缀）、导入，以及编辑器的“最短随机”建议。
        </p>
      </div>

      <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
        <p className="text-sm font-medium">滥用限制</p>
        <p className="-mt-2 text-xs text-muted-foreground">
          防垃圾与暴力破解的护栏。0 表示关闭该限制。
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="maxAliases">每条短链的后缀更改次数</Label>
            <Input
              id="maxAliases"
              type="number"
              min={0}
              value={maxAliases}
              onChange={(e) => setMaxAliases(Number(e.target.value))}
            />
            <p className="text-[11px] text-muted-foreground">
              旧后缀仍可使用；此项限制一条短链可更改的次数。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maxDomains">每位成员的自定义域名数</Label>
            <Input
              id="maxDomains"
              type="number"
              min={0}
              value={maxDomains}
              onChange={(e) => setMaxDomains(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="authRate">每 IP 每 15 分钟登录尝试数</Label>
            <Input
              id="authRate"
              type="number"
              min={0}
              value={authRateLimit}
              onChange={(e) => setAuthRateLimit(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="createRate">每位成员每小时新建短链数</Label>
            <Input
              id="createRate"
              type="number"
              min={0}
              value={createRateLimit}
              onChange={(e) => setCreateRateLimit(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="holdDays">已关闭账号保留期（天）</Label>
            <Input
              id="holdDays"
              type="number"
              min={0}
              value={accountHoldDays}
              onChange={(e) => setAccountHoldDays(Number(e.target.value))}
            />
            <p className="text-[11px] text-muted-foreground">
              已删除账号会保留（停用）这么久，之后才清除。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="blockDays">邮箱重新注册屏蔽期（天）</Label>
            <Input
              id="blockDays"
              type="number"
              min={0}
              value={emailBlockDays}
              onChange={(e) => setEmailBlockDays(Number(e.target.value))}
            />
            <p className="text-[11px] text-muted-foreground">
              清除后还需等待的天数，之后该邮箱才能再次注册。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clicksRetention">点击历史保留期（天）</Label>
            <Input
              id="clicksRetention"
              type="number"
              min={0}
              max={3650}
              value={clicksRetentionDays}
              onChange={(e) => setClicksRetentionDays(Number(e.target.value))}
            />
            <p className="text-[11px] text-muted-foreground">
              清除早于此天数的原始点击记录（0 = 永久保留）。每条短链的总数始终保留；仅裁剪旧的明细与时间线。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exportMaxRows">统计导出行数上限</Label>
            <Input
              id="exportMaxRows"
              type="number"
              min={0}
              max={1000000}
              value={exportMaxRows}
              onChange={(e) => setExportMaxRows(Number(e.target.value))}
            />
            <p className="text-[11px] text-muted-foreground">
              单次 CSV 导出返回的最大行数（0 = 禁用导出）。默认 10,000 适配 Workers 免费 CPU 额度；仅在付费计划下才调高。
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border bg-muted/30 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">公开 API</p>
            <p className="text-xs text-muted-foreground">
              使用 Bearer 令牌密钥进行编程访问（/api/v1）。
            </p>
          </div>
          <Switch
            checked={apiEnabled}
            onCheckedChange={setApiEnabled}
            aria-label="启用公开 API"
          />
        </div>
        {apiEnabled && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="apiRate">每把密钥每分钟请求数</Label>
                <Input
                  id="apiRate"
                  type="number"
                  min={0}
                  value={apiRateLimit}
                  onChange={(e) => setApiRateLimit(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="maxKeys">每位成员的 API 密钥数</Label>
                <Input
                  id="maxKeys"
                  type="number"
                  min={0}
                  value={maxApiKeys}
                  onChange={(e) => setMaxApiKeys(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
              <div>
                <p className="text-sm font-medium">MCP 服务器</p>
                <p className="text-xs text-muted-foreground">
                  让 AI 智能体（Claude 等）使用 API 密钥在 /mcp 管理短链。
                </p>
              </div>
              <Switch
                checked={mcpEnabled}
                onCheckedChange={setMcpEnabled}
                aria-label="启用 MCP 服务器"
              />
            </div>
          </>
        )}
      </div>

      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        保存
      </Button>
    </form>
  );
}
