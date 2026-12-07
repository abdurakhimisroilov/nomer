import { NextResponse, type NextRequest } from "next/server";

// Optimistic redirect only: real authorization happens in requireUser()/requireAdmin()
// inside every protected page and server action.
export function proxy(request: NextRequest) {
  if (!request.cookies.has("sid")) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/account/:path*"] };
