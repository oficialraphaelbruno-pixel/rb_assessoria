"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, MessageCircle } from "lucide-react";
import { registerOutreach } from "@/lib/admin/crm-actions";
import { cn } from "@/lib/utils";

/** Abre o WhatsApp com a mensagem e registra a abordagem no CRM. */
export function OutreachButton({ leadId, href, message, compact = false, editable = false }: { leadId: string; href: string | null; message: string; compact?: boolean; editable?: boolean }) {
  const [text, setText] = useState(message);
  const [done, setDone] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const link = href ? href.replace(/text=.*$/, `text=${encodeURIComponent(text)}`) : null;

  const go = () => {
    if (link) window.open(link, "_blank", "noopener,noreferrer");
    start(async () => { await registerOutreach(leadId, text); setDone(true); router.refresh(); });
  };

  return (
    <div className={cn(!compact && "space-y-2")}>
      {editable && <textarea value={text} onChange={(e) => setText(e.target.value)} rows={Math.max(5, text.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 75)), 1))} className="input text-sm" aria-label="Mensagem de abordagem" />}
      <div className="flex flex-wrap gap-2">
        {link ? (
          <button type="button" onClick={go} disabled={pending} className={cn("btn-primary", compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-xs")}>
            {done ? <Check className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}{done ? "Abordado" : compact ? "Abordar" : "Abrir WhatsApp com a mensagem"}
          </button>
        ) : <span className="text-xs text-mist-600">Sem celular: use “Buscar Instagram” e copie a mensagem.</span>}
        {!compact && (
          <button type="button" className="btn-ghost px-4 py-2 text-xs" onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            <Copy className="h-3.5 w-3.5" />{copied ? "Copiada!" : "Copiar mensagem"}
          </button>
        )}
        {!compact && !link && (
          <button type="button" onClick={() => start(async () => { await registerOutreach(leadId, text); setDone(true); router.refresh(); })} className="btn-ghost px-4 py-2 text-xs">Marcar como abordado</button>
        )}
      </div>
    </div>
  );
}
