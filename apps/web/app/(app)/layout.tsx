import {
  BubbleChatQuestionIcon,
  ChartBarIncreasingIcon,
  ChartLineData01Icon,
  DashboardSquare01Icon,
  DatabaseImportIcon,
  FileValidationIcon,
  Search01Icon,
  Settings01Icon,
  SlidersHorizontalIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AppShell } from "@workspace/app/components/app-shell";
import { loadLanguage } from "@workspace/app/lib/language";
import { requireSession } from "@workspace/app/lib/session";
import { t, tl } from "@workspace/ui/lib/language";
import { CompanySwitcher } from "@/components/company-switcher";
import { DemoNotice } from "@/components/demo-notice";
import { getFeatures, listCompanies, listDecisions } from "@/lib/session";

const items = [
  { title: "Overview", href: "/overview", icon: DashboardSquare01Icon },
  { title: "Profit change", href: "/profit", icon: ChartBarIncreasingIcon },
  { title: "Explore", href: "/explore", icon: Search01Icon },
  { title: "Ask", href: "/ask", icon: BubbleChatQuestionIcon },
  { title: "Forecast", href: "/forecast", icon: ChartLineData01Icon },
  { title: "Scenarios", href: "/scenarios", icon: SlidersHorizontalIcon },
  { title: "Decisions", href: "/decisions", icon: FileValidationIcon },
  { title: "Data", href: "/data", icon: DatabaseImportIcon },
  { title: "Team", href: "/team", icon: UserGroupIcon },
  { title: "Settings", href: "/settings", icon: Settings01Icon },
].map((item) => ({ ...item, icon: <HugeiconsIcon icon={item.icon} aria-hidden /> }));

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await loadLanguage();
  const [{ user, session }, all] = await Promise.all([requireSession(), listCompanies()]);
  // Without an AI model, Ask still says what to use instead. A forecast has nothing to show.
  const [{ forecast }, decisions] = session.activeOrganizationId
    ? await Promise.all([getFeatures(), listDecisions()])
    : [{ forecast: false }, []];
  const count = decisions.filter(({ status }) => status === "proposed").length;
  const waiting =
    count > 0 ? { count, label: t("{count} waiting for approval", { count }) } : undefined;
  const companies = all.map(({ id, name }) => ({ id, name }));
  return (
    <AppShell
      notice={user.isAnonymous && <DemoNotice />}
      header={
        <CompanySwitcher
          companies={companies}
          open={companies.find(({ id }) => id === session.activeOrganizationId)}
        />
      }
      items={items
        .filter(({ href }) => forecast || href !== "/forecast")
        .map((item) => ({
          ...item,
          title: tl(item.title),
          waiting: item.href === "/decisions" ? waiting : undefined,
        }))}
      name={user.name}
      email={user.isAnonymous ? t("No account") : user.email}
      accountHref={user.isAnonymous ? undefined : "/account"}
    >
      {children}
    </AppShell>
  );
}
