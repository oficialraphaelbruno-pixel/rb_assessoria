import { NextResponse } from "next/server";
import { publicJwks } from "@/lib/db/jwt";

/** Chave PÚBLICA (sem a parte privada) para a Data API do Neon validar os tokens. */
export function GET() {
  const raw = process.env.DATA_API_JWT_PRIVATE_KEY;
  if (!raw) return NextResponse.json({ keys: [] }, { status: 503 });
  return NextResponse.json(publicJwks(raw), { headers: { "cache-control": "public, max-age=300" } });
}
