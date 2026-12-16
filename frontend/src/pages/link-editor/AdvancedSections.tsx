import { Check, Globe, Link2, Megaphone, Monitor, Plus, Share2, Smartphone, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { isHttpUrl, UTM_KEYS } from "@/lib/linkForm";
import type { PreviewMode } from "@shared/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppleLogo, AndroidLogo } from "@/components/icons";
import { Collapsible } from "@/components/link-editor/Collapsible";
import { DestinationPreview } from "@/components/link-editor/DestinationPreview";
import type { LinkEditorForm } from "./useLinkEditorForm";

/** The progressive-disclosure advanced sections (UTM tracking, device routing,
 *  social preview) — collapsed behind a single "Add …" button on create. */
export function AdvancedSections({ form }: { form: LinkEditorForm }) {
  const {
    showAdvanced,
    setShowAdvanced,
    utmCount,
    destValid,
    utm,
    setUtmField,
    deepCount,
    iosUrl,
    setIosUrl,
    androidUrl,
    setAndroidUrl,
    desktopUrl,
    setDesktopUrl,
    geoRules,
    setGeoRules,
    previewMode,
    setPreviewMode,
    destMeta,
    destLoading,
    previewDomain,
    genDataUrl,
    shortHost,
    ogTitle,
    setOgTitle,
    ogDescription,
    setOgDescription,
    ogSource,
    setOgSource,
    canvasRef,
    ogImage,
    setOgImage,
    pickOgImage,
    config,
  } = form;

  return (
    <div className="order-last space-y-4 lg:order-none lg:col-start-1 lg:row-start-2">
      {showAdvanced ? (
        <>
          {/* Campaign tracking (UTM) */}
          <Collapsible
            icon={Megaphone}
            title="活动追踪（UTM）"
            summary={
              utmCount > 0
                ? `已设置 ${utmCount} 个参数`
                : "为流量打标，便于统计工具归因"
            }
            defaultOpen={utmCount > 0}
          >
            {!destValid && (
              <p className="text-[11px] text-muted-foreground">请先在上方输入有效链接。</p>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {UTM_KEYS.map((k) => (
                <div key={k} className="space-y-1">
                  <Label htmlFor={`utm_${k}`} className="text-[11px] text-muted-foreground">
                    utm_{k}
                  </Label>
                  <Input
                    id={`utm_${k}`}
                    disabled={!destValid}
                    placeholder={
                      k === "source"
                        ? "newsletter"
                        : k === "medium"
                          ? "email"
                          : k === "campaign"
                            ? "spring_sale"
                            : ""
                    }
                    value={utm[k]}
                    onChange={(e) => setUtmField(k, e.target.value)}
                    className="h-9"
                  />
                </div>
              ))}
            </div>
          </Collapsible>

          {/* Device targeting (deep links) */}
          <Collapsible
            icon={Smartphone}
            title="设备定向"
            summary={
              deepCount > 0
                ? `已路由 ${deepCount} 个平台`
                : "移动端打开应用，桌面端打开网页"
            }
            defaultOpen={deepCount > 0}
          >
            {(
              [
                {
                  label: "iOS",
                  sub: "iPhone & iPad",
                  Icon: AppleLogo,
                  chip: "bg-foreground/5 text-foreground",
                  value: iosUrl,
                  set: setIosUrl,
                  ph: "https://apps.apple.com/app/…",
                },
                {
                  label: "Android",
                  sub: "手机与平板",
                  Icon: AndroidLogo,
                  chip: "bg-emerald-500/10 text-emerald-600",
                  value: androidUrl,
                  set: setAndroidUrl,
                  ph: "https://play.google.com/store/apps/…",
                },
                {
                  label: "桌面端",
                  sub: "Windows · macOS · Linux",
                  Icon: Monitor,
                  chip: "bg-sky-500/10 text-sky-600",
                  value: desktopUrl,
                  set: setDesktopUrl,
                  ph: "https://example.com/desktop",
                },
              ] as const
            ).map((p) => {
              const routed = Boolean(p.value.trim());
              return (
                <div
                  key={p.label}
                  className={cn(
                    "rounded-xl border bg-background p-3 transition-colors",
                    routed && "border-foreground/15 ring-1 ring-foreground/5",
                  )}
                >
                  <div className="mb-2 flex items-center gap-2.5">
                    <span className={cn("flex size-8 items-center justify-center rounded-lg", p.chip)}>
                      <p.Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="text-sm font-medium">{p.label}</div>
                      <div className="text-[11px] text-muted-foreground">{p.sub}</div>
                    </div>
                    {routed ? (
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600">
                        <Check className="size-3" /> 已路由
                      </span>
                    ) : (
                      <span className="shrink-0 text-[10px] text-muted-foreground">使用默认值</span>
                    )}
                  </div>
                  <Input
                    type="url"
                    placeholder={p.ph}
                    value={p.value}
                    onChange={(e) => p.set(e.target.value)}
                    className="h-9"
                    aria-label={`${p.label}深链地址`}
                    aria-invalid={Boolean(p.value.trim() && !isHttpUrl(p.value))}
                  />
                  {p.value.trim() && !isHttpUrl(p.value) && (
                    <p className="mt-1.5 text-[11px] text-red-600">
                      必须是有效的 http(s) 链接。
                    </p>
                  )}
                </div>
              );
            })}
            <div className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
              <Link2 className="mt-0.5 size-3.5 shrink-0" />
              <span>
                其他所有访客（以及留空的平台）将前往上方的目标链接。
              </span>
            </div>
          </Collapsible>

          {/* Country routing */}
          <Collapsible
            icon={Globe}
            title="国家/地区路由"
            summary={
              geoRules.length > 0
                ? `已路由 ${geoRules.length} 个国家/地区`
                : "按国家/地区将访客发送到不同链接"
            }
            defaultOpen={geoRules.length > 0}
          >
            <div className="space-y-2">
              {geoRules.map((rule, i) => {
                const badUrl = Boolean(rule.url.trim() && !isHttpUrl(rule.url));
                return (
                  <div key={i} className="flex items-start gap-2">
                    <Input
                      value={rule.country}
                      onChange={(e) =>
                        setGeoRules(
                          geoRules.map((r, j) =>
                            j === i
                              ? { ...r, country: e.target.value.toUpperCase().slice(0, 2) }
                              : r,
                          ),
                        )
                      }
                      placeholder="TH"
                      maxLength={2}
                      className="h-9 w-16 uppercase"
                      aria-label={`规则 ${i + 1} 的国家代码`}
                    />
                    <div className="min-w-0 flex-1">
                      <Input
                        type="url"
                        value={rule.url}
                        onChange={(e) =>
                          setGeoRules(
                            geoRules.map((r, j) => (j === i ? { ...r, url: e.target.value } : r)),
                          )
                        }
                        placeholder="https://example.com/th"
                        className="h-9"
                        aria-label={`规则 ${i + 1} 的目标链接`}
                        aria-invalid={badUrl}
                      />
                      {badUrl && (
                        <p className="mt-1 text-[11px] text-red-600">必须是有效的 http(s) 链接。</p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-9 shrink-0 text-muted-foreground"
                      onClick={() => setGeoRules(geoRules.filter((_, j) => j !== i))}
                      aria-label={`移除规则 ${i + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
              {geoRules.length < 20 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setGeoRules([...geoRules, { country: "", url: "" }])}
                >
                  <Plus className="size-4" /> 添加国家/地区
                </Button>
              )}
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
              <Globe className="mt-0.5 size-3.5 shrink-0" />
              <span>
                使用 2 字母国家代码（ISO-3166，例如 TH、US、JP）。匹配的国家优先于设备路由；其他访客使用上方的目标。
              </span>
            </div>
          </Collapsible>

          {/* Social preview */}
          <Collapsible
            icon={Share2}
            title="社交分享预览"
            summary={
              previewMode === "off"
                ? "无卡片 — 以普通链接分享"
                : previewMode === "destination"
                  ? "取自目标页面"
                  : "自定义品牌卡片"
            }
            defaultOpen={previewMode !== "off"}
          >
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {(
                [
                  ["off", "关闭"],
                  ["destination", "来源页面"],
                  ["custom", "自定义"],
                ] as [PreviewMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewMode(m)}
                  className={
                    previewMode === m
                      ? "flex-1 rounded-md bg-card px-2.5 py-1.5 text-xs font-medium shadow-sm"
                      : "flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground"
                  }
                >
                  {label}
                </button>
              ))}
            </div>

            {previewMode === "destination" && (
              <div className="space-y-2">
                <DestinationPreview
                  meta={destMeta}
                  loading={destLoading}
                  fallbackDomain={previewDomain}
                  fallbackImage={genDataUrl}
                />
                <p className="text-[11px] text-muted-foreground">
                  {destMeta && !destMeta.image ? (
                    <>
                      <span className="font-medium">{previewDomain}</span> 没有图片——我们将改用你的品牌卡片，并以{" "}
                      <span className="font-medium">{shortHost}</span> 分享。
                    </>
                  ) : (
                    <>
                      已自动取自 <span className="font-medium">{previewDomain}</span>，但以 <span className="font-medium">{shortHost}</span> 分享——卡片上仍保留你的品牌。
                    </>
                  )}
                </p>
              </div>
            )}

            {previewMode === "custom" && (
              <div className="space-y-3">
                <Input
                  placeholder="预览标题"
                  value={ogTitle}
                  onChange={(e) => setOgTitle(e.target.value)}
                  maxLength={120}
                />
                <textarea
                  placeholder="预览描述"
                  value={ogDescription}
                  onChange={(e) => setOgDescription(e.target.value)}
                  rows={2}
                  maxLength={300}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex gap-1 rounded-lg bg-muted p-1">
                  {(["generate", "upload"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setOgSource(s)}
                      className={cn(
                        "flex-1 rounded-md px-2.5 py-1 text-xs font-medium capitalize",
                        ogSource === s ? "bg-card shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {s === "generate" ? "生成图片" : "上传图片"}
                    </button>
                  ))}
                </div>
                {ogSource === "generate" ? (
                  <canvas ref={canvasRef} className="aspect-[1.91/1] w-full rounded-lg border" />
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <label className="cursor-pointer rounded-lg border bg-background px-3 py-1.5 text-sm font-medium hover:bg-accent">
                        {ogImage ? "更换图片" : "上传图片"}
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => void pickOgImage(e.target.files?.[0])}
                        />
                      </label>
                      {ogImage && (
                        <button
                          type="button"
                          onClick={() => setOgImage("")}
                          className="text-sm text-muted-foreground hover:text-foreground"
                        >
                          移除
                        </button>
                      )}
                    </div>
                    {ogImage ? (
                      <img src={ogImage} alt="" className="aspect-[1.91/1] w-full rounded-lg border object-cover" />
                    ) : (
                      <div className="flex aspect-[1.91/1] w-full items-center justify-center rounded-lg border bg-muted text-xs text-muted-foreground">
                        推荐尺寸 1200×630
                      </div>
                    )}
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {ogSource === "generate" ? (
                    <>
                      已根据 <span className="font-medium">{previewDomain}</span> 自动生成，并带上 {config.ogLabel} 标识——在上方输入可覆盖。
                    </>
                  ) : (
                    <>
                      带上 <span className="font-medium">{config.ogLabel}</span> 标识，并以 <span className="font-medium">{shortHost}</span> 分享。
                    </>
                  )}
                </p>
              </div>
            )}
          </Collapsible>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setShowAdvanced(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed p-3.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <Plus className="size-4" /> 添加 UTM 追踪、设备路由与社交卡片
        </button>
      )}
    </div>
  );
}
