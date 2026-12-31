import { LanguageChoice } from "@workspace/app/components/language-choice";
import { t, tl } from "@workspace/ui/lib/language";
import Link from "next/link";
import { Reveal } from "./motion";
import { StartButton } from "./start-button";

const page = [
  { label: "Causes", href: "#causes" },
  { label: "Decisions", href: "#decisions" },
  { label: "Questions", href: "#questions" },
];

const account = [
  { label: "Sign in", href: "/sign-in" },
  { label: "Create an account", href: "/sign-up" },
];

export function Footer({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="w-full max-w-[1320px]">
      <Reveal className="flex flex-col gap-[60px] rounded-card bg-ink p-6 text-white sm:p-10 lg:gap-[90px]">
        <div className="flex flex-col gap-[60px] lg:flex-row lg:justify-between">
          <div className="flex max-w-[340px] flex-col items-start gap-6">
            <p className="text-[24px] leading-none font-medium tracking-[-0.04em]">Mizan.</p>
            <p className="leading-[1.4] font-medium text-white/60">
              {t(
                "Mizan is Arabic for a pair of scales. It weighs what you gain against what it costs.",
              )}
            </p>
            <StartButton signedIn={signedIn} />
          </div>
          <div className="flex gap-16 font-medium sm:gap-24">
            <nav aria-label={t("On this page")} className="flex flex-col gap-3">
              <p className="text-white/55">{t("On this page")}</p>
              {page.map(({ label, href }) => (
                <a key={href} href={href} className="hover:text-white/70">
                  {tl(label)}
                </a>
              ))}
            </nav>
            {!signedIn && (
              <nav aria-label={t("Account")} className="flex flex-col gap-3">
                <p className="text-white/55">{t("Account")}</p>
                {account.map(({ label, href }) => (
                  <Link key={href} href={href} className="hover:text-white/70">
                    {tl(label)}
                  </Link>
                ))}
              </nav>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm font-medium text-white/55">
          <p>{t("A portfolio project. The shop and its sales on this page are made up.")}</p>
          <LanguageChoice className="hover:bg-white/10 hover:text-white" />
        </div>
      </Reveal>
    </footer>
  );
}
