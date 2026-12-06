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

  // Make the renewed tokens visible to the page rendered in this request.
  for (const { name, value } of refreshedCookies) {
    request.cookies.set(name, value);
  }

  let response: NextResponse;

  if (isAuthenticated && isPublicRoute) {
    response = NextResponse.redirect(new URL("/profile", request.url));
  } else if (!isAuthenticated && isPrivateRoute) {
    response = NextResponse.redirect(new URL("/sign-in", request.url));
  } else {
    response = NextResponse.next({
      request: { headers: request.headers },
    });
  }

  // Send the renewed tokens to the browser.
  for (const { name, value, ...options } of refreshedCookies) {
    response.cookies.set(name, value, options);
  }

  return response;
}

export const config = {
  matcher: ["/profile/:path*", "/notes/:path*", "/sign-in", "/sign-up"],
};
