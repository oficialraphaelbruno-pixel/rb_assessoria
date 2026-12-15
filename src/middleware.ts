import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/auth-refresh";
import { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE, SESSION_COOKIE, cookieOptions, readSession } from "@/lib/session";

/**
 * Protege /admin e /api/admin. Renova a sessão curta (5 min) consultando o
 * Neon Auth quando necessário. A autorização real (papel admin/editor) é
 * feita no servidor + RLS em cada página/ação.
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isPublic = path === "/admin/login" || path.startsWith("/admin/auth") || path === "/admin/redefinir-senha";

  let valid = !!(await readSession(request.cookies.get(SESSION_COOKIE)?.value));
  const setCookies: [string, string, number][] = [];

  if (!valid) {
    const auth = request.cookies.get(AUTH_COOKIE)?.value;
    if (auth) {
      const r = await refreshSession(auth);
      if (r) {
        valid = true;
        request.cookies.set(SESSION_COOKIE, r.session);
        setCookies.push([SESSION_COOKIE, r.session, AUTH_COOKIE_MAX_AGE]);
        if (r.authCookie !== auth) {
          request.cookies.set(AUTH_COOKIE, r.authCookie);
          setCookies.push([AUTH_COOKIE, r.authCookie, AUTH_COOKIE_MAX_AGE]);
        }
      } else {
        request.cookies.delete(AUTH_COOKIE);
        request.cookies.delete(SESSION_COOKIE);
        setCookies.push([AUTH_COOKIE, "", 0], [SESSION_COOKIE, "", 0]);
      }
    }
  }

  let response: NextResponse;
  if (!valid && !isPublic) {
    if (path.startsWith("/api/")) {
      response = NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    } else {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      response = NextResponse.redirect(url);
    }
  } else {
    response = NextResponse.next({ request });
  }
  for (const [name, value, maxAge] of setCookies) response.cookies.set(name, value, cookieOptions(maxAge));
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}


export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
