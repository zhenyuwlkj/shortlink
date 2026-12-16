import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { DEFAULT_BRAND_COPY } from "@shared/defaults";
import type { BrandCopy, SettingsDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SettingsCard } from "./SettingsCard";
import type { SettingsPatch } from "./useSettingsData";

/** The branded error/status pages, in the order shown in the admin form. */
const BRAND_ERROR_KINDS: { key: keyof BrandCopy["errors"]; label: string; code: string }[] = [
  { key: "not-found", label: "未找到", code: "404" },
  { key: "expired", label: "已过期", code: "410" },
  { key: "disabled", label: "已停用", code: "410" },
  { key: "rate-limited", label: "请求过于频繁", code: "429" },
  { key: "error", label: "服务器错误", code: "500" },
];

const BRAND_TEXTAREA =
  "w-full rounded-lg border bg-transparent px-3 py-2 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BrandPagesCard({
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
      title="品牌页面"
      description={
        <>
          访客打开短链时可能遇到的无 JS 页面（404、已过期、密码解锁等）。所有字段均可选——留空则使用默认值。
        </>
      }
      loading={loading}
    >
      {settings && <BrandPagesForm initial={settings} patch={patch} />}
    </SettingsCard>
  );
}

function BrandPagesForm({ initial, patch }: { initial: SettingsDTO; patch: SettingsPatch }) {
  const [brandCopy, setBrandCopy] = useState<BrandCopy>(initial.brandCopy ?? DEFAULT_BRAND_COPY);
  const [safetyInterstitial, setSafetyInterstitial] = useState(initial.safetyInterstitial);
  const [saving, setSaving] = useState(false);

  // Immutable nested updates for the brand-copy object.
  const setErr = (k: keyof BrandCopy["errors"], f: "heading" | "sub", v: string) =>
    setBrandCopy((p) => ({ ...p, errors: { ...p.errors, [k]: { ...p.errors[k], [f]: v } } }));
  const setPw = (f: keyof BrandCopy["password"], v: string) =>
    setBrandCopy((p) => ({ ...p, password: { ...p.password, [f]: v } }));
  const setIt = (f: keyof BrandCopy["interstitial"], v: string) =>
    setBrandCopy((p) => ({ ...p, interstitial: { ...p.interstitial, [f]: v } }));
  const setSup = (f: keyof BrandCopy["support"], v: string) =>
    setBrandCopy((p) => ({ ...p, support: { ...p.support, [f]: v } }));

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      // Re-sync from the server's resolved copy: cleared fields come back as
      // their defaults, so the form snaps back instead of staying blank.
      const u = await patch({ brandCopy, safetyInterstitial });
      setBrandCopy(u.brandCopy);
      setSafetyInterstitial(u.safetyInterstitial);
      toast.success("品牌页面已保存");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="block text-sm font-medium">安全跳转确认页</span>
          <span className="block text-xs text-muted-foreground">
            跳转到目标前先确认“你即将离开前往……”。
          </span>
        </span>
        <Switch checked={safetyInterstitial} onCheckedChange={setSafetyInterstitial} />
      </label>

      <div className="space-y-4 border-t pt-5">
        <p className="text-sm font-medium">状态页</p>
        {BRAND_ERROR_KINDS.map(({ key, label, code }) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                {code}
              </span>
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <Input
              maxLength={120}
              placeholder="标题"
              value={brandCopy.errors[key].heading}
              onChange={(e) => setErr(key, "heading", e.target.value)}
            />
            <textarea
              rows={2}
              maxLength={400}
              placeholder="辅助文案"
              value={brandCopy.errors[key].sub}
              onChange={(e) => setErr(key, "sub", e.target.value)}
              className={BRAND_TEXTAREA}
            />
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t pt-5">
        <p className="text-sm font-medium">密码解锁</p>
        <Input maxLength={120} placeholder="标题" value={brandCopy.password.heading} onChange={(e) => setPw("heading", e.target.value)} />
        <textarea rows={2} maxLength={400} placeholder="辅助文案" value={brandCopy.password.sub} onChange={(e) => setPw("sub", e.target.value)} className={BRAND_TEXTAREA} />
        <div className="grid grid-cols-2 gap-2">
          <Input maxLength={60} placeholder="字段标签" value={brandCopy.password.label} onChange={(e) => setPw("label", e.target.value)} />
          <Input maxLength={60} placeholder="按钮文字" value={brandCopy.password.button} onChange={(e) => setPw("button", e.target.value)} />
        </div>
      </div>

      <div className="space-y-2 border-t pt-5">
        <p className="text-sm font-medium">跳转确认页</p>
        <Input maxLength={120} placeholder="标题" value={brandCopy.interstitial.heading} onChange={(e) => setIt("heading", e.target.value)} />
        <textarea rows={2} maxLength={400} placeholder="辅助文案" value={brandCopy.interstitial.sub} onChange={(e) => setIt("sub", e.target.value)} className={BRAND_TEXTAREA} />
        <div className="grid grid-cols-2 gap-2">
          <Input maxLength={120} placeholder="“即将前往”一行" value={brandCopy.interstitial.leaving} onChange={(e) => setIt("leaving", e.target.value)} />
          <Input maxLength={60} placeholder="继续按钮" value={brandCopy.interstitial.continue} onChange={(e) => setIt("continue", e.target.value)} />
        </div>
      </div>

      <div className="space-y-2 border-t pt-5">
        <p className="text-sm font-medium">通用</p>
        <Input maxLength={60} placeholder="“返回首页”按钮" value={brandCopy.homeCta} onChange={(e) => setBrandCopy((p) => ({ ...p, homeCta: e.target.value }))} />
        <div className="grid grid-cols-2 gap-2">
          <Input maxLength={60} placeholder="支持标签" value={brandCopy.support.label} onChange={(e) => setSup("label", e.target.value)} />
          <Input type="url" maxLength={2048} placeholder="支持链接（可选）" value={brandCopy.support.url} onChange={(e) => setSup("url", e.target.value)} />
        </div>
      </div>

      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        保存
      </Button>
    </form>
  );
}
