import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { LOGIN_PATH } from "./lib/admin-paths";

// Keep this lightweight: database/session verification happens inside each
// protected Server Component or Server Action, not in the routing proxy.
export const config = {
  matcher: ["/admin/:path*", "/arsadmin"],
};

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (path === LOGIN_PATH) {
    return NextResponse.next();
  }

  if (path.startsWith("/admin")) {
    const hasSessionCookie =
      Boolean(request.cookies.get("__Host-vg_session")?.value) ||
      Boolean(request.cookies.get("vg_session")?.value);

    if (!hasSessionCookie) {
      return NextResponse.rewrite(new URL("/not-found", request.url));
    }
  }

  return NextResponse.next();
}
