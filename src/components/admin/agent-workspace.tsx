"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { extrairContatos, salvarContatos, sugerirAbordagem } from "@/lib/admin/agent-actions";
import { promptPdf, textoDesconto, type Contato, type Sugestao } from "@/lib/captacao";
import { isLikelyMobile, outreachWhatsappLink } from "@/lib/outreach";
import { formatBRL } from "@/lib/utils";
import { CopyText } from "./copy-text";
import { OutreachButton } from "./outreach-button";
import { Panel } from "./page-header";

export interface AgentLead { id: string; name: string; company: string | null; city: string | null; segment: string | null; audience: string | null; phone: string | null; instagram_url: string | null; agent_suggestion: Sugestao | null }
export interface AgentItem { id: string; name: string; includes: string[] }
interface Linha extends Contato { sel: boolean; leadId?: string }
interface Props { inicial: AgentLead | null; recentes: AgentLead[]; itens: AgentItem[]; contato: { whatsapp: string; email: string; instagram: string } }

export function AgentWorkspace({ inicial, recentes, itens, contato }: Props) {
  const [entrada, setEntrada] = useState("");
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [leads, setLeads] = useState<AgentLead[]>(inicial ? [inicial] : []);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [fase, setFase] = useState<"" | "lendo" | "salvando">("");
  const [, start] = useTransition();

  const ler = () => { setErro(""); setAviso(""); setFase("lendo"); start(async () => {
    const r = await extrairContatos(entrada).catch(() => ({ ok: false as const, error: "Sem conexão. Tente de novo.", contatos: undefined, aviso: undefined }));
    setFase("");
    if (!r.ok) { setErro(r.error ?? "Não foi possível ler."); return; }
    setAviso(r.aviso ?? ""); setLinhas((r.contatos ?? []).map((c) => ({ ...c, sel: !c.leadId })));
  }); };
  const muda = (i: number, p: Partial<Linha>) => setLinhas((ls) => ls.map((l, k) => (k === i ? { ...l, ...p } : l)));
  const sel = linhas.filter((l) => l.sel);
  const salvar = () => { setErro(""); setFase("salvando"); start(async () => {
    const novos = sel.filter((l) => !l.leadId);
    const r = novos.length ? await salvarContatos(novos.map(({ nome, telefone, cidade, segmento, endereco, site, instagram, nota }) => ({ nome, telefone, cidade, segmento, endereco, site, instagram, nota }))).catch(() => ({ ok: false as const, error: "Sem conexão. Tente de novo.", ids: undefined })) : { ok: true as const, ids: [] as string[], error: undefined };
    setFase("");
    if (!r.ok || !r.ids) { setErro(r.error ?? "Não foi possível salvar."); return; }
    let n = 0;
    const ids = r.ids;
    setLeads(sel.map((l) => ({ id: l.leadId ?? ids[n++], name: l.nome, company: l.nome, city: l.cidade, segment: l.segmento, audience: null, phone: l.telefone, instagram_url: l.instagram, agent_suggestion: null })));
    setLinhas([]); setEntrada(""); setAviso("");
  }); };

  return (
    <div className="space-y-6">
      <Panel title="Colar do Google">
        <label htmlFor="ag-texto" className="text-sm text-mist-600">Link de uma empresa no Google Maps, ou o texto copiado de uma ficha ou de uma lista de resultados.</label>
        <textarea id="ag-texto" value={entrada} onChange={(e) => setEntrada(e.target.value)} rows={7} maxLength={14000} className="input mt-2 text-sm" placeholder={"Escolinha Exemplo\n4,8 (120) Escola de futebol\nBairro Exemplo, Belo Horizonte\n(31) 90000-0000"} />
        <details className="mt-2 text-sm text-mist-600"><summary className="cursor-pointer font-medium">Como trazer uma lista inteira</summary><p className="mt-2 max-w-2xl">No computador, pesquise no Google Maps, por exemplo “escolinha de futebol em Contagem”. Role a lista, selecione os resultados com o mouse, copie e cole aqui. O link de uma busca não traz os telefones: o Google bloqueia a leitura automática. Por isso o texto copiado funciona melhor.</p></details>
        <button type="button" onClick={ler} disabled={!!fase || entrada.trim().length < 4} className="btn-primary mt-4">{fase === "lendo" && <Loader2 className="h-4 w-4 animate-spin" />}{fase === "lendo" ? "Lendo contatos" : "Extrair contatos"}</button>
        {erro && <p role="alert" className="mt-3 text-sm text-red-600">{erro}</p>}
      </Panel>

      {linhas.length > 0 && (
        <Panel title={`Contatos encontrados (${linhas.length})`}>
          {aviso && <p role="status" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{aviso}</p>}
          <ul className="divide-y divide-mist-100">
            {linhas.map((l, i) => (
              <li key={i} className="flex gap-3 py-3">
                <input type="checkbox" checked={l.sel} onChange={(e) => muda(i, { sel: e.target.checked })} className="mt-3 h-5 w-5 accent-[#13a09b]" aria-label={`Incluir ${l.nome}`} />
                <div className="grid flex-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {([["nome", "Nome"], ["telefone", "Telefone"], ["segmento", "Segmento"], ["cidade", "Cidade"]] as const).map(([k, rot]) => <input key={k} value={l[k] ?? ""} onChange={(e) => muda(i, { [k]: e.target.value || null })} disabled={!!l.leadId} placeholder={rot} aria-label={`${rot} de ${l.nome}`} className="input text-sm" />)}
                  <p className="text-xs text-mist-600 sm:col-span-2 lg:col-span-4">{l.leadId ? <>Já está no CRM. <Link href={`/admin/leads/${l.leadId}`} className="font-semibold text-teal-600 hover:underline">Abrir ficha</Link></> : [l.nota && `Avaliação ${l.nota}`, l.endereco, l.site, l.telefone && !isLikelyMobile(l.telefone) && "telefone fixo"].filter(Boolean).join(", ")}</p>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" onClick={salvar} disabled={!sel.length || !!fase} className="btn-dark mt-4">{fase === "salvando" && <Loader2 className="h-4 w-4 animate-spin" />}Salvar {sel.length} no CRM</button>
        </Panel>
      )}

      {leads.map((l) => <LeadSuggestion key={l.id} lead={l} itens={itens} contato={contato} />)}

      {!leads.length && !linhas.length && recentes.length > 0 && (
        <Panel title="Últimas sugestões">
          <ul className="divide-y divide-mist-100">{recentes.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span><span className="font-medium">{r.company || r.name}</span><span className="block text-xs text-mist-600">{r.agent_suggestion?.servico}</span></span><button type="button" onClick={() => setLeads([r])} className="btn-ghost px-4 py-2 text-xs">Ver sugestão</button></li>)}</ul>
        </Panel>
      )}
    </div>
  );
}

function LeadSuggestion({ lead, itens, contato }: { lead: AgentLead; itens: AgentItem[]; contato: Props["contato"] }) {
  const [s, setS] = useState<Sugestao | null>(lead.agent_suggestion);
  const [nota, setNota] = useState("");
  const [erro, setErro] = useState("");
  const [valores, setValores] = useState(true);
  const [desc, setDesc] = useState(false);
  const [pending, start] = useTransition();
  const nome = lead.company || lead.name;
  const pedir = () => { setErro(""); start(async () => {
    const r = await sugerirAbordagem(lead.id, nota).catch(() => ({ ok: false as const, error: "Sem conexão. Tente de novo.", sugestao: undefined }));
    if (r.ok && r.sugestao) { setS(r.sugestao); setDesc(false); } else setErro(r.error ?? "Não foi possível gerar.");
  }); };
  const prompt = s ? promptPdf({ nome, cidade: lead.city, segmento: lead.segment, instagram: lead.instagram_url, s, inclui: itens.find((i) => i.id === s.itemId)?.includes ?? [], contato, comValores: valores, comDesconto: desc }) : "";
  return (
    <Panel title={nome} actions={<Link href={`/admin/leads/${lead.id}`} className="text-xs font-semibold text-teal-600 hover:underline">Abrir ficha</Link>}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={400} className="input flex-1 text-sm" placeholder="Algo que você notou? Ex.: não tem site, vai abrir inscrições em janeiro (opcional)" aria-label={`Observação sobre ${nome}`} />
        <button type="button" onClick={pedir} disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{pending ? "Pensando" : s ? "Sugerir de novo" : "Sugerir abordagem"}</button>
      </div>
      {erro && <p role="alert" className="mt-3 text-sm text-red-600">{erro}</p>}
      {s && (
        <div className="mt-6 space-y-6">
          {!s.comIA && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">A IA não respondeu. Esta é a sugestão padrão do segmento.</p>}
          <div className="grid gap-6 md:grid-cols-2">
            <div><h3 className="text-sm font-bold">Serviço para oferecer</h3><p className="mt-1 text-lg font-semibold">{s.servico}</p><p className="text-sm">{[s.setup && `${formatBRL(s.setup)} de implantação`, s.mensal && `${formatBRL(s.mensal)} por mês`].filter(Boolean).join(" + ")}</p><p className="mt-2 text-sm text-mist-600">{s.motivo}</p>{s.depois && <p className="mt-2 text-sm text-mist-600">Depois, ofereça: {s.depois}.</p>}</div>
            <div><h3 className="text-sm font-bold">Condição de desconto</h3>{s.desconto ? <><p className="mt-1 text-sm font-medium">{textoDesconto(s.desconto)}</p><p className="mt-1 text-sm text-mist-600">{s.desconto.motivo} Não passa do mínimo da sua tabela. Use só se a pessoa pedir ou travar no preço.</p></> : <p className="mt-1 text-sm text-mist-600">Não ofereça desconto neste caso.</p>}
              {s.objecao && <><h3 className="mt-4 text-sm font-bold">Se vier uma objeção</h3><p className="mt-1 text-sm text-mist-600">{s.objecao}</p></>}</div>
          </div>
          <div><h3 className="mb-2 text-sm font-bold">Mensagem de abordagem</h3><OutreachButton key={s.geradaEm} leadId={lead.id} href={isLikelyMobile(lead.phone) ? outreachWhatsappLink(lead, s.mensagem) : null} message={s.mensagem} editable /></div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/propostas/nova?lead=${lead.id}&item=${s.itemId}`} className="btn-dark px-4 py-2 text-xs">Criar proposta com estes valores</Link>
            {s.desconto && <Link href={`/admin/propostas/nova?lead=${lead.id}&item=${s.itemId}&desconto=1`} className="btn-ghost px-4 py-2 text-xs">Criar com o desconto</Link>}
          </div>
          <details className="rounded-xl border border-mist-200 p-4">
            <summary className="cursor-pointer text-sm font-bold">Prompt para o Claude criar o PDF</summary>
            <p className="mt-2 text-sm text-mist-600">Copie, cole em uma conversa nova no Claude e anexe a logo da RB. Confira o PDF antes de mandar.</p>
            <div className="my-3 flex flex-wrap gap-5 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={valores} onChange={(e) => setValores(e.target.checked)} />Mostrar valores</label>
              {s.desconto && <label className="flex items-center gap-2"><input type="checkbox" checked={desc} disabled={!valores} onChange={(e) => setDesc(e.target.checked)} />Incluir o desconto</label>}
            </div>
            <CopyText key={`${s.geradaEm}${valores}${desc}`} text={prompt} label="Prompt do PDF" />
          </details>
        </div>
      )}
    </Panel>
  );
}
