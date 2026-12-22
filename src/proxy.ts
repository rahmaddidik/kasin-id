import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getSignedInPath } from "@/constants/auth";
import { env } from "@/constants/env";
import { PATH, PUBLIC_PATHS } from "@/constants/paths";

const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === PATH.root || isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (!env.authSecret) {
    return NextResponse.redirect(new URL(PATH.login, request.nextUrl.origin));
  }

  const cookieName = env.isProduction
    ? "__Secure-next-auth.session-token"
    : "next-auth.session-token";

  const token = await getToken({
    req: request,
    secret: env.authSecret,
    cookieName,
  });
  const signedInPath = getSignedInPath(token?.authProvider, token?.sub);

  if (!signedInPath) {
    return NextResponse.redirect(new URL(PATH.login, request.nextUrl.origin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
