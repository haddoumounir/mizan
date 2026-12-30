"use client";

import { cn } from "@workspace/ui/lib/utils";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "./motion";
import causes from "./pictures/causes.webp";
import country from "./pictures/country.webp";
import scenario from "./pictures/scenario.webp";
import sellers from "./pictures/sellers.webp";
import { StartButton } from "./start-button";

const features: { title: string; text: string; picture: StaticImageData; alt: string }[] = [
  {
    title: "What took the profit away",
    text: "The width of each stream is money. Follow it from what you earned before to what you earn now, and see what price, cost, volume and mix each did.",
    picture: causes,
    alt: "A flow chart from the profit before to the profit now, with price and unit cost as the largest losses.",
  },
  {
    title: "Where it happened",
    text: "Go from all sales to one country, one store or one product. Point at a list and its place on the chart lights up.",
    picture: country,
    alt: "A map of profit by country, with France down 45 percent.",
  },
  {
    title: "What sells but keeps little",
    text: "Size is revenue, colour is margin. Large, light areas are the products that sell a lot and earn you little.",
    picture: sellers,
    alt: "Best sellers drawn as areas: larger is more revenue, darker is a higher margin.",
  },
  {
    title: "What a new price would do",
    text: "Move the price and see the break-even point: how many sales you can lose before the change costs you money.",
    picture: scenario,
    alt: "A test of a 3 percent higher price: profit grows unless units fall by more than 6.5 percent.",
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
      data-section-theme="dark"
      className="relative bg-ink bg-[radial-gradient(60%_30%_at_0%_45%,#7c5a1c,transparent),radial-gradient(70%_30%_at_25%_0%,#4d3f22,transparent),radial-gradient(70%_40%_at_100%_70%,#12332a,transparent)] px-5 py-[120px] text-white lg:px-[60px] lg:py-[160px]"
    >
      <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-10 lg:flex-row lg:items-start lg:gap-[8vw]">
        <div className="flex flex-col gap-10 lg:sticky lg:top-[100px] lg:h-[calc(100svh-160px)] lg:flex-1 lg:justify-between">
          <div className="flex flex-col gap-10">
            <Reveal>
              <h2 className="max-w-[464px] text-balance text-[36px] leading-none tracking-[-0.03em] sm:text-[46px]">
                Four questions every shop asks when profit falls
              </h2>
            </Reveal>
            {/* Says which card is being read. The cards have the same titles. */}
            <div aria-hidden className="hidden flex-col items-start gap-2 lg:flex">
              {features.map(({ title }, index) => (
                <span
                  key={title}
                  className={cn(
                    "flex items-center rounded-2xl px-3 text-[18px] font-medium tracking-[-0.02em] transition-all duration-300",
                    index === nearest ? "h-[42px] bg-black/45" : "h-9 bg-black/20 text-white/50",
                  )}
                >
                  {title}
                </span>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-[299px] leading-[1.25] font-medium tracking-[-0.02em]">
              {signedIn
                ? "Your own numbers answer them too."
                : "No setup. The demo opens with a shop that is already losing money."}
            </p>
            <StartButton signedIn={signedIn} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 lg:flex-[1.15] lg:gap-10">
          {features.map(({ title, text, picture, alt }, index) => (
            <article
              key={title}
              ref={(card) => {
                cards.current[index] = card;
              }}
            >
              <Reveal className="flex flex-col gap-6 rounded-card border border-white/10 bg-black/20 p-6 lg:p-10">
                <h3 className="text-[24px] leading-[1.2] font-medium tracking-[-0.02em]">
                  {title}
                </h3>
                <Image
                  src={picture}
                  alt={alt}
                  sizes="(min-width: 1024px) 620px, 100vw"
                  className="max-h-[540px] w-full rounded-2xl bg-[#171717] object-contain"
                />
                <p className="text-[18px] leading-[1.35] font-medium tracking-[-0.02em] text-white/65">
                  {text}
                </p>
              </Reveal>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
