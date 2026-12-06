import { NextResponse, type NextRequest } from "next/server";
import { parseSetCookie, type SetCookie } from "cookie";
import { checkSession } from "@/lib/api/serverApi";

const privateRoutes = ["/profile", "/notes"];
const publicRoutes = ["/sign-in", "/sign-up"];

const matches = (pathname: string, routes: string[]) =>
  routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPrivateRoute = matches(pathname, privateRoutes);
  const isPublicRoute = matches(pathname, publicRoutes);

  const accessToken = request.cookies.get("accessToken")?.value;
  const refreshToken = request.cookies.get("refreshToken")?.value;

  let isAuthenticated = Boolean(accessToken);
  const refreshedCookies: (SetCookie & { value: string })[] = [];

  // Access token expired, but a refresh token exists: try to renew the session.
  if (!accessToken && refreshToken) {
    try {
      const response = await checkSession();
      const setCookie = response.headers["set-cookie"];

      if (response.data.success && setCookie) {
        const cookieArray = Array.isArray(setCookie) ? setCookie : [setCookie];
        for (const cookieStr of cookieArray) {
          const parsed = parseSetCookie(cookieStr);
          if (parsed.value) {
            refreshedCookies.push({ ...parsed, value: parsed.value });
          }
        }
        isAuthenticated = true;
      }
    } catch {
      isAuthenticated = false;
    }
  }

  let response: NextResponse;

  if (isAuthenticated && isPublicRoute) {
    response = NextResponse.redirect(new URL("/profile", request.url));
  } else if (!isAuthenticated && isPrivateRoute) {
    response = NextResponse.redirect(new URL("/sign-in", request.url));
  } else if (refreshedCookies.length > 0) {
    // Pass the renewed tokens to the page rendered in this request
    // through a new Cookie header; the incoming request is only read.
    const cookieMap = new Map(
      request.cookies.getAll().map(({ name, value }) => [name, value]),
    );
    for (const { name, value } of refreshedCookies) {
      cookieMap.set(name, value);
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(
      "cookie",
      Array.from(cookieMap, ([name, value]) => `${name}=${value}`).join("; "),
    );
    response = NextResponse.next({ request: { headers: requestHeaders } });
  } else {
    response = NextResponse.next();
  }

  // Set the renewed tokens on the NextResponse so they reach the browser.
  for (const { name, value, ...options } of refreshedCookies) {
    response.cookies.set(name, value, options);
  }

  return response;
}

export const config = {
  matcher: ["/profile/:path*", "/notes/:path*", "/sign-in", "/sign-up"],
};
