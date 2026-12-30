import { Brand } from "@workspace/app/components/brand";
import { getSession } from "@workspace/app/lib/session";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { buttonVariants } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import { getHealth } from "@/lib/health";
import { ProfitExample } from "./profit-example";
import { TryDemoButton } from "./try-demo-button";

const steps = [
  {
    title: "Find the cause",
    text: "Import a sales file. Mizan splits the change in profit into price, cost, volume and mix.",
  },
  {
    title: "Test a change",
    text: "Try a new price, cost or discount, and see how many sales you can lose before it costs you money.",
  },
  {
    title: "Decide together",
    text: "Write down what to do and why. An owner or admin approves it, and the history keeps who said what.",
  },
];

/** The layout comes from @calmui/hero-01 and @7ovr/how-it-works-1, in the shadcn directory. */
export default async function Page() {
  const database = (await getHealth())?.database ?? "unknown";
  // Asking needs the database, and this page must still open without it.
  const session = database === "up" ? await getSession() : null;
  return (
    // The attribute is what scripts/smoke.sh reads.
    <main
      className="mx-auto flex min-h-svh max-w-6xl flex-col gap-12 px-6 py-6 lg:gap-16"
      data-database={database}
    >
      <header className="flex items-center justify-between gap-4">
        <Brand />
        {!session && (
          <Link href="/sign-in" className={buttonVariants({ variant: "ghost" })}>
            Sign in
          </Link>
        )}
      </header>
      {database !== "up" && (
        <Alert variant="destructive">
          <AlertTitle>Mizan is not working right now</AlertTitle>
          <AlertDescription>Try again in a few minutes.</AlertDescription>
        </Alert>
      )}
      <section className="grid items-center gap-12 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <h1 className="text-4xl leading-tight font-medium tracking-tight text-balance md:text-5xl">
            See why profit changed, and decide what to do about it
          </h1>
          <p className="max-w-[55ch] text-lg text-muted-foreground">
            Mizan is for shops and retail chains. It shows what moved your profit, and what a new
            price would do, before you change it.
          </p>
          <div className="flex flex-wrap gap-3">
            {session ? (
              <Link href="/overview" className={buttonVariants({ size: "lg" })}>
                Open Mizan
              </Link>
            ) : (
              <>
                <TryDemoButton />
                <Link
                  href="/sign-up"
                  className={buttonVariants({ size: "lg", variant: "outline" })}
                >
                  Create an account
                </Link>
              </>
            )}
          </div>
          {!session && (
            <p className="text-sm text-muted-foreground">
              The demo needs no account. It comes with two years of made-up sales.
            </p>
          )}
        </div>
        <ProfitExample />
      </section>
      <section aria-labelledby="how-it-works" className="flex flex-col gap-6 pb-6">
        <h2 id="how-it-works" className="text-xl font-medium tracking-tight">
          From “profit fell” to a decision
        </h2>
        <ol className="grid gap-8 lg:grid-cols-3 lg:gap-6">
          {steps.map(({ title, text }, index) => (
            <li key={title} className="flex min-w-0 flex-col gap-3">
              <div aria-hidden className="flex items-center gap-3 text-sm font-medium">
                <span className="size-2 shrink-0 rounded-full bg-primary ring-4 ring-primary/15" />
                Step {index + 1}
                <span
                  className={cn(
                    "h-px flex-1 bg-border",
                    index === steps.length - 1 && "bg-linear-to-r from-border to-transparent",
                  )}
                />
              </div>
              <h3 className="text-lg font-medium">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
