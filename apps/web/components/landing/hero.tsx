"use client";

import { t, tr } from "@workspace/ui/lib/language";
import { m } from "motion/react";
import { Instrument_Serif } from "next/font/google";
import { LiveApp } from "./live-app";
import { ease } from "./motion";
import { StartButton } from "./start-button";

const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"] });

const line =
  "block text-[52px] leading-[0.95] font-semibold tracking-[-0.04em] text-balance sm:text-[80px] lg:text-[104px]";

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      data-section-theme="light"
      className="relative flex justify-center overflow-hidden bg-linear-to-b from-[#dbe6e1] via-[#eef2ee] via-45% to-paper px-3 pt-32 pb-20 text-black sm:px-5 lg:pb-28"
    >
      <div className="relative flex w-full max-w-6xl flex-col items-center gap-8 text-center">
        <div className="flex flex-col items-center gap-6">
          <h1>
            <m.span
              className={line}
              initial={{ y: 28 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease }}
            >
              {t("See why your")}
            </m.span>
            <m.span
              className={line}
              initial={{ y: 28 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, delay: 0.05, ease }}
            >
              {tr("profit <changed>changed</changed>", {
                changed: (text) => <span className={`${serif.className} font-normal`}>{text}</span>,
              })}
            </m.span>
          </h1>
          <m.p
            className="max-w-[340px] text-balance text-base leading-[1.3] font-medium tracking-[-0.02em] text-black/60"
            initial={{ y: 18 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
          >
            {t(
              "Mizan is for shops and retail chains. It finds what moved your profit, and tests what to do about it.",
            )}
          </m.p>
        </div>
        <m.div
          className="flex w-full max-w-[623px] flex-col items-stretch gap-2 rounded-card bg-black/5 p-1 sm:h-[50px] sm:flex-row sm:items-center sm:justify-between"
          initial={{ y: 22 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.75, delay: 0.28, ease }}
        >
          <p className="px-4 py-3 text-start text-base leading-tight font-medium tracking-[-0.02em] sm:py-0">
            {signedIn
              ? t("Welcome back. Your numbers are waiting.")
              : t("No account needed. Two years of made-up sales.")}
          </p>
          <StartButton
            signedIn={signedIn}
            className="w-full bg-black text-white hover:bg-black sm:w-[200px]"
          />
        </m.div>
        <m.div
          className="w-full pt-2 text-start sm:pt-6"
          initial={{ y: 40, scale: 0.95 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.35, ease }}
        >
          <LiveApp />
        </m.div>
      </div>
    </section>
  );
}
