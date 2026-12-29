import { Health } from "@workspace/contracts";
import { connection } from "next/server";

/** Asks the API whether it can reach the database. Null means the API did not answer. */
export async function getHealth(): Promise<Health | null> {
  // Check on every request, not once at build time.
  await connection();
  try {
    const response = await fetch(`${process.env.API_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return Health.parse(await response.json());
  } catch (error) {
    console.error("API health check failed", error);
    return null;
  }
}
