import {
  ArrowDataTransferHorizontalIcon,
  FileImportIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { margin, type Totals } from "@workspace/contracts";
import { Live } from "./live";
import { LiveOverview } from "./live-charts";
import { MarginBar } from "./margin-bar";
import { Reveal } from "./motion";
import { change } from "./shop";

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

const chip = "rounded-2xl bg-white/80 px-3 py-1 text-[22px] text-black shadow-sm sm:text-[28px]";
const mark = "box-decoration-clone px-[0.08em] text-white";

const percentOf = (totals: Totals) => Math.round((margin(totals) ?? 0) * 100);

export function Shift() {
  return (
    <section
      data-section-theme="light"
      className="relative z-10 -my-6 flex flex-col items-center gap-[100px] overflow-hidden rounded-card bg-paper px-5 py-[100px] text-black lg:-my-10 lg:gap-[140px] lg:px-[60px] lg:py-[140px]"
    >
      <div className="flex w-full max-w-[1320px] flex-col items-center gap-10 lg:gap-[60px]">
        <div className="flex flex-col items-center gap-6 text-center text-[24px] leading-[1.15] font-medium tracking-[-0.02em] sm:text-[32px]">
          <Reveal className="inline-flex h-9 items-center rounded-2xl bg-black/5 px-3 text-sm tracking-normal">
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

        <Reveal className="flex w-full flex-col gap-4 rounded-card bg-[radial-gradient(120%_90%_at_15%_0%,#a7f3d0,transparent_60%),radial-gradient(90%_90%_at_100%_100%,#f59e0b,transparent_65%),linear-gradient(#34d399,#065f46)] p-3 sm:p-8 lg:gap-8 lg:p-14">
          <Live className="rounded-card bg-background/90 p-3 shadow-2xl shadow-black/40 sm:p-4">
            <div className="flex items-center justify-between gap-4 px-2 text-sm font-medium">
              <p>Example shop</p>
              <p className="text-muted-foreground">Last 12 months</p>
            </div>
            <LiveOverview />
          </Live>
          <div className="mx-auto grid w-full max-w-[900px] gap-3 sm:grid-cols-2 sm:gap-4">
            <MarginBar label="Margin before" value={percentOf(change.previous)} />
            <MarginBar label="Margin now" value={percentOf(change.current)} />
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
                className="flex min-h-[230px] w-full flex-col justify-between gap-10 rounded-card bg-black/5 p-6 lg:min-h-[330px] lg:p-10"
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
