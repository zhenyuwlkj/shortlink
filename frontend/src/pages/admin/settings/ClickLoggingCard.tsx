import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsCard } from "./SettingsCard";
import type { SettingsDTO } from "@shared/types";
import type { SettingsPatch } from "./useSettingsData";

/** Click logging mode. "raw" (default) stores a row per click — exact, with
 *  unique visitors and a live feed. "rollup" batches counts through a Durable
 *  Object that flushes hourly aggregates, so a very high-traffic install stays
 *  under D1's daily write cap. Trade-offs in rollup mode: no unique-visitor
 *  counts, no live activity feed, hourly (not per-second) granularity. D1 only. */
export function ClickLoggingCard({
  settings,
  loading,
  patch,
}: {
  settings: SettingsDTO | null;
  loading: boolean;
  patch: SettingsPatch;
}) {
  const [saving, setSaving] = useState(false);
  const rollup = settings?.clickLoggingMode === "rollup";

  async function toggle(value: boolean) {
    setSaving(true);
    try {
      await patch({ clickLoggingMode: value ? "rollup" : "raw" }, { refreshConfig: false });
      toast.success(value ? "已启用汇总日志" : "已启用原始日志");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      title="点击日志"
      description="点击的记录方式。原始模式每次点击存一行（精确，含独立访客与实时动态）。汇总模式通过 Durable Object 按小时聚合计数，以便在极高流量下不超 D1 写入上限——但会舍弃独立访客数、实时动态与小时内明细。仅适用于 D1。"
      loading={false}
    >
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="text-sm">
          {rollup ? "汇总（聚合）——为规模而生" : "原始（每次点击一行）——默认"}
        </span>
        {loading || !settings ? (
          <Skeleton className="h-5 w-9 rounded-full" />
        ) : (
          <Switch checked={rollup} disabled={saving} onCheckedChange={toggle} />
        )}
      </label>
      <p className="mt-3 text-xs text-muted-foreground">
        切换模式不会合并历史——仪表盘只显示当前启用的存储，因此请在流量大量累积<span className="font-medium">之前</span>选定。除非接近 D1 每日写入上限，否则建议保持<span className="font-medium">原始</span>模式。
      </p>
    </SettingsCard>
  );
}
