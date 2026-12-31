"use client";

import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavMain({
  items,
}: {
  items: {
    title: string;
    href: string;
    icon: React.ReactNode;
    /** How many things wait there, and those words for a screen reader. */
    waiting?: { count: number; label: string } | undefined;
  }[];
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <nav aria-label={t("Main")}>
      <SidebarGroup>
        <SidebarMenu>
          {items.map(({ title, href, icon, waiting }) => {
            const current = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton
                  tooltip={title}
                  isActive={current}
                  render={
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      // On a phone the sidebar covers the page.
                      onClick={() => setOpenMobile(false)}
                    />
                  }
                >
                  {icon}
                  <span>{title}</span>
                </SidebarMenuButton>
                {waiting && (
                  <SidebarMenuBadge>
                    <span aria-hidden>{waiting.count}</span>
                    <span className="sr-only">{waiting.label}</span>
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}
