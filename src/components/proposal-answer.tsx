"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Printer } from "lucide-react";

/** Aceite ou recusa pelo cliente. Só o navegador registra a visita: a prévia do WhatsApp não conta. */
export function ProposalAnswer({ token, version, aberta, aviso, whatsapp }: { token: string; version: number; aberta: boolean; aviso: string | null; whatsapp: string | null }) {
  const [estado, setEstado] = useState<"" | "enviando" | "aceita" | "recusada">("");
  const [recusar, setRecusar] = useState(false);
  const [erro, setErro] = useState("");
  const visto = useRef(false);
  const post = (body: unknown) => fetch(`/api/proposta/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  useEffect(() => { if (visto.current) return; visto.current = true; post({ acao: "ver" }).catch(() => {}); }); // uma vez por abertura

  async function enviar(body: unknown, fim: "aceita" | "recusada") {
    setErro(""); setEstado("enviando");
    const res = await post(body).catch(() => null);
    if (res?.ok) return setEstado(fim);
    setEstado("");
    setErro((await res?.json().catch(() => null))?.error ?? "Sem conexão. Tente de novo.");
  }

  const wa = whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn border border-[#0d3845]/25 hover:border-[#13a09b]">Falar no WhatsApp</a>;
  if (estado === "aceita") return <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6"><p className="flex items-center gap-2 text-lg font-bold text-emerald-800"><Check className="h-5 w-5" />Proposta aceita</p><p className="mt-2 text-sm text-emerald-800">A RB recebeu a sua confirmação e vai entrar em contato para combinar o pagamento e o início.</p></div>;
  if (estado === "recusada") return <p role="status" className="rounded-xl bg-[#eaf0f2] p-6 text-sm">Resposta registrada. Obrigado por avisar.</p>;
  return (
    <section className="space-y-5 print:hidden">
      {aviso && <p role="status" className="rounded-xl bg-[#eaf0f2] p-5 text-sm">{aviso}</p>}
      {aberta && !recusar && (
        <form className="rounded-xl border border-[#34b4b2] p-6" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); enviar({ acao: "aceitar", nome: f.get("nome"), versao: version, concordo: f.get("ok") === "on" }, "aceita"); }}>
          <h2 className="text-xl font-bold">Aceitar a proposta</h2>
          <label className="mt-4 block text-sm font-medium" htmlFor="pa-nome">Nome completo de quem aceita</label>
          <input id="pa-nome" name="nome" required minLength={3} maxLength={120} autoComplete="name" className="mt-1 w-full max-w-md rounded-xl border border-[#8aa1a8] px-4 py-3 text-base" />
          <label className="mt-4 flex max-w-xl items-start gap-3 text-sm"><input type="checkbox" name="ok" required className="mt-0.5 h-5 w-5 accent-[#13a09b]" />Li e concordo com as entregas, os valores e as condições desta proposta. Autorizo a RB a guardar meu nome e a data como registro do aceite.</label>
          {erro && <p role="alert" className="mt-3 text-sm text-red-600">{erro}</p>}
          <button disabled={estado === "enviando"} className="btn-primary mt-5">{estado === "enviando" && <Loader2 className="h-4 w-4 animate-spin" />}Aceitar proposta</button>
        </form>
      )}
      {aberta && recusar && (
        <form className="rounded-xl border border-[#d6e1e4] p-6" onSubmit={(e) => { e.preventDefault(); enviar({ acao: "recusar", motivo: new FormData(e.currentTarget).get("motivo") ?? "" }, "recusada"); }}>
          <label htmlFor="pa-motivo" className="text-sm font-medium">O que faltou para fechar? (opcional)</label>
          <textarea id="pa-motivo" name="motivo" rows={3} maxLength={600} className="mt-1 w-full rounded-xl border border-[#8aa1a8] px-4 py-3 text-base" />
          {erro && <p role="alert" className="mt-3 text-sm text-red-600">{erro}</p>}
          <div className="mt-4 flex flex-wrap gap-3"><button disabled={estado === "enviando"} className="btn-dark">Recusar proposta</button><button type="button" className="btn" onClick={() => setRecusar(false)}>Voltar</button></div>
        </form>
      )}
      <div className="flex flex-wrap gap-3">
        {wa}
        <button type="button" onClick={() => window.print()} className="btn border border-[#0d3845]/25 hover:border-[#13a09b]"><Printer className="h-4 w-4" />Salvar em PDF</button>
        {aberta && !recusar && <button type="button" onClick={() => setRecusar(true)} className="btn px-2 text-[#52676e] underline">Não quero seguir</button>}
      </div>
    </section>
  );
}
