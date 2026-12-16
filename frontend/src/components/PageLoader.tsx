import { Loader2 } from "lucide-react";

export function PageLoader() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="加载中"
    >
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
