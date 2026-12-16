import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/Logo";

export function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <BrandMark className="size-12 text-xl" />
      <h1 className="display mt-6 text-5xl">404</h1>
      <p className="mt-2 max-w-sm text-muted-foreground">
        此页面不存在。请检查地址，或返回首页。
      </p>
      <Button asChild className="mt-6">
        <Link to="/">返回首页</Link>
      </Button>
    </div>
  );
}
