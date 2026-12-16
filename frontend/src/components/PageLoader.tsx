import { Skeleton } from "@/components/ui/skeleton";

/** 页面加载骨架屏：模拟标题 + 卡片列表的版式，避免转圈时的布局跳动。 */
export function PageLoader() {
  return (
    <div
      className="mx-auto w-full max-w-4xl space-y-6 py-2"
      role="status"
      aria-label="页面加载中"
      aria-busy="true"
    >
      <span className="sr-only">页面加载中，请稍候…</span>
      <div className="space-y-2" aria-hidden="true">
        <Skeleton className="h-8 w-48 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-lg border bg-card p-4"
          >
            <Skeleton className="size-9 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3.5 w-2/3" />
            </div>
            <Skeleton className="hidden h-9 w-20 shrink-0 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
