import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";
import { TooltipProvider } from "@workspace/ui/components/tooltip";
import { cookies } from "next/headers";
import type { ComponentProps, ReactNode } from "react";
import { NavMain } from "./nav-main";
import { NavUser } from "./nav-user";

/** The sidebar around every signed-in page. It stays open or closed between visits. */
export async function AppShell({
  header,
  items,
  notice,
  children,
  ...user
}: ComponentProps<typeof NavUser> &
  ComponentProps<typeof NavMain> & {
    header: ReactNode;
    /** Above every page. */
    notice?: ReactNode;
    children: ReactNode;
  }) {
  const open = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={open}>
        <Sidebar collapsible="icon">
          <SidebarHeader>{header}</SidebarHeader>
          <SidebarContent>
            <NavMain items={items} />
          </SidebarContent>
          <SidebarFooter>
            <NavUser {...user} />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-w-0">
          {notice}
          <header className="flex h-14 shrink-0 items-center px-4">
            <SidebarTrigger className="-ms-1" />
          </header>
          <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-8 px-4 pt-2 pb-12 md:px-8">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
