"use client";

import { Skeleton } from "@workspace/ui/components/skeleton";
import { t, tl } from "@workspace/ui/lib/language";
import { cn } from "@workspace/ui/lib/utils";
import dynamic from "next/dynamic";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Live } from "./live";
import { LiveCauses, LivePrice, LiveSellers } from "./live-charts";
import { Reveal, Rise, Words } from "./motion";
import { inWords, overview } from "./shop";
import { StartButton } from "./start-button";

/** Loaded apart, because the shapes of all countries are large. */
const CountryMap = dynamic(() => import("@/app/(app)/overview/country-map"), {
  loading: () => <Skeleton className="aspect-3/2 w-full md:aspect-2/1" />,
});

const LiveMap = () => (
  <CountryMap countries={inWords(overview.countries)} previous={overview.previous} />
);

const features: { title: string; text: string; chart: ReactNode }[] = [
  {
    title: "What made profit grow",
    text: "The width of each stream is money. Follow it from what you earned before to what you earn now, and see what price, cost, volume and mix each did.",
    chart: <LiveCauses />,
  },
  {
    title: "Where it happened",
    text: "Go from all sales to one country, one store or one product. Point at a country and its row lights up too.",
    chart: <LiveMap />,
  },
  {
    title: "What sells but keeps little",
    text: "Size is revenue, colour is margin. Large, light areas are the products that sell a lot and earn you little.",
    chart: <LiveSellers />,
  },
  {
    title: "What a new price would do",
    text: "Try it here. Move the price and watch the break-even point: how many sales you can lose before the change costs you money.",
    chart: <LivePrice />,
  },
];

/** The card nearest to the middle of the screen. */
function useNearest() {
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [nearest, setNearest] = useState(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) setNearest(cards.current.indexOf(target as HTMLElement));
        }
      },
      // A line across the middle, so that only one card can be on it.
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const card of cards.current) if (card) observer.observe(card);
    return () => observer.disconnect();
  }, []);
  return { cards, nearest };
}

export function Causes({ signedIn }: { signedIn: boolean }) {
  const { cards, nearest } = useNearest();
  return (
    <section
      id="causes"
      data-section-theme="light"
      className="relative bg-linear-to-b from-[#dbe6e1] to-[#eef2ee] px-5 py-[120px] text-black lg:px-[60px] lg:py-[160px]"
    >
      <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 lg:flex-row lg:items-start lg:gap-[8vw]">
        <div className="flex flex-col gap-10 lg:sticky lg:top-[100px] lg:h-[calc(100svh-160px)] lg:flex-1 lg:justify-between">
          <div className="flex flex-col gap-10">
            <h2 className="max-w-[464px] text-balance text-[36px] leading-none tracking-[-0.03em] sm:text-[46px]">
              <Words>{t("Four questions every shop asks when profit changes")}</Words>
            </h2>
            {/* Says which card is being read. The cards have the same titles. */}
            <div aria-hidden className="hidden flex-col items-start gap-2 lg:flex">
              {features.map(({ title }, index) => (
                <Reveal key={title} delay={0.4 + index * 0.1}>
                  <span
                    className={cn(
                      "flex items-center rounded-2xl px-3 text-[18px] font-medium tracking-[-0.02em] transition-all duration-500",
                      index === nearest
                        ? "h-[42px] translate-x-2 bg-black text-white"
                        : "h-9 bg-black/5 text-black/55",
                    )}
                  >
                    {tl(title)}
                  </span>
                </Reveal>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-[299px] leading-[1.25] font-medium tracking-[-0.02em]">
              {signedIn
                ? t("Your own numbers answer them too.")
                : t("No setup. Mizan opens with two years of made-up sales.")}
            </p>
            <StartButton
              signedIn={signedIn}
              className="bg-black text-white hover:bg-black focus-visible:ring-black/40"
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 lg:flex-[1.15] lg:gap-10">
          {features.map(({ title, text, chart }, index) => (
            <article
              key={tl(title)}
              ref={(card) => {
                cards.current[index] = card;
              }}
            >
              <Rise className="flex flex-col gap-6 rounded-card border border-black/5 bg-white/60 p-6 lg:p-10">
                <h3 className="text-[24px] leading-[1.2] font-medium tracking-[-0.02em]">
                  {tl(title)}
                </h3>
                <Live className="rounded-card bg-card p-4 sm:p-6">{chart}</Live>
                <p className="text-[18px] leading-[1.35] font-medium tracking-[-0.02em] text-black/60">
                  {tl(text)}
                </p>
              </Rise>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
