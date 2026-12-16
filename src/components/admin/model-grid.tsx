"use client";
import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DemoModel } from "@/lib/demo-models";
import { ICONS } from "./demo-icons";

type Card = Pick<DemoModel, "slug" | "segment" | "category" | "pitch" | "brand" | "description" | "icon" | "theme" | "heroImage">;

/** Cartões dos modelos com filtro por segmento. */
export function ModelGrid({ models, categories }: { models: Card[]; categories: readonly string[] }) {
  const [cat, setCat] = useState<string>("Todos");
  const list = cat === "Todos" ? models : models.filter((m) => m.category === cat);
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por segmento">
        {["Todos", ...categories].map((c) => {
          const n = c === "Todos" ? models.length : models.filter((m) => m.category === c).length;
          return (
            <button key={c} type="button" role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={cn("rounded-full border px-3.5 py-1.5 text-sm transition", cat === c ? "border-navy-800 bg-navy-800 text-white" : "border-mist-200 bg-white text-mist-600 hover:border-navy-800")}>
              {c} <span className="opacity-60">({n})</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((m) => {
          const I = ICONS[m.icon];
          return (
            <div key={m.slug} className="card flex flex-col overflow-hidden p-0">
              <Link href={`/admin/modelo/${m.slug}`} target="_blank" className="relative flex h-36 items-center justify-center overflow-hidden" style={{ background: m.theme.gradient }} aria-label={`Abrir modelo ${m.segment}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m.heroImage && <img src={m.heroImage} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="relative grid h-14 w-14 place-items-center rounded-full shadow-lg ring-4 ring-white/30" style={{ background: m.theme.primary, color: m.theme.onPrimary }}><I className="h-7 w-7" /></span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-mist-600">{m.category}</p>
                <h2 className="mt-1 text-lg font-bold text-navy-800">{m.segment}</h2>
                <p className="mt-2 text-sm text-mist-600">{m.description}</p>
                <p className="mt-3 flex gap-2 rounded-lg bg-mist-50 p-3 text-xs text-mist-600"><Lightbulb className="h-4 w-4 shrink-0 text-teal-600" /><span><strong>Argumento:</strong> {m.pitch}</span></p>
                <Link href={`/admin/modelo/${m.slug}`} target="_blank" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:underline">Abrir modelo <ExternalLink className="h-4 w-4" /></Link>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
