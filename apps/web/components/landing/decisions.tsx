"use client";

import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@workspace/ui/lib/utils";
import { AnimatePresence, m } from "motion/react";
import Image from "next/image";
import { useId, useState } from "react";
import { ease, Reveal } from "./motion";
import approve from "./pictures/approve.webp";
import history from "./pictures/history.webp";
import write from "./pictures/write.webp";

const steps = [
  {
    title: "Write it, or let AI draft it",
    text: "Say what to do, why, and what could go wrong. The AI can write the first draft. It only sees the numbers of this decision, and you change every word you want.",
    picture: write,
    alt: "A decision being written: raise prices by 3 percent, with the reasons and the risks.",
  },
  {
    title: "Get a clear yes or no",
    text: "An owner or admin reads the numbers and the reasons, then approves or rejects. An approved decision can no longer change.",
    picture: approve,
    alt: "The same decision waiting for approval, with the buttons Approve and Reject.",
  },
  {
    title: "Remember who said what",
    text: "Every step stays in the history with a name on it. Take the decision to your next meeting as a PDF.",
    picture: history,
    alt: "The history of the decision: who started it, changed it, sent it and approved it.",
  },
];

export function Decisions() {
  const [open, setOpen] = useState(0);
  const id = useId();
  return (
    <section
      id="decisions"
      data-section-theme="dark"
      className="relative z-[2] -mt-6 flex flex-col items-center gap-10 overflow-hidden rounded-4xl bg-ink-deep px-4 py-[100px] text-white sm:gap-[60px] lg:-mt-10 lg:rounded-5xl lg:px-[60px] lg:py-[130px]"
    >
      <div className="flex w-full max-w-[720px] flex-col items-start gap-6 lg:flex-row lg:gap-[60px]">
        <Reveal className="inline-flex h-9 shrink-0 items-center rounded-xl bg-white/10 px-3 text-sm font-medium">
          Decisions
        </Reveal>
        <Reveal>
          <h2 className="text-[26px] leading-[1.15] font-medium tracking-[-0.02em] text-white/60 sm:text-[32px]">
            <span className="text-white">A chart is not a decision. </span>
            Write down what you will do and why, and let the right person approve it.
          </h2>
        </Reveal>
      </div>

      <Reveal className="grid w-full max-w-[1320px] items-center gap-8 rounded-3xl bg-ink p-4 sm:p-10 lg:grid-cols-[360px_1fr] lg:gap-[80px] lg:p-[60px]">
        <div className="flex flex-col gap-2">
          {steps.map(({ title, text }, index) => {
            const isOpen = index === open;
            return (
              <div key={title} className="rounded-xl bg-white/5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${id}-${index}`}
                  onClick={() => setOpen(index)}
                  className="flex w-full items-center justify-between gap-5 rounded-xl px-6 py-5 text-start text-[20px] leading-[1.15] font-medium tracking-[-0.03em] outline-none focus-visible:ring-3 focus-visible:ring-white/50"
                >
                  {title}
                  <span
                    aria-hidden
                    className={cn(
                      "flex h-[22px] w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 transition-transform duration-300",
                      isOpen && "rotate-180",
                    )}
                  >
                    <HugeiconsIcon icon={ArrowDown01Icon} size={14} strokeWidth={2.5} />
                  </span>
                </button>
                <div id={`${id}-${index}`}>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <m.p
                        className="overflow-hidden px-6 leading-[1.4] font-medium text-white/65"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease }}
                      >
                        <span className="block pb-6">{text}</span>
                      </m.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
        {/* All of them, one on the other, so that the next is there before it is asked for. */}
        <div className="relative aspect-[1/1.02] w-full overflow-hidden rounded-2xl bg-[#0a0a0a] lg:aspect-auto lg:h-[560px]">
          {steps.map(({ picture, alt }, index) => (
            <Image
              key={alt}
              src={picture}
              alt={alt}
              aria-hidden={index !== open}
              fill
              sizes="(min-width: 1024px) 700px, 100vw"
              className={cn(
                "object-cover object-left-top p-2 transition-opacity duration-500",
                index !== open && "opacity-0",
              )}
            />
          ))}
        </div>
      </Reveal>
    </section>
  );
}
