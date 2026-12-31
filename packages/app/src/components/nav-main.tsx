"use client";

import {
  SidebarGroup,
  SidebarMenu,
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
  items: { title: string; href: string; icon: React.ReactNode }[];
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <nav aria-label={t("Main")}>
      <SidebarGroup>
        <SidebarMenu>
          {items.map(({ title, href, icon }) => {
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
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroup>
    </nav>
  );
}
