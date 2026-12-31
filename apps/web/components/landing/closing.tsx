import { t, tl } from "@workspace/ui/lib/language";
import Link from "next/link";
import { Reveal } from "./motion";
import { StartButton } from "./start-button";

const tags = ["Causes of change", "Break-even", "Decisions", "PDF", "Roles and approval"];

export function Closing({ signedIn }: { signedIn: boolean }) {
  return (
    <section
      data-section-theme="light"
      className="relative -mt-6 flex justify-center bg-linear-to-b from-[#dbe6e1] to-[#eef2ee] px-5 pt-[140px] pb-[120px] text-black lg:-mt-10 lg:min-h-svh lg:px-[60px]"
    >
      <div className="flex w-full max-w-[1320px] flex-col justify-between gap-20">
        <div className="flex flex-col items-end gap-6 lg:gap-10">
          <Reveal>
            <h2 className="max-w-[560px] text-end text-[40px] leading-none font-medium tracking-[-0.02em] sm:text-[56px] lg:text-[66px]">
              {t("For the month when the numbers make no sense.")}
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="flex flex-wrap justify-end gap-3">
            {!signedIn && (
              <Link
                href="/sign-up"
                className="inline-flex h-[42px] items-center rounded-2xl bg-black/5 px-5 font-medium tracking-[-0.02em] transition-colors hover:bg-black/10"
              >
                {t("Create an account")}
              </Link>
            )}
            <StartButton
              signedIn={signedIn}
              className="bg-black text-white hover:bg-black focus-visible:ring-black/40"
            />
          </Reveal>
        </div>
        <div className="flex flex-col items-start gap-6 lg:gap-10">
          <Reveal className="max-w-[320px] text-[24px] leading-[1.1] font-medium sm:text-[32px]">
            {t("Choose your next step with the reasons in front of you")}
          </Reveal>
          <ul className="flex max-w-[460px] flex-wrap gap-2.5">
            {tags.map((tag, index) => (
              <li key={tag}>
                <Reveal
                  delay={0.1 + index * 0.06}
                  className="flex h-[42px] items-center rounded-2xl bg-black/5 px-3 text-sm font-medium"
                >
                  {tl(tag)}
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
