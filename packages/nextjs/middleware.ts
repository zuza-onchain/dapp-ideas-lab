import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const isProductionApp =
  process.env.NEXT_PUBLIC_PRODUCTION === "true" ||
  process.env.PRODUCTION === "true" ||
  process.env.VERCEL_ENV === "production";

export function middleware(request: NextRequest) {
  if (!isProductionApp) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const isDebugRoute = pathname === "/debug" || pathname.startsWith("/debug/");
  const isBlockExplorerRoute = pathname === "/blockexplorer" || pathname.startsWith("/blockexplorer/");

  if (isDebugRoute || isBlockExplorerRoute) {
    return new NextResponse("Not Found", { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/debug/:path*", "/blockexplorer/:path*"],
};
