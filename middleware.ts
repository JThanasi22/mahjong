import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

const isApiRoute = createRouteMatcher(["/api(.*)", "/trpc(.*)"]);

const isPublicApiRoute = createRouteMatcher(["/api/leaderboard(.*)"]);

const isPublicRoute = createRouteMatcher([
  "/:locale",
  "/:locale/play(.*)",
  "/:locale/leaderboard(.*)",
  "/:locale/sign-in(.*)",
  "/:locale/sign-up(.*)",
  "/:locale/profile(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isApiRoute(req)) {
    if (!isPublicApiRoute(req)) {
      await auth.protect();
    }
    return NextResponse.next();
  }

  if (!isPublicRoute(req)) {
    await auth.protect();
  }
  return intlMiddleware(req);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|json|webmanifest|js|mjs|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
