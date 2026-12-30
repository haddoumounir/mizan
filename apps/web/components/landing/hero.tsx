"use client";

import { m } from "motion/react";
import { Instrument_Serif } from "next/font/google";
import { ease } from "./motion";
import { StartButton } from "./start-button";

const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"] });

const line =
  "block text-[52px] leading-[0.95] font-semibold tracking-[-0.04em] text-balance sm:text-[80px] lg:text-[104px]";

/** Out-of-focus light in the shape of the app's own chart: profit going in, and what takes it away. */
function ProfitStream() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="landing-stream absolute inset-0 size-full"
      fill="none"
    >
      <defs>
        <filter
          id="soft"
          x="-20%"
          y="-40%"
          width="140%"
          height="180%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="38" />
        </filter>
        <linearGradient id="kept" x1="0" x2="1">
          <stop offset="0" stopColor="#064e3b" />
          <stop offset="0.55" stopColor="#10b981" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id="lost" x1="0" x2="1">
          <stop offset="0.1" stopColor="#065f46" />
          <stop offset="0.6" stopColor="#d97706" />
          <stop offset="1" stopColor="#dc2626" />
        </linearGradient>
      </defs>
      <g filter="url(#soft)">
        <path d="M-500 330C200 300 700 190 1940 230" stroke="url(#kept)" strokeWidth="250" />
        <path d="M-500 450C320 450 760 640 1940 740" stroke="url(#lost)" strokeWidth="110" />
        <path d="M-500 550C280 560 640 820 1940 1000" stroke="url(#lost)" strokeWidth="70" />
      </g>
    </svg>
  );
}

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      data-section-theme="dark"
      className="relative isolate flex min-h-[104svh] items-end justify-center overflow-hidden bg-black px-5 pt-28 pb-[calc(4svh+3.5rem)] text-white lg:pb-[calc(4svh+5rem)]"
    >
      <ProfitStream />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-b from-transparent to-black/60" />
      <div className="relative flex w-full max-w-6xl flex-col items-center gap-[8svh] text-center">
        <div className="flex flex-col items-center gap-6">
          <h1>
            <m.span
              className={line}
              initial={{ y: 28 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, ease }}
            >
              See why your{" "}
            </m.span>
            <m.span
              className={line}
              initial={{ y: 28 }}
              animate={{ y: 0 }}
              transition={{ duration: 0.8, delay: 0.05, ease }}
            >
              profit <span className={`${serif.className} font-normal`}>changed</span>
            </m.span>
          </h1>
          <m.p
            className="max-w-[340px] text-balance text-base leading-[1.3] font-medium tracking-[-0.02em] text-white/80"
            initial={{ y: 18 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease }}
          >
            Mizan is for shops and retail chains. It finds what moved your profit, and tests what to
            do about it.
          </m.p>
        </div>
        <m.div
          className="flex w-full max-w-[623px] flex-col items-stretch gap-2 rounded-card bg-black/25 p-1 shadow-2xl shadow-black/30 backdrop-blur-[10px] sm:h-[50px] sm:flex-row sm:items-center sm:justify-between"
          initial={{ y: 22 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.75, delay: 0.28, ease }}
        >
          <p className="px-4 py-3 text-start text-base leading-tight font-medium tracking-[-0.02em] sm:py-0">
            {signedIn
              ? "Welcome back. Your numbers are waiting."
              : "No account needed. Two years of made-up sales."}
          </p>
          <StartButton signedIn={signedIn} className="w-full sm:w-[200px]" />
        </m.div>
      </div>
    </section>
  );
}
