import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/orders", "/shipments", "/admin"];

// Sends visitors without a session cookie to the login page. Each protected page still
// checks the session properly on the server (requireUser / requireAdmin).
export async function updateSession(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (!req.cookies.get("dinma_session") && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next({ request: req });
}
