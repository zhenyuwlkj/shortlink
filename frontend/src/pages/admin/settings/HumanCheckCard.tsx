import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import {
  POOL_GAME_TYPES,
  type GameType,
  type VerificationMode,
} from "@shared/captcha";
import type { SettingsDTO } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { SettingsCard } from "./SettingsCard";
import type { SettingsPatch } from "./useSettingsData";

const GAME_LABELS: Record<(typeof POOL_GAME_TYPES)[number], string> = {
  slide: "滑动到缺口",
  "drag-target": "拖到目标",
  "tap-match": "点击图形",
  rotate: "旋转箭头",
  connect: "连接配对",
  "sort-3": "按大小排序",
  "path-trace": "描出路径",
};

export function HumanCheckCard({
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
      title="真人验证（登录与注册）"
      description={
        <>
          以工作量证明为后盾的互动游戏验证码。所有判定均在服务端完成；令牌为一次性且与操作绑定。
        </>
      }
      loading={loading}
    >
      {settings && <HumanCheckForm initial={settings} patch={patch} />}
    </SettingsCard>
  );
}

function HumanCheckForm({ initial, patch }: { initial: SettingsDTO; patch: SettingsPatch }) {
  const [powDifficulty, setPowDifficulty] = useState(initial.powDifficulty ?? 16);
  const [challengeMode, setChallengeMode] = useState<VerificationMode>(initial.challengeMode ?? "game-only");
  const [captchaGames, setCaptchaGames] = useState<GameType[]>(
    initial.captchaGames?.length ? initial.captchaGames : [...POOL_GAME_TYPES],
  );
  const [captchaMinGames, setCaptchaMinGames] = useState(initial.captchaMinGames ?? 1);
  // No UI input — round-tripped from settings (clamped at save), so it's a const.
  const captchaMaxGames = initial.captchaMaxGames ?? 2;
  const [captchaChallengeTtl, setCaptchaChallengeTtl] = useState(initial.captchaChallengeTtl ?? 120);
  const [captchaTokenTtl, setCaptchaTokenTtl] = useState(initial.captchaTokenTtl ?? 300);
  const [captchaMaxRetries, setCaptchaMaxRetries] = useState(initial.captchaMaxRetries ?? 3);
  const [captchaMaxEvents, setCaptchaMaxEvents] = useState(initial.captchaMaxEvents ?? 300);
  const [captchaRiskMedium, setCaptchaRiskMedium] = useState(initial.captchaRiskMedium ?? 30);
  const [captchaRiskHigh, setCaptchaRiskHigh] = useState(initial.captchaRiskHigh ?? 60);
  const [captchaTolerance, setCaptchaTolerance] = useState<"lenient" | "standard" | "strict">(
    initial.captchaTolerance ?? "lenient",
  );
  const [captchaCreateLimit, setCaptchaCreateLimit] = useState(initial.captchaCreateLimit ?? 10);
  const [captchaVerifyLimit, setCaptchaVerifyLimit] = useState(initial.captchaVerifyLimit ?? 30);
  const [captchaEnforce, setCaptchaEnforce] = useState(initial.captchaEnforce ?? true);
  const [captchaTransportBind, setCaptchaTransportBind] = useState(
    initial.captchaTransportBind ?? true,
  );
  const [captchaReputation, setCaptchaReputation] = useState(
    initial.captchaReputation ?? true,
  );
  const [saving, setSaving] = useState(false);
  const [captchaStats, setCaptchaStats] = useState<Record<string, unknown> | null>(null);

  // Human-check live activity (best-effort; reads existing rows, no writes).
  useEffect(() => {
    api
      .get<Record<string, unknown>>("/admin/captcha-stats")
      .then(setCaptchaStats)
      .catch(() => {});
  }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const minG = Math.min(3, Math.max(1, Math.floor(captchaMinGames) || 1));
      await patch({
        challengeMode,
        powDifficulty: Math.min(26, Math.max(0, Math.floor(powDifficulty) || 0)),
        captchaGames: captchaGames.length ? captchaGames : [...POOL_GAME_TYPES],
        captchaMinGames: minG,
        captchaMaxGames: Math.min(3, Math.max(minG, Math.floor(captchaMaxGames) || minG)),
        captchaChallengeTtl: Math.min(600, Math.max(30, Math.floor(captchaChallengeTtl) || 120)),
        captchaTokenTtl: Math.min(900, Math.max(60, Math.floor(captchaTokenTtl) || 300)),
        captchaMaxRetries: Math.min(10, Math.max(1, Math.floor(captchaMaxRetries) || 3)),
        captchaMaxEvents: Math.min(1000, Math.max(50, Math.floor(captchaMaxEvents) || 300)),
        captchaRiskMedium: Math.min(100, Math.max(1, Math.floor(captchaRiskMedium) || 30)),
        captchaRiskHigh: Math.min(100, Math.max(1, Math.floor(captchaRiskHigh) || 60)),
        captchaTolerance,
        captchaCreateLimit: Math.max(0, Math.floor(captchaCreateLimit) || 0),
        captchaVerifyLimit: Math.max(0, Math.floor(captchaVerifyLimit) || 0),
        captchaEnforce,
        captchaTransportBind,
        captchaReputation,
      });
      toast.success("真人验证设置已保存");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "更新失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
        <div>
          <p className="text-sm font-medium">强制风险拦截</p>
          <p className="text-xs text-muted-foreground">
            关闭 = 影子模式：高风险尝试只记录但仍放行。先观察下方动态，再开启。游戏验证始终必需。
          </p>
        </div>
        <Switch
          checked={captchaEnforce}
          onCheckedChange={setCaptchaEnforce}
          aria-label="强制风险拦截"
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
        <div>
          <p className="text-sm font-medium">TLS 传输绑定</p>
          <p className="text-xs text-muted-foreground">
            当连接的 TLS 指纹（来自 Cloudflare 边缘）在挑战与兑换之间发生变化，或浏览器 UA 使用过时的 TLS 版本时，增加一个小的、有上限的风险信号。仅为软信号——绝不拦截真实重连。没有 Cloudflare 在前方时不生效。
          </p>
        </div>
        <Switch
          checked={captchaTransportBind}
          onCheckedChange={setCaptchaTransportBind}
          aria-label="TLS 传输绑定"
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3">
        <div>
          <p className="text-sm font-medium">滥用信誉</p>
          <p className="text-xs text-muted-foreground">
            同一 IP（以及弱相关的同一网络）近期失败的验证会增加一个小的、有上限的风险，使反复尝试的机器人更早被拦截——叠加在其已升级的工作量证明之上。真实访客没有失败记录，因此得分为零。关闭后不生效。
          </p>
        </div>
        <Switch
          checked={captchaReputation}
          onCheckedChange={setCaptchaReputation}
          aria-label="滥用信誉"
        />
      </div>

      {captchaStats && (
        <div className="rounded-lg border bg-background p-3 text-xs">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-medium">实时动态</span>
            <span className="text-muted-foreground">{String(captchaStats.window)}</span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {[
              ["total", "总计"],
              ["done", "已通过"],
              ["locked", "已锁定"],
              ["wouldBlockAtThreshold", "≥ 拦截风险"],
              ["avgRisk", "平均风险"],
              ["maxRisk", "最高风险"],
            ].map(([k, label]) => (
              <div key={k} className="rounded-md bg-muted/40 p-2 text-center">
                <div className="text-base font-semibold tabular-nums">
                  {String((captchaStats[k] as number | string) ?? 0)}
                </div>
                <div className="text-[10px] text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            {captchaStats.enforcing
              ? "强制模式：达到或超过拦截风险的尝试将被拒绝。"
              : "影子模式：不拦截任何尝试——“≥ 拦截风险”是强制模式下本会拒绝的数量。"}
          </p>
          {captchaStats.deception ? (
            <div className="mt-2 border-t pt-2">
              <div className="mb-1 text-[10px] font-medium text-muted-foreground">
                欺骗陷阱（诱饵 / 假绕过 / 伪造令牌）
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
                {Object.entries(captchaStats.deception as Record<string, number>).map(
                  ([k, v]) => (
                    <span key={k} className="tabular-nums">
                      <span className="text-muted-foreground">{k}:</span>{" "}
                      <span className="font-semibold">{v}</span>
                    </span>
                  ),
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="hcMode">模式</Label>
        <select
          id="hcMode"
          value={challengeMode}
          onChange={(e) => setChallengeMode(e.target.value as VerificationMode)}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="game-only">游戏——所有人都要玩（无静默放行）</option>
          <option value="invisible">
            无感——静默检查；仅在不确定时出现简单游戏
          </option>
          <option value="disabled">已停用</option>
        </select>
        <p className="text-[11px] text-muted-foreground">
          游戏模式下没有静默放行——风险只会让重试更难，绝不会跳过游戏。
        </p>
      </div>

      <div className="space-y-1.5">
        <Label>启用的验证游戏</Label>
        <div className="grid gap-2 sm:grid-cols-2">
          {POOL_GAME_TYPES.map((g) => {
            const checked = captchaGames.includes(g);
            return (
              <label
                key={g}
                className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(v) =>
                    setCaptchaGames((prev) =>
                      v
                        ? [...prev, g]
                        : prev.length > 1
                          ? prev.filter((x) => x !== g)
                          : prev,
                    )
                  }
                />
                {GAME_LABELS[g]}
              </label>
            );
          })}
        </div>
        <p className="text-[11px] text-muted-foreground">
          每次挑战从此池中随机选取（至少保留一个开启）；重试时总会换一个游戏。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="powBits">工作量证明难度（比特）</Label>
          <Input
            id="powBits"
            type="number"
            min={0}
            max={26}
            value={powDifficulty}
            onChange={(e) => setPowDifficulty(Number(e.target.value))}
          />
          <p className="text-[11px] text-muted-foreground">
            每次尝试的静默 CPU 成本，在 Web Worker 中求解（16 时约数十毫秒）。每 +1 成本翻倍；失败会自动升级。推荐 14–18；0 表示关闭该层。
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcTolerance">触摸容差</Label>
          <select
            id="hcTolerance"
            value={captchaTolerance}
            onChange={(e) =>
              setCaptchaTolerance(e.target.value as "lenient" | "standard" | "strict")
            }
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="lenient">宽松——最包容（默认）</option>
            <option value="standard">标准</option>
            <option value="strict">严格</option>
          </select>
          <p className="text-[11px] text-muted-foreground">
            对手抖的几何容忍程度。宽松模式可最大限度减少误拒。
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcChTtl">挑战有效期（秒）</Label>
          <Input
            id="hcChTtl"
            type="number"
            min={30}
            max={600}
            value={captchaChallengeTtl}
            onChange={(e) => setCaptchaChallengeTtl(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcTokTtl">令牌有效期（秒）</Label>
          <Input
            id="hcTokTtl"
            type="number"
            min={60}
            max={900}
            value={captchaTokenTtl}
            onChange={(e) => setCaptchaTokenTtl(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcRetries">每个游戏的重试次数</Label>
          <Input
            id="hcRetries"
            type="number"
            min={1}
            max={10}
            value={captchaMaxRetries}
            onChange={(e) => setCaptchaMaxRetries(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcEvents">最大交互事件数</Label>
          <Input
            id="hcEvents"
            type="number"
            min={50}
            max={1000}
            value={captchaMaxEvents}
            onChange={(e) => setCaptchaMaxEvents(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcRiskMed">风险：达到此分数起记录</Label>
          <Input
            id="hcRiskMed"
            type="number"
            min={1}
            max={100}
            value={captchaRiskMedium}
            onChange={(e) => setCaptchaRiskMedium(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcRiskHigh">风险：达到此分数起拒绝</Label>
          <Input
            id="hcRiskHigh"
            type="number"
            min={1}
            max={100}
            value={captchaRiskHigh}
            onChange={(e) => setCaptchaRiskHigh(Number(e.target.value))}
          />
          <p className="text-[11px] text-muted-foreground">
            各信号已加权，任何单一信号都不会独自达到此分数。
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcMinG">每次验证的游戏数</Label>
          <Input
            id="hcMinG"
            type="number"
            min={1}
            max={3}
            value={captchaMinGames}
            onChange={(e) => setCaptchaMinGames(Number(e.target.value))}
          />
          <p className="text-[11px] text-muted-foreground">
            所有人要玩几个小游戏（1 = 一个游戏）。
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcCreate">每 IP 每分钟挑战数</Label>
          <Input
            id="hcCreate"
            type="number"
            min={0}
            value={captchaCreateLimit}
            onChange={(e) => setCaptchaCreateLimit(Number(e.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hcVerify">每 IP 每分钟验证数</Label>
          <Input
            id="hcVerify"
            type="number"
            min={0}
            value={captchaVerifyLimit}
            onChange={(e) => setCaptchaVerifyLimit(Number(e.target.value))}
          />
        </div>
      </div>

      <Button type="submit" disabled={saving}>
        {saving && <Loader2 className="animate-spin" />}
        保存
      </Button>
    </form>
  );
}
