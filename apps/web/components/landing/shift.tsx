import {
  ArrowDataTransferHorizontalIcon,
  FileImportIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import { MarginBar } from "./margin-bar";
import { Reveal } from "./motion";
import overview from "./pictures/overview.webp";

const steps = [
  {
    icon: FileImportIcon,
    title: "Bring one file",
    text: "Import your sales as a CSV file. Mizan recognises the columns and shows what it will leave out.",
  },
  {
    icon: Search01Icon,
    title: "See the real cause",
    text: "Every change in profit is split into price, cost, volume and mix. The parts always add up.",
  },
  {
    icon: ArrowDataTransferHorizontalIcon,
    title: "Test before you act",
    text: "Try a new price, cost or discount, and see how many sales you can lose before it costs you money.",
  },
];

const chip = "rounded-xl bg-white/80 px-3 py-1 text-[22px] text-black shadow-sm sm:text-[28px]";
const mark = "box-decoration-clone px-[0.08em] text-white";

export function Shift() {
  return (
    <section
      data-section-theme="light"
      className="relative z-10 -my-6 flex flex-col items-center gap-[100px] overflow-hidden rounded-4xl bg-paper px-5 py-[100px] text-black lg:-my-10 lg:gap-[140px] lg:rounded-5xl lg:px-[60px] lg:py-[140px]"
    >
      <div className="flex w-full max-w-[1320px] flex-col items-center gap-10 lg:gap-[60px]">
        <div className="flex flex-col items-center gap-6 text-center text-[24px] leading-[1.15] font-medium tracking-[-0.02em] sm:text-[32px]">
          <Reveal className="inline-flex h-9 items-center rounded-xl bg-black/5 px-3 text-sm tracking-normal">
            Built for retailers
          </Reveal>
          <Reveal className="flex max-w-[660px] flex-col gap-8">
            <p>
              Stop guessing at reports. Start{" "}
              <mark className={`${mark} bg-blue-600`}>explaining</mark> them.
            </p>
            <p className="leading-[1.3] text-black/60">
              You can sell more and still earn less.{" "}
              <mark className={`${mark} bg-emerald-700`}>Mizan</mark> shows where the money went,{" "}
              <mark className={`${mark} bg-violet-600`}>cause by cause</mark>, down to a single
              product.
            </p>
          </Reveal>
          <Reveal className="flex flex-wrap items-center justify-center gap-2 text-black/60">
            <span>Less</span>
            <span className={chip}>guessing,</span>
            <span>more</span>
            <span className={chip}>deciding</span>
          </Reveal>
        </div>

        <Reveal className="relative flex h-[420px] w-full justify-center overflow-hidden rounded-3xl bg-[radial-gradient(120%_90%_at_15%_0%,#a7f3d0,transparent_60%),radial-gradient(90%_90%_at_100%_100%,#f59e0b,transparent_65%),linear-gradient(#34d399,#065f46)] px-5 pt-5 sm:h-[560px] sm:px-14 sm:pt-14 lg:h-[680px]">
          <Image
            src={overview}
            alt="The overview in Mizan: gross profit over time, the numbers behind it, and what changed it."
            sizes="(min-width: 1320px) 1210px, 100vw"
            className="h-full w-full rounded-t-xl object-cover object-left-top shadow-2xl shadow-black/40"
          />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent pt-24">
            <div className="mx-auto flex max-w-[760px] flex-col gap-3 p-5 sm:gap-4 sm:p-10">
              <MarginBar label="Margin before" value={52} />
              <MarginBar label="Margin now" value={43} />
            </div>
          </div>
        </Reveal>
      </div>

      <div className="flex w-full max-w-[1320px] flex-col gap-9 lg:gap-[60px]">
        <Reveal>
          <h2 className="flex flex-col gap-1">
            <span className="max-w-[424px] text-[28px] leading-[1.1] font-medium tracking-[-0.02em] text-black/60 sm:text-[32px]">
              Most reports stop at what happened.{" "}
            </span>
            <span className="text-[56px] leading-[0.95] tracking-[-0.05em] sm:text-[80px] lg:text-[96px]">
              Mizan shows why
            </span>
          </h2>
        </Reveal>
        <ol className="flex flex-col gap-3 lg:flex-row">
          {steps.map(({ icon, title, text }, index) => (
            <li key={title} className="flex flex-1">
              <Reveal
                delay={index * 0.08}
                className="flex min-h-[230px] w-full flex-col justify-between gap-10 rounded-3xl bg-black/5 p-6 lg:min-h-[330px] lg:p-10"
              >
                <HugeiconsIcon icon={icon} size={40} strokeWidth={1.4} aria-hidden />
                <div className="flex flex-col gap-4 text-[20px] leading-[1.2] font-medium tracking-[-0.02em]">
                  <h3>{title}</h3>
                  <p className="text-black/60">{text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
