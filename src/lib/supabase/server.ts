// The app's database client. It now talks to Cloudflare D1 (see src/lib/d1) but keeps the
// Supabase-style calls, so pages and actions are unchanged.
import { cookies, headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { engine } from "@/lib/d1/config";
import type { DbClient } from "@/lib/d1/types";

export async function cookieJar() {
  const store = await cookies();
  return {
    get: (name: string) => store.get(name)?.value,
    set: (name: string, value: string, options: object) => {
      try { store.set(name, value, options); } catch { /* read-only in Server Components */ }
    },
    delete: (name: string) => {
      try { store.delete(name); } catch { /* read-only in Server Components */ }
    },
  };
}

export async function createClient(): Promise<DbClient> {
  const { env } = await getCloudflareContext({ async: true });
  const h = await headers();
  const origin = h.get("host") ? `https://${h.get("host")}` : undefined;
  return engine.client(env, await cookieJar(), { origin }) as unknown as DbClient;
}
