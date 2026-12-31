import { t } from "@workspace/ui/lib/language";
import Link from "next/link";

/** Stays in view while the page scrolls. From @calmui/banner-01, in the shadcn directory. */
export function DemoNotice() {
  return (
    <div className="sticky top-0 z-50 flex min-h-10 flex-wrap items-center justify-center gap-x-1 bg-foreground px-3 py-2 text-center text-sm text-background">
      <span>
        {t("This is a demo with made-up sales. Only you see it, and it is deleted later.")}
      </span>
      <Link href="/sign-up" className="underline underline-offset-2">
        {t("Create an account")}
      </Link>
    </div>
  );
}
