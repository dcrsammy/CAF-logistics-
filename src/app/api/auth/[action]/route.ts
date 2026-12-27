// Email links: /api/auth/confirm (confirm a new account) and /api/auth/recover (password reset).
import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { engine } from "@/lib/d1/config";
import { cookieJar } from "@/lib/supabase/server";

export async function GET(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "confirm" && action !== "recover") return new NextResponse("Not found", { status: 404 });
  const { env } = await getCloudflareContext({ async: true });
  const { redirect } = await engine.authLink(request, env, await cookieJar());
  return NextResponse.redirect(new URL(redirect, request.url));
}
