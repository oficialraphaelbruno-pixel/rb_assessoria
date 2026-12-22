"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { saveProposal, type ProposalInput } from "@/lib/admin/proposal-actions";
import { formatBRL, parseBRLToCents } from "@/lib/utils";

export interface CatalogItem { id: string; kind: string; name: string; includes: string[]; setup_cents: number | null; month_cents: number | null; min_setup_cents: number | null; min_month_cents: number | null }
interface Linha { key: number; nome: string; inclui: string; setup: string; mensal: string }
const reais = (c: number) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");
let seq = 1;

export function ProposalForm({ id, inicial, catalogo, aviso }: { id: string | null; inicial: ProposalInput; catalogo: CatalogItem[]; aviso?: string }) {
  const [f, setF] = useState(inicial);
  const [linhas, setLinhas] = useState<Linha[]>(() => inicial.items.map((i) => ({ key: seq++, nome: i.nome, inclui: i.inclui.join("\n"), setup: reais(i.setup), mensal: reais(i.mensal) })));
  const [erro, setErro] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const muda = (k: number, p: Partial<Linha>) => setLinhas((ls) => ls.map((l) => (l.key === k ? { ...l, ...p } : l)));
  const cents = (s: string) => parseBRLToCents(s) ?? 0;
  const total = linhas.reduce((t, l) => ({ s: t.s + cents(l.setup), m: t.m + cents(l.mensal) }), { s: 0, m: 0 });
  const adicionar = (v: string) => {
    const c = catalogo.find((x) => x.id === v);
    setLinhas((ls) => [...ls, { key: seq++, nome: c?.name ?? "", inclui: c?.includes.join("\n") ?? "", setup: reais(c?.setup_cents ?? 0), mensal: reais(c?.month_cents ?? 0) }]);
    if (c && !f.title) setF({ ...f, title: c.name });
    if (c?.kind === "mensal" && !f.minMonths) setF((x) => ({ ...x, minMonths: 3 }));
  };
  const abaixo = (l: Linha) => {
    const c = catalogo.find((x) => x.name === l.nome);
    return c ? [c.min_setup_cents != null && cents(l.setup) < c.min_setup_cents && `implantação mínima ${formatBRL(c.min_setup_cents)}`, c.min_month_cents != null && cents(l.mensal) < c.min_month_cents && `mensalidade mínima ${formatBRL(c.min_month_cents)}`].filter(Boolean).join(" e ") : "";
  };
  const salvar = () => { setErro(""); start(async () => {
    const r = await saveProposal(id, { ...f, items: linhas.map((l) => ({ nome: l.nome, inclui: l.inclui.split("\n"), setup: cents(l.setup), mensal: cents(l.mensal) })) }).catch(() => ({ ok: false as const, error: "Sem conexão. Tente de novo.", id: undefined }));
    if (!r.ok) { setErro(r.error ?? "Não foi possível salvar."); return; }
    router.push(`/admin/propostas/${r.id}`); router.refresh();
  }); };
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
      {aviso && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{aviso}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Cliente<input required value={f.clientName} onChange={(e) => setF({ ...f, clientName: e.target.value })} className="input mt-1" /></label>
        <label className="label">Título<input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="input mt-1" placeholder="Ex.: Site e agendamento" /></label>
        <label className="label sm:col-span-2">Abertura<textarea value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} rows={3} className="input mt-1" /></label>
      </div>
      <fieldset className="space-y-4">
        <legend className="mb-2 font-bold">Itens</legend>
        {linhas.map((l) => (
          <div key={l.key} className="space-y-3 rounded-xl border border-mist-200 p-4">
            <div className="flex gap-2"><input required value={l.nome} onChange={(e) => muda(l.key, { nome: e.target.value })} className="input" placeholder="Nome do item" aria-label="Nome do item" /><button type="button" onClick={() => setLinhas((ls) => ls.filter((x) => x.key !== l.key))} className="btn px-3" aria-label={`Remover ${l.nome || "item"}`}><Trash2 className="h-4 w-4" /></button></div>
            <label className="label">Entregas, uma por linha<textarea value={l.inclui} onChange={(e) => muda(l.key, { inclui: e.target.value })} rows={Math.max(3, l.inclui.split("\n").length)} className="input mt-1 text-sm" /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="label">Implantação (R$)<input inputMode="decimal" value={l.setup} onChange={(e) => muda(l.key, { setup: e.target.value })} className="input mt-1" placeholder="0,00" /></label>
              <label className="label">Mensalidade (R$)<input inputMode="decimal" value={l.mensal} onChange={(e) => muda(l.key, { mensal: e.target.value })} className="input mt-1" placeholder="0,00" /></label>
            </div>
            {abaixo(l) && <p role="status" className="text-sm text-amber-700">Abaixo da sua tabela: {abaixo(l)}. Você pode salvar assim mesmo.</p>}
          </div>
        ))}
        <select value="" onChange={(e) => e.target.value && adicionar(e.target.value)} className="input max-w-md" aria-label="Adicionar item"><option value="">Adicionar item</option>{catalogo.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="livre">Item em branco</option></select>
        <p className="font-semibold">Total: {formatBRL(total.s)} de implantação + {formatBRL(total.m)} por mês</p>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Vale até<input type="date" required value={f.validUntil} onChange={(e) => setF({ ...f, validUntil: e.target.value })} className="input mt-1" /></label>
        <label className="label">Permanência mínima (meses)<input type="number" min={0} max={36} value={f.minMonths} onChange={(e) => setF({ ...f, minMonths: Number(e.target.value) })} className="input mt-1" /></label>
        <label className="label sm:col-span-2">Condições<textarea value={f.conditions} onChange={(e) => setF({ ...f, conditions: e.target.value })} rows={6} className="input mt-1" /></label>
      </div>
      {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
      <button disabled={pending || !linhas.length} className="btn-primary">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Salvar proposta</button>
    </form>
  );
}
