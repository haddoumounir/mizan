import { ScrollArea } from "@workspace/ui/components/scroll-area";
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
import { PageScroll } from "./page-scroll";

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
          <SidebarContent className="overflow-hidden">
            <ScrollArea fitWidth className="min-h-0 flex-1">
              <NavMain items={items} />
            </ScrollArea>
          </SidebarContent>
          <SidebarFooter>
            <NavUser {...user} />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>
        <SidebarInset className="min-w-0 md:h-svh print:h-auto">
          {notice}
          <PageScroll className="min-h-0 flex-1">
            <header className="flex h-14 items-center px-4">
              <SidebarTrigger className="-ms-1" />
            </header>
            <div className="flex min-w-0 flex-col gap-8 px-4 pt-2 pb-12 md:px-6">{children}</div>
          </PageScroll>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
