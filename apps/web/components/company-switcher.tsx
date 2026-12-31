"use client";

import { PlusSignIcon, Tick02Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { authClient } from "@workspace/app/lib/auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { toast } from "@workspace/ui/components/toast";
import { t } from "@workspace/ui/lib/language";
import Link from "next/link";

type Company = { id: string; name: string };

export function CompanySwitcher({ companies, open }: { companies: Company[]; open?: Company }) {
  const { isMobile, setOpenMobile } = useSidebar();

  async function switchTo({ id, name }: Company) {
    const { error } = await authClient.organization.setActive({ organizationId: id });
    if (error)
      toast.add({ title: t("{name} could not be opened. Try again.", { name }), type: "error" });
    // Loads everything again, so that nothing of the other company stays on the page.
    else window.location.assign("/overview");
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
              />
            }
          >
            <CompanyMark name={open?.name ?? "Mizan"} />
            <span className="grid flex-1 text-start text-sm leading-tight">
              <span className="truncate font-medium">{open?.name ?? t("Choose a company")}</span>
              <span className="truncate text-xs">Mizan</span>
            </span>
            <HugeiconsIcon icon={UnfoldMoreIcon} className="ms-auto" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="min-w-56"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            {companies.length > 0 && (
              <>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {t("Companies")}
                  </DropdownMenuLabel>
                  {companies.map((company) => (
                    <DropdownMenuItem
                      key={company.id}
                      disabled={company.id === open?.id}
                      onClick={() => switchTo(company)}
                    >
                      <span className="truncate">{company.name}</span>
                      {company.id === open?.id && (
                        <HugeiconsIcon
                          icon={Tick02Icon}
                          className="ms-auto"
                          aria-label={t("Open")}
                        />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuGroup>
              <DropdownMenuItem
                render={<Link href="/companies" onClick={() => setOpenMobile(false)} />}
              >
                <HugeiconsIcon icon={PlusSignIcon} aria-hidden />
                {t("Add a company")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function CompanyMark({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary font-medium text-sidebar-primary-foreground"
    >
      {[...name][0]?.toUpperCase()}
    </span>
  );
}
