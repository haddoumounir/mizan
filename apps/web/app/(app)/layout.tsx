import { NavLink } from "@/components/nav-link";
import { SignOutButton } from "@/components/sign-out-button";
import { requireSession } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <nav
          aria-label="Main"
          className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-1 gap-y-2 px-4 py-3"
        >
          <NavLink href="/overview">Overview</NavLink>
          <NavLink href="/team">Team</NavLink>
          <NavLink href="/settings">Settings</NavLink>
          <NavLink href="/companies">Companies</NavLink>
          {user.role === "admin" && <NavLink href="/admin">Site admin</NavLink>}
          <div className="ms-auto flex items-center gap-1">
            <NavLink href="/account">{user.name}</NavLink>
            <SignOutButton variant="ghost" size="sm" />
          </div>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
