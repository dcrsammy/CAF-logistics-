// Serves uploaded photos from D1. Private files need the signed link the app creates.
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { engine } from "@/lib/d1/config";

export async function GET(request: Request) {
  const { env } = await getCloudflareContext({ async: true });
  return engine.serveFile(request, env);
}
