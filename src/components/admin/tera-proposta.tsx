"use client";
import { useState, useTransition } from "react";
import { CopyText } from "@/components/admin/copy-text";
import { saveTeraOffer } from "@/lib/admin/crm-actions";
import { ofertaTera, OPCOES, type OpcaoId, type Tabela } from "@/lib/tera/proposta";
import { cn, formatBRL, parseBRLToCents } from "@/lib/utils";

const campos = [["setup", "Implantação"], ["minimo", "Mínimo aceito"], ["mensal", "Mensalidade"]] as const;
const txt = (c: number) => (c ? (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) : "");
/** Combo Yakumo (27 peças) do cardápio, usado só como exemplo de conta. */
const COMBO = 6250;

/** Valores sugeridos por opção; a mensagem de oferta acompanha a escolha. */
export function TeraProposta({ leadId, inicial, escolhida }: { leadId: string; inicial: Tabela; escolhida: OpcaoId }) {
  const [op, setOp] = useState(escolhida);
  const [v, setV] = useState(() => Object.fromEntries(OPCOES.map((o) => [o.id, { setup: txt(inicial[o.id].setup), minimo: txt(inicial[o.id].minimo), mensal: txt(inicial[o.id].mensal) }])) as Record<OpcaoId, Record<"setup" | "minimo" | "mensal", string>>);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  const num = (id: OpcaoId) => { const f = (s: string) => Math.max(0, parseBRLToCents(s) ?? 0); return { setup: f(v[id].setup), minimo: f(v[id].minimo), mensal: f(v[id].mensal) }; };
  const a = num(op);
  const salvar = () => start(async () => {
    const r = await saveTeraOffer(leadId, op, Object.fromEntries(OPCOES.map((o) => [o.id, num(o.id)])) as Tabela);
    setMsg({ ok: r.ok, t: r.ok ? r.message ?? "Salvo." : r.error ?? "Não foi possível salvar." });
  });

  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="Opção da proposta" className="grid gap-3 sm:grid-cols-3">
        {OPCOES.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={op === o.id} onClick={() => { setOp(o.id); setMsg(null); }} className={cn("flex flex-col rounded-xl border p-4 text-left", op === o.id ? "border-turq-500 ring-2 ring-turq-500" : "border-mist-200")}>
            <span className="text-sm font-semibold text-navy-800">{o.nome}</span>
            <span className="mt-1 text-sm text-navy-800">{formatBRL(num(o.id).setup)}<br />+ {formatBRL(num(o.id).mensal)} por mês</span>
            <span className="mt-2 text-xs text-mist-600">{o.para}</span>
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-mist-600">{o.inclui.map((i) => <li key={i}>{i}</li>)}</ul>
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {campos.map(([k, l]) => <div key={k}><label className="label" htmlFor={`tp-${k}`}>{l} (R$)</label><input id={`tp-${k}`} inputMode="decimal" className="input" value={v[op][k]} onChange={(e) => { setV({ ...v, [op]: { ...v[op], [k]: e.target.value } }); setMsg(null); }} /></div>)}
      </div>
      {a.mensal > 0 && <p className="text-sm text-mist-600">Em 12 meses: <strong>{formatBRL(a.setup + 12 * a.mensal)}</strong>. Para a conversa: a mensalidade equivale à venda de {Math.ceil(a.mensal / COMBO)} combos Yakumo de {formatBRL(COMBO)} no mês (venda, não lucro).</p>}
      {a.minimo > a.setup && <p className="text-sm text-red-600">O mínimo está maior que a implantação.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary px-4 py-2 text-xs" onClick={salvar} disabled={pending || a.minimo > a.setup}>{pending ? "Salvando…" : "Salvar valores"}</button>
        <p role="status" className={cn("text-xs", msg && !msg.ok ? "text-red-600" : "text-mist-600")}>{msg?.t ?? "O mínimo é só para você e não entra na mensagem."}</p>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-navy-800">Mensagem com a oferta, para depois da demonstração</h3>
        <CopyText key={`${op}-${a.setup}-${a.mensal}`} text={ofertaTera(op, a)} label="Oferta completa" />
      </div>
    </div>
  );
}
