import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const { pathname } = req.nextUrl;

  // Never rewrite API routes, static files, or Next internals
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/manifest")
  ) {
    return NextResponse.next();
  }

  // Hostname-based subdomain routing (same single Next.js app)
  const subdomain = host.split(".")[0];

  if (subdomain === "app" && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.rewrite(url);
  }
  if (subdomain === "admin" && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.rewrite(url);
  }
  if (subdomain === "tenant" && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/tenant";
    return NextResponse.rewrite(url);
  }
  if (subdomain === "rent" && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/marketplace";
    return NextResponse.rewrite(url);
  }
  if (subdomain === "help" && pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/help";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
