"use client";
import { useState } from "react";
import { Copy } from "lucide-react";

/** Texto editável com botão de copiar. */
export function CopyText({ text, label }: { text: string; label: string }) {
  const [v, setV] = useState(text);
  const [ok, setOk] = useState(false);
  return (
    <div className="space-y-2">
      <textarea value={v} onChange={(e) => setV(e.target.value)} rows={v.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 75)), 1)} className="input text-sm" aria-label={label} />
      <button type="button" className="btn-ghost px-4 py-2 text-xs" onClick={() => navigator.clipboard.writeText(v).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); })}><Copy className="h-3.5 w-3.5" />{ok ? "Copiada!" : "Copiar mensagem"}</button>
    </div>
  );
}
