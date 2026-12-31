import { Brand } from "@workspace/app/components/brand";
import { LanguageChoice } from "@workspace/app/components/language-choice";
import { PageScroll } from "@workspace/app/components/page-scroll";
import { loadLanguage } from "@workspace/app/lib/language";
import { t, tl } from "@workspace/ui/lib/language";
import { cn } from "@workspace/ui/lib/utils";

/** An example of what Mizan explains: how last month's profit became this month's. */
const steps = [
  { label: "May", from: 0, to: 52, color: "bg-primary" },
  { label: "Prices", from: 52, to: 74, color: "bg-emerald-500" },
  { label: "Volume", from: 74, to: 88, color: "bg-emerald-500" },
  { label: "Costs", from: 66, to: 88, color: "bg-red-500" },
  { label: "Returns", from: 60, to: 66, color: "bg-red-500" },
  { label: "June", from: 0, to: 60, color: "bg-primary" },
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  await loadLanguage();
  return (
    <PageScroll className="md:h-svh print:h-auto">
      <div className="grid min-h-svh lg:grid-cols-2">
        <main className="flex flex-col gap-4 p-6 md:p-10">
          <div className="flex items-center justify-between">
            <Brand />
            <LanguageChoice />
          </div>
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-xs">{children}</div>
          </div>
        </main>
        <aside className="hidden flex-col justify-center gap-12 bg-muted p-16 lg:flex">
          <div className="flex h-72 gap-3" aria-hidden>
            {steps.map(({ label, from, to, color }) => (
              <div key={label} className="flex flex-1 flex-col gap-3">
                <div className="relative flex-1">
                  <div
                    className={cn("absolute inset-x-0 rounded-md", color)}
                    style={{ bottom: `${from}%`, height: `${to - from}%` }}
                  />
                </div>
                <span className="text-center text-xs text-muted-foreground">{tl(label)}</span>
              </div>
            ))}
          </div>
          <p className="max-w-md text-2xl font-medium text-balance">
            {t("See why profit changed, and which decision is worth the most.")}
          </p>
        </aside>
      </div>
    </PageScroll>
  );
}
