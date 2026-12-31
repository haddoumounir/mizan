"use client";

import { PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { t, tl, tr } from "@workspace/ui/lib/language";
import { AnimatePresence, m } from "motion/react";
import { useId, useState } from "react";
import { Footer } from "./footer";
import { Reveal } from "./motion";

const questions = [
  {
    question: "Who is Mizan for?",
    answer:
      "People who run shops or retail chains, and the analysts who help them. You need sales data with prices and costs, not a data team.",
  },
  {
    question: "What do I need to start?",
    answer:
      "Nothing, to try it: Mizan opens with two years of made-up sales. For your own company, a CSV file with one row per order line, up to 100,000 rows.",
  },
  {
    question: "How does it know why profit changed?",
    answer:
      "It compares your period with the same number of days before, and splits the difference into price, cost, volume, mix, new and dropped products. The parts always add up to the total.",
  },
  {
    question: "Does AI make the decision?",
    answer:
      "No. The numbers are calculated, not guessed. AI can only write the first draft of a decision, from the numbers on that page. A person approves it.",
  },
  {
    question: "Who can see my company's data?",
    answer:
      "Only the people you invite. The database itself keeps companies apart, and even a site admin cannot open a company's data. You can also turn on two-factor sign-in.",
  },
];

/** More than one can be open, so that opening one never moves the one you pressed. */
function Question({ question, answer }: (typeof questions)[number]) {
  const [open, setOpen] = useState(question === questions[0]?.question);
  const id = useId();
  return (
    <div className="overflow-hidden rounded-card bg-black/5">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-4 rounded-card px-7 py-6 text-start text-[18px] leading-[1.2] font-medium tracking-[-0.02em] outline-none focus-visible:ring-3 focus-visible:ring-black/40 focus-visible:ring-inset"
        >
          {tl(question)}
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black/10 text-black/60"
          >
            <m.span
              className="flex"
              initial={false}
              animate={{ rotate: open ? 45 : 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
            >
              <HugeiconsIcon icon={PlusSignIcon} size={14} strokeWidth={2.5} />
            </m.span>
          </span>
        </button>
      </h3>
      <div id={id}>
        <AnimatePresence initial={false}>
          {open && (
            <m.p
              className="overflow-hidden px-7 leading-[1.45] font-medium text-black/65"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                height: { type: "spring", stiffness: 280, damping: 26, restDelta: 0.5 },
                opacity: { duration: 0.2 },
              }}
            >
              <span className="block pb-6">{tl(answer)}</span>
            </m.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function Questions({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      id="questions"
      data-section-theme="light"
      className="relative z-[4] -mt-6 flex flex-col items-center gap-[100px] overflow-hidden rounded-t-card bg-paper px-3 pt-[100px] pb-3 text-black lg:-mt-10 lg:gap-[140px] lg:pt-[140px]"
    >
      <div className="flex w-full max-w-[720px] flex-col gap-[60px] px-2">
        <div className="flex flex-col items-start gap-6 lg:flex-row lg:gap-[60px]">
          <Reveal className="inline-flex h-9 shrink-0 items-center rounded-2xl bg-black/5 px-3 text-sm font-medium">
            {t("Questions")}
          </Reveal>
          <Reveal>
            <h2 className="text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-black/60 sm:text-[32px]">
              {tr(
                "<strong>Good questions first.</strong> Trying it answers the rest faster than we can.",
                { strong: (text) => <span className="text-black">{text}</span> },
              )}
            </h2>
          </Reveal>
        </div>
        <div className="flex flex-col gap-3">
          {questions.map((item) => (
            <Question key={item.question} {...item} />
          ))}
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-10">
        <Reveal className="max-w-[900px] text-center text-[clamp(56px,11vw,120px)] leading-[0.88] font-medium tracking-[-0.04em] text-balance text-black/80">
          {t("Clear reasons for hard decisions")}
        </Reveal>
        <Footer signedIn={signedIn} />
      </div>
    </section>
  );
}
