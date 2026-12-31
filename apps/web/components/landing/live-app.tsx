"use client";

import {
  ChartBarIncreasingIcon,
  DashboardSquare01Icon,
  FileValidationIcon,
  PauseIcon,
  PlayIcon,
  SlidersHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { DecisionStatus } from "@workspace/contracts";
import { Button } from "@workspace/ui/components/button";
import { useHydratedReducedMotion } from "@workspace/ui/components/charts/use-hydrated-reduced-motion";
import { RecordSection } from "@workspace/ui/components/dashboardblocks/record-detail";
import { formatPercent } from "@workspace/ui/lib/dashboardblocks/format";
import { t, tl } from "@workspace/ui/lib/language";
import { formatMoneyCompact } from "@workspace/ui/lib/money";
import { cn } from "@workspace/ui/lib/utils";
import { m, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DecisionHistory } from "@/app/(app)/decisions/[id]/decision-history";
import { DecisionStages } from "@/app/(app)/decisions/[id]/decision-stages";
import { CausesChart, ProductMovers } from "@/app/(app)/overview/change-charts";
import { ProfitDifference, SellingAndEarning } from "@/app/(app)/profit/profit-charts";
import { QuestionCard } from "@/components/question-card";
import { breakEvenText } from "@/lib/words";
import { PriceCases, PriceChart, PriceSlider, testPrice } from "./live-charts";
import { event, example } from "./live-decision";
import { ease } from "./motion";
import { change, inWords, overview } from "./shop";

const { current, previous } = change;
const percent = (value: number) => formatPercent(value, { maximumFractionDigits: 1 });
const earnedPerUnit = current.profit / current.units / (previous.profit / previous.units);

const pages = {
  overview: {
    title: "Overview",
    icon: DashboardSquare01Icon,
    text: () =>
      t("You earned {profit}, {more} more than the year before.", {
        profit: formatMoneyCompact(current.profit),
        more: formatMoneyCompact(current.profit - previous.profit),
      }),
  },
  profit: {
    title: "Profit change",
    icon: ChartBarIncreasingIcon,
    text: () =>
      t("You sold {units} more, and each unit earned {perUnit} more.", {
        units: percent(current.units / previous.units - 1),
        perUnit: percent(earnedPerUnit - 1),
      }),
  },
  scenarios: {
    title: "Scenarios",
    icon: SlidersHorizontalIcon,
    text: () => t("Try a new price before your customers see it."),
  },
  decisions: {
    title: "Decisions",
    icon: FileValidationIcon,
    text: () => t("Write down what to do, and get a clear yes or no."),
  },
};
type PageName = keyof typeof pages;
const pageNames = Object.keys(pages) as PageName[];

interface View {
  page: PageName;
  price: number;
  status: Exclude<DecisionStatus, "rejected">;
}

/** What the window does by itself, and how long it stays on each step. */
const tour: (Partial<View> & Pick<View, "page"> & { ms: number })[] = [
  { page: "overview", ms: 5000 },
  { page: "profit", ms: 5000 },
  { page: "scenarios", price: 0, ms: 1200 },
  ...[1, 2].map((price) => ({ page: "scenarios" as const, price, ms: 500 })),
  { page: "scenarios", price: 3, ms: 3500 },
  { page: "decisions", status: "draft", ms: 1800 },
  { page: "decisions", status: "proposed", ms: 1800 },
  { page: "decisions", status: "approved", ms: 3500 },
];

const nextStatus = { draft: "proposed", proposed: "approved", approved: "draft" } as const;
const statusButton = {
  draft: "Send for approval",
  proposed: "Approve",
  approved: "Start again",
};
const actionsUntil = {
  draft: ["created"],
  proposed: ["created", "proposed"],
  approved: ["created", "proposed", "approved"],
} as const;

const twoCards = "grid min-h-0 flex-1 gap-4 lg:grid-cols-3";
const mainCard = "grid min-w-0 lg:col-span-2";
/** Left out where there is no room beside the main card. */
const sideCard = "grid min-w-0 max-lg:hidden";

function ScenariosPage({
  price,
  onPriceChange,
}: Pick<View, "price"> & { onPriceChange: (price: number) => void }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const result = testPrice(price);
  return (
    <div className={twoCards}>
      <div className={sideCard}>
        <QuestionCard title={t("A new price")} question={t("Nothing changes in your shop.")}>
          <PriceSlider price={price} onPriceChange={onPriceChange} />
          <PriceCases result={result} hovered={hovered} onHoverChange={setHovered} />
        </QuestionCard>
      </div>
      <div className={mainCard}>
        <QuestionCard title={t("Break-even")} question={breakEvenText(result)}>
          <div className="lg:hidden">
            <PriceSlider price={price} onPriceChange={onPriceChange} />
          </div>
          <PriceChart result={result} hovered={hovered} onHoverChange={setHovered} />
        </QuestionCard>
      </div>
    </div>
  );
}

function DecisionsPage({
  status,
  onStatusChange,
}: Pick<View, "status"> & { onStatusChange: (status: View["status"]) => void }) {
  return (
    <div className={twoCards}>
      <div className={mainCard}>
        <QuestionCard title={tl(example.title)} question={t("From the scenario you just tried.")}>
          <DecisionStages status={status} />
          <RecordSection title={t("Recommendation")}>
            <p className="text-sm">{tl(example.recommendation)}</p>
          </RecordSection>
          <Button
            className="w-fit"
            variant={status === "approved" ? "outline" : "default"}
            onClick={() => onStatusChange(nextStatus[status])}
          >
            {tl(statusButton[status])}
          </Button>
        </QuestionCard>
      </div>
      <div className={sideCard}>
        <QuestionCard title={t("Who said what")} question={t("Every step keeps a name.")}>
          <DecisionHistory
            history={actionsUntil[status].map((action, index) => event(index + 1, action))}
          />
        </QuestionCard>
      </div>
    </div>
  );
}

/** The app in a window. It shows itself around, until a visitor takes over. */
export function LiveApp() {
  const [view, setView] = useState<View>({ page: "overview", price: 3, status: "draft" });
  const [step, setStep] = useState(0);
  const [wanted, setWanted] = useState<boolean>();
  const [inUse, setInUse] = useState(false);
  const box = useRef<HTMLElement>(null);
  const isSeen = useInView(box, { amount: 0.3 });
  const reducedMotion = useHydratedReducedMotion();
  const plays = wanted ?? !reducedMotion;

  useEffect(() => {
    if (!plays || inUse || !isSeen) return;
    const timer = setTimeout(() => {
      const next = (step + 1) % tour.length;
      const { ms, ...change } = tour[next] ?? { page: "overview", ms: 0 };
      setStep(next);
      setView((view) => ({ ...view, ...change }));
    }, tour[step]?.ms);
    return () => clearTimeout(timer);
  }, [plays, inUse, isSeen, step]);

  const open = (page: PageName) => {
    setView((view) => ({ ...view, page }));
    setStep(tour.findIndex((step) => step.page === page));
  };
  const { title, text } = pages[view.page];

  return (
    <section
      ref={box}
      aria-label={t("Mizan, with an example shop")}
      className="dark overflow-hidden rounded-card bg-background text-foreground shadow-2xl ring-1 shadow-black/30 ring-black/10"
    >
      <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center border-b bg-sidebar px-4">
        <div aria-hidden className="flex gap-2">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <p className="text-sm font-medium text-muted-foreground">Mizan</p>
        <Button
          variant="ghost"
          size="icon-sm"
          className="justify-self-end"
          aria-label={plays ? t("Stop the tour") : t("Play the tour")}
          onClick={() => setWanted(!plays)}
        >
          <HugeiconsIcon icon={plays ? PauseIcon : PlayIcon} aria-hidden />
        </Button>
      </div>
      <div
        className="flex h-[785px] flex-col sm:h-[calc(--theme(--spacing-chart)+20rem)] sm:flex-row"
        onPointerDownCapture={() => setInUse(true)}
        onPointerLeave={({ pointerType }) => pointerType === "mouse" && setInUse(false)}
        onFocusCapture={() => setInUse(true)}
        onBlurCapture={({ currentTarget, relatedTarget }) => {
          if (!currentTarget.contains(relatedTarget)) setInUse(false);
        }}
      >
        <div className="shrink-0 bg-sidebar p-2 text-sidebar-foreground max-sm:border-b sm:w-14 sm:border-e xl:w-44">
          <nav aria-label={t("Pages of the example")} className="flex gap-1 sm:flex-col">
            {pageNames.map((name) => {
              const isOpen = name === view.page;
              return (
                <Button
                  key={name}
                  variant={isOpen ? "secondary" : "ghost"}
                  aria-current={isOpen ? "page" : undefined}
                  className="justify-start max-sm:flex-auto max-sm:justify-center sm:max-xl:px-2.5"
                  onClick={() => open(name)}
                >
                  <HugeiconsIcon icon={pages[name].icon} data-icon="inline-start" aria-hidden />
                  <span className={cn("sm:max-xl:sr-only", !isOpen && "max-sm:sr-only")}>
                    {tl(pages[name].title)}
                  </span>
                </Button>
              );
            })}
          </nav>
        </div>
        <m.div
          key={view.page}
          className="flex min-w-0 flex-1 flex-col gap-4 overflow-hidden p-3 sm:p-5"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease }}
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-xl font-semibold tracking-tight">{tl(title)}</h2>
            <p className="text-sm text-muted-foreground">{text()}</p>
          </div>
          {view.page === "overview" && (
            <div className={twoCards}>
              <div className={mainCard}>
                <QuestionCard
                  title={t("What changed profit")}
                  question={t("Is it prices, costs or volume?")}
                  action={
                    <Button variant="outline" size="sm" onClick={() => open("profit")}>
                      {t("See the causes")}
                    </Button>
                  }
                >
                  <CausesChart {...change} />
                </QuestionCard>
              </div>
              <div className={sideCard}>
                <ProductMovers {...overview} movers={inWords(overview.movers)} />
              </div>
            </div>
          )}
          {view.page === "profit" && (
            <div className={twoCards}>
              <div className={mainCard}>
                <SellingAndEarning {...change} />
              </div>
              <div className={sideCard}>
                <ProfitDifference {...overview} />
              </div>
            </div>
          )}
          {view.page === "scenarios" && (
            <ScenariosPage
              price={view.price}
              onPriceChange={(price) => setView({ ...view, price })}
            />
          )}
          {view.page === "decisions" && (
            <DecisionsPage
              status={view.status}
              onStatusChange={(status) => setView({ ...view, status })}
            />
          )}
        </m.div>
      </div>
    </section>
  );
}
