import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsCard } from "./SettingsCard";
import type { SettingsDTO } from "@shared/types";
import type { SettingsPatch } from "./useSettingsData";

/** Master switch for the opt-in AI link assistant. Writes through immediately,
 *  like the Registration toggle. (Daily + per-user caps are enforced server-side
 *  to keep it on the Workers AI free tier regardless.) */
export function AiAssistantCard({
  settings,
  loading,
  patch,
}: {
  settings: SettingsDTO | null;
  loading: boolean;
  patch: SettingsPatch;
}) {
  const [saving, setSaving] = useState(false);

  async function toggle(value: boolean) {
    setSaving(true);
    try {
      await patch({ aiAssistantEnabled: value }, { refreshConfig: false });
      toast.success(value ? "AI 助手已启用" : "AI 助手已停用");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsCard
      title="AI 短链助手"
      description="让成员根据目标页面生成后缀与社交卡片标题/描述建议。需主动开启，有速率限制且不超过 Workers AI 免费额度；关闭或不可用时改用离线优化器。"
      loading={false}
    >
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="text-sm">
          {settings?.aiAssistantEnabled ? "AI 建议已开启" : "AI 建议已关闭"}
        </span>
        {loading || !settings ? (
          <Skeleton className="h-5 w-9 rounded-full" />
        ) : (
          <Switch
            checked={settings.aiAssistantEnabled}
            disabled={saving}
            onCheckedChange={toggle}
          />
        )}
      </label>
    </SettingsCard>
  );
}
