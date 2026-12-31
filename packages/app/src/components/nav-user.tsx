"use client";

import {
  LanguageCircleIcon,
  LogoutIcon,
  UnfoldMoreIcon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { t, tl } from "@workspace/ui/lib/language";
import Link from "next/link";
import { changeLanguage, otherLanguage } from "./language-choice";
import { signOut } from "./sign-out-button";

export function NavUser({
  name,
  email,
  accountHref,
}: {
  name: string;
  email: string;
  accountHref?: string;
}) {
  const { isMobile, setOpenMobile } = useSidebar();
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase())
    .join("");
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<SidebarMenuButton size="lg" className="aria-expanded:bg-muted" />}
          >
            <Avatar aria-hidden>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <span className="grid flex-1 text-start text-sm leading-tight">
              <span className="truncate font-medium">{tl(name)}</span>
              <span className="truncate text-xs">{email}</span>
            </span>
            <HugeiconsIcon icon={UnfoldMoreIcon} className="ms-auto" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="end" sideOffset={4}>
            <DropdownMenuGroup>
              {accountHref && (
                <DropdownMenuItem
                  render={<Link href={accountHref} onClick={() => setOpenMobile(false)} />}
                >
                  <HugeiconsIcon icon={UserCircleIcon} aria-hidden />
                  {t("Your account")}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={changeLanguage}>
                <HugeiconsIcon icon={LanguageCircleIcon} aria-hidden />
                <span lang={otherLanguage().lang}>{otherLanguage().name}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={signOut}>
                <HugeiconsIcon icon={LogoutIcon} aria-hidden />
                {t("Sign out")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
