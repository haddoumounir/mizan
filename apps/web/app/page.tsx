import { Badge } from "@workspace/ui/components/badge";
import { buttonVariants } from "@workspace/ui/components/button";
import Link from "next/link";
import { getHealth } from "@/lib/health";

export default async function Page() {
  const health = await getHealth();
  const database = health?.database ?? "unknown";

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl font-semibold tracking-tight">Mizan</h1>
      <p className="text-lg text-muted-foreground">
        See why profit changed, what is likely to happen next, and which decision is worth the most.
      </p>
      <div className="flex gap-2">
        <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
          Create an account
        </Link>
        <Link href="/sign-in" className={buttonVariants({ size: "lg", variant: "outline" })}>
          Sign in
        </Link>
      </div>
      <div className="flex gap-2" data-database={database}>
        <Badge variant={health ? "secondary" : "destructive"}>API {health ? "up" : "down"}</Badge>
        <Badge variant={database === "up" ? "secondary" : "destructive"}>Database {database}</Badge>
      </div>
    </main>
  );
}
