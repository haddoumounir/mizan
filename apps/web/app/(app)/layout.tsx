import {
  ChartBarIncreasingIcon,
  DashboardSquare01Icon,
  DatabaseImportIcon,
  FileValidationIcon,
  Settings01Icon,
  SlidersHorizontalIcon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AppShell } from "@workspace/app/components/app-shell";
import { requireSession } from "@workspace/app/lib/session";
import { CompanySwitcher } from "@/components/company-switcher";
import { DemoNotice } from "@/components/demo-notice";
import { listCompanies } from "@/lib/session";

const items = [
  { title: "Overview", href: "/overview", icon: DashboardSquare01Icon },
  { title: "Profit change", href: "/profit", icon: ChartBarIncreasingIcon },
  { title: "Scenarios", href: "/scenarios", icon: SlidersHorizontalIcon },
  { title: "Decisions", href: "/decisions", icon: FileValidationIcon },
  { title: "Data", href: "/data", icon: DatabaseImportIcon },
  { title: "Team", href: "/team", icon: UserGroupIcon },
  { title: "Settings", href: "/settings", icon: Settings01Icon },
].map((item) => ({ ...item, icon: <HugeiconsIcon icon={item.icon} aria-hidden /> }));

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ user, session }, all] = await Promise.all([requireSession(), listCompanies()]);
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
      items={items}
      name={user.name}
      email={user.isAnonymous ? "No account" : user.email}
      accountHref={user.isAnonymous ? undefined : "/account"}
    >
      {children}
    </AppShell>
  );
}
