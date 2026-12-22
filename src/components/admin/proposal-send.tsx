"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, MessageCircle } from "lucide-react";
import { sendProposal } from "@/lib/admin/proposal-actions";

/** Libera o link e só então mostra os botões de envio: assim o cliente nunca recebe um link fechado. */
export function ProposalSend({ id, url, message, href, liberada }: { id: string; url: string; message: string; href: string | null; liberada: boolean }) {
  const [text, setText] = useState(message);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const copiar = (t: string, ok: string) => navigator.clipboard.writeText(t).then(() => setAviso(ok));
  if (!liberada) return (
    <div>
      <p className="mb-3 text-sm text-mist-600">Confira a prévia abaixo. Ao liberar, o link passa a abrir para o cliente e o lead vai para a etapa de proposta.</p>
      <button type="button" disabled={pending} className="btn-primary" onClick={() => start(async () => { const r = await sendProposal(id).catch(() => ({ ok: false as const, error: "Sem conexão. Tente de novo." })); if (!r.ok) setErro(r.error ?? "Não foi possível liberar."); else router.refresh(); })}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Liberar link</button>
      {erro && <p role="alert" className="mt-3 text-sm text-red-600">{erro}</p>}
    </div>
  );
  return (
    <div className="space-y-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={7} className="input text-sm" aria-label="Mensagem com o link" />
      <div className="flex flex-wrap gap-2">
        {href && <a href={href.replace(/text=.*$/, `text=${encodeURIComponent(text)}`)} target="_blank" rel="noopener noreferrer" className="btn-primary px-4 py-2 text-xs"><MessageCircle className="h-3.5 w-3.5" />Enviar pelo WhatsApp</a>}
        <button type="button" onClick={() => copiar(text, "Mensagem copiada.")} className="btn-ghost px-4 py-2 text-xs"><Copy className="h-3.5 w-3.5" />Copiar mensagem</button>
        <button type="button" onClick={() => copiar(url, "Link copiado.")} className="btn-ghost px-4 py-2 text-xs"><Copy className="h-3.5 w-3.5" />Copiar link</button>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn-ghost px-4 py-2 text-xs">Abrir como cliente</a>
      </div>
      <p role="status" className="text-sm text-mist-600">{aviso || "“Abrir como cliente” conta como uma visualização."}</p>
    </div>
  );
}
