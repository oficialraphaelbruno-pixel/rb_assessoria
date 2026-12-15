import { NextResponse } from "next/server";

/** Links antigos (Supabase) de recuperação: leva ao login para pedir um novo link. */
export async function GET(req: Request) {
  return NextResponse.redirect(new URL("/admin/login", req.url));
}
