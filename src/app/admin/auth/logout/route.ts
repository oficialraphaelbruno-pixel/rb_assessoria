import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { signOutAuth } from "@/lib/neon-auth";
import { AUTH_COOKIE, SESSION_COOKIE } from "@/lib/session";
import { sameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return new NextResponse("Origem inválida.", { status: 403 });
  const jar = await cookies();
  const auth = jar.get(AUTH_COOKIE)?.value;
  if (auth) await signOutAuth(auth);
  jar.delete(AUTH_COOKIE);
  jar.delete(SESSION_COOKIE);
  return NextResponse.redirect(new URL("/admin/login", req.url), { status: 303 });
}
