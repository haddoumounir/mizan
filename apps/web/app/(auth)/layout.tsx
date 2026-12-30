import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-6">
      <Link href="/" className="self-center text-xl font-semibold tracking-tight">
        Mizan
      </Link>
      {children}
    </main>
  );
}
