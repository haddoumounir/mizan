import { PageScroll } from "@workspace/app/components/page-scroll";
import { getSession } from "@workspace/app/lib/session";
import { Alert, AlertDescription, AlertTitle } from "@workspace/ui/components/alert";
import { Causes } from "@/components/landing/causes";
import { Closing } from "@/components/landing/closing";
import { Decisions } from "@/components/landing/decisions";
import { LandingHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { LandingMotion } from "@/components/landing/motion";
import { Questions } from "@/components/landing/questions";
import { Shift } from "@/components/landing/shift";
import { getHealth } from "@/lib/health";

/** Looks the same in light and dark mode: its parts are light or dark by design. */
export default async function Page() {
  const database = (await getHealth())?.database ?? "unknown";
  // Asking needs the database, and this page must still open without it.
  const signedIn = database === "up" && (await getSession()) !== null;
  return (
    <PageScroll className="md:h-svh print:h-auto">
      <LandingMotion>
        <LandingHeader signedIn={signedIn} />
        {/* The attribute is what scripts/smoke.sh reads. */}
        <main className="bg-ink" data-database={database}>
          {database !== "up" && (
            <Alert
              variant="destructive"
              className="fixed inset-x-4 bottom-4 z-50 mx-auto w-auto max-w-md"
            >
              <AlertTitle>Mizan is not working right now</AlertTitle>
              <AlertDescription>Try again in a few minutes.</AlertDescription>
            </Alert>
          )}
          <Hero signedIn={signedIn} />
          <Shift />
          <Causes signedIn={signedIn} />
          <Decisions />
          <Closing signedIn={signedIn} />
          <Questions signedIn={signedIn} />
        </main>
      </LandingMotion>
    </PageScroll>
  );
}
