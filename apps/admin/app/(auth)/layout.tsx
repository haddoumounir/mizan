import { Brand } from "@workspace/app/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 bg-muted p-6 md:p-10">
      <Brand name="Mizan admin" />
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 text-card-foreground md:p-8">
        {children}
      </div>
    </main>
  );
}
