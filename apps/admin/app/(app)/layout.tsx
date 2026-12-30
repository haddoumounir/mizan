import {
  BalanceScaleIcon,
  Building03Icon,
  DashboardSquare01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { AppShell } from "@workspace/app/components/app-shell";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@workspace/ui/components/sidebar";
import Link from "next/link";
import { requireSiteAdmin } from "@/lib/session";

const items = [
  { title: "Overview", href: "/", icon: DashboardSquare01Icon },
  { title: "Accounts", href: "/accounts", icon: UserGroupIcon },
  { title: "Companies", href: "/companies", icon: Building03Icon },
].map((item) => ({ ...item, icon: <HugeiconsIcon icon={item.icon} aria-hidden /> }));

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { name, email } = await requireSiteAdmin();
  return (
    <AppShell
      header={
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/" />}>
              <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <HugeiconsIcon icon={BalanceScaleIcon} aria-hidden />
              </span>
              <span className="truncate font-medium">Mizan admin</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      }
      items={items}
      name={name}
      email={email}
    >
      {children}
    </AppShell>
  );
}
