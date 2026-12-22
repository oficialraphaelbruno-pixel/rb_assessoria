"use client";
import { useEffect, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { gravarLS, LS, lerLS, reais, selecaoVazia, precoUnitario, TERA_BAIRROS, TERA_MENU, total, type Ajustes, type Pedido, type StatusPedido } from "@/lib/tera/data";
import { TeraFaixa } from "./tera-base";

interface Despesa { id: string; em: string; oque: string; valor: number; exemplo?: boolean }
const ABAS = ["Pedidos", "Financeiro", "Cardápio", "Clientes"] as const;
const COLUNAS: { s: StatusPedido; t: string; prox?: StatusPedido; acao?: string }[] = [
  { s: "novo", t: "Novos", prox: "preparo", acao: "Começar preparo" },
  { s: "preparo", t: "Em preparo", prox: "entrega", acao: "Saiu ou está pronto" },
  { s: "entrega", t: "Saiu ou pronto", prox: "concluido", acao: "Entregue e pago" },
];
const diaBR = (iso: string | Date) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
const centavos = (v: string) => { const n = Number(v.replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

/** Pedidos fictícios de uma semana, com pratos e preços reais do cardápio. */
function exemplos(): { pedidos: Pedido[]; despesas: Despesa[] } {
  const pratos = TERA_MENU.slice(0, 9).flatMap((c) => c.items), pag = ["Pix", "Cartão de crédito", "Pix", "Dinheiro", "Cartão de débito"];
  const pedidos: Pedido[] = [];
  for (let d = 6; d >= 0; d--) for (let k = 0; k < 3 + ((d * 5) % 4); k++) {
    const x = d * 7 + k * 3, a = pratos[(x * 5) % pratos.length], b = pratos[(x * 3 + 8) % pratos.length], bairro = TERA_BAIRROS[(x * 7) % TERA_BAIRROS.length], entrega = k % 4 !== 3;
    const em = new Date(Date.now() - d * 864e5 - k * 17 * 6e4), c = (x % 9) + 1;
    pedidos.push({
      id: `E${pedidos.length + 1}`, em: em.toISOString(), nome: `Cliente exemplo ${c}`, telefone: `(31) 90000-000${c}`, tipo: entrega ? "entrega" : "retirada", ...(entrega ? { bairro: bairro[0], endereco: "Rua de exemplo, 100" } : {}),
      pagamento: pag[x % pag.length], taxa: entrega ? bairro[1] : 0, status: d === 0 ? (["novo", "preparo", "entrega"] as const)[k % 3] : "concluido", exemplo: true,
      itens: [{ id: a.id, n: a.n, qtd: 1, unit: precoUnitario(a, selecaoVazia(a)), opcoes: [] }, { id: b.id, n: b.n, qtd: 1 + (k % 2), unit: precoUnitario(b, selecaoVazia(b)), opcoes: [] }],
    });
  }
  const despesas = [["Peixes", 42000, 5], ["Embalagens", 11500, 3], ["Gás", 13000, 1]].map(([oque, valor, d]) => ({ id: `ex-${oque}`, oque: `${oque} (exemplo)`, valor: valor as number, em: new Date(Date.now() - (d as number) * 864e5).toISOString(), exemplo: true }));
  return { pedidos: pedidos.reverse(), despesas };
}

function Barras({ dados, valor }: { dados: [string, number][]; valor: (n: number) => string }) {
  const max = Math.max(1, ...dados.map((d) => d[1]));
  if (!dados.length) return <p className="mt-3 text-[var(--cinza)]">Sem pedidos concluídos no período.</p>;
  return <ul className="mt-3 space-y-3">{dados.map(([n, v]) => <li key={n}><div className="flex justify-between gap-4"><span>{n}</span><strong className="whitespace-nowrap">{valor(v)}</strong></div><div className="mt-1 h-2 rounded-sm bg-[var(--salmao)]" style={{ width: `${(v / max) * 100}%` }} /></li>)}</ul>;
}

export function TeraPainel() {
  const [aba, setAba] = useState<(typeof ABAS)[number]>("Pedidos");
  const [pedidos, setP] = useState<Pedido[]>([]);
  const [despesas, setD] = useState<Despesa[]>([]);
  const [ajustes, setA] = useState<Ajustes>({});
  const [dias, setDias] = useState(7);
  const [cat, setCat] = useState(TERA_MENU[0].n);
  const [nova, setNova] = useState({ oque: "", valor: "" });
  const [erro, setErro] = useState("");
  useEffect(() => {
    const ler = () => { setP(lerLS<Pedido[]>(LS.pedidos, [])); setD(lerLS<Despesa[]>(LS.despesas, [])); setA(lerLS<Ajustes>(LS.ajustes, {})); };
    ler(); window.addEventListener("storage", ler); return () => window.removeEventListener("storage", ler);
  }, []);
  const salvaP = (p: Pedido[]) => { setP(p); gravarLS(LS.pedidos, p); };
  const salvaD = (d: Despesa[]) => { setD(d); gravarLS(LS.despesas, d); };
  const salvaA = (id: string, x: Ajustes[string]) => { const n = { ...ajustes, [id]: { ...ajustes[id], ...x } }; setA(n); gravarLS(LS.ajustes, n); };
  const status = (id: string, s: StatusPedido) => salvaP(pedidos.map((p) => (p.id === id ? { ...p, status: s } : p)));
  const temExemplo = pedidos.some((p) => p.exemplo) || despesas.some((d) => d.exemplo);
  const alternaExemplo = () => {
    const pr = pedidos.filter((p) => !p.exemplo), dr = despesas.filter((d) => !d.exemplo);
    if (temExemplo) { salvaP(pr); salvaD(dr); } else { const e = exemplos(); salvaP([...pr, ...e.pedidos]); salvaD([...dr, ...e.despesas]); }
  };

  const fin = useMemo(() => {
    const validos = new Set(Array.from({ length: dias }, (_, i) => diaBR(new Date(Date.now() - i * 864e5))));
    const ok = pedidos.filter((p) => p.status === "concluido" && validos.has(diaBR(p.em)));
    const abertos = pedidos.filter((p) => !["concluido", "cancelado"].includes(p.status) && validos.has(diaBR(p.em)));
    const desp = despesas.filter((d) => validos.has(diaBR(d.em)));
    const soma = (f: (p: Pedido) => [string, number][]) => { const m = new Map<string, number>(); ok.forEach((p) => f(p).forEach(([k, v]) => m.set(k, (m.get(k) ?? 0) + v))); return [...m].sort((a, b) => b[1] - a[1]); };
    const recebido = ok.reduce((t, p) => t + total(p), 0), gasto = desp.reduce((t, d) => t + d.valor, 0);
    return { n: ok.length, recebido, gasto, desp, taxas: ok.reduce((t, p) => t + p.taxa, 0), ticket: ok.length ? Math.round(recebido / ok.length) : 0, receber: abertos.reduce((t, p) => t + total(p), 0),
      pag: soma((p) => [[p.pagamento, total(p)]]), pratos: soma((p) => p.itens.map((i) => [i.n, i.qtd])).slice(0, 6), bairros: soma((p) => [[p.bairro ?? "Retirada", 1]]).slice(0, 6) };
  }, [pedidos, despesas, dias]);

  const clientes = useMemo(() => {
    const m = new Map<string, { nome: string; tel: string; n: number; gasto: number; ultimo: string }>();
    pedidos.filter((p) => p.status !== "cancelado").forEach((p) => { const k = p.telefone.replace(/\D/g, ""), c = m.get(k); m.set(k, { nome: c?.nome ?? p.nome, tel: p.telefone, n: (c?.n ?? 0) + 1, gasto: (c?.gasto ?? 0) + (p.status === "concluido" ? total(p) : 0), ultimo: c && c.ultimo > p.em ? c.ultimo : p.em }); });
    return [...m.values()].sort((a, b) => b.gasto - a.gasto);
  }, [pedidos]);

  return (
    <div className="tera">
      <TeraFaixa atual="painel" />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/clientes/tera/logo.svg" alt="Tera Sushi" width={66} height={64} /><h1 className="text-2xl font-bold">Painel do restaurante</h1>
          </div>
          <button type="button" className="bt bt-claro" onClick={alternaExemplo}>{temExemplo ? "Tirar dados de exemplo" : "Carregar dados de exemplo"}</button>
        </div>
        <p className="mt-3 text-[var(--cinza)]">Demonstração: os pedidos ficam só neste navegador. Faça um pedido no site do cliente e ele aparece aqui.{temExemplo && " Há pedidos fictícios carregados."}</p>
        <div role="tablist" aria-label="Áreas do painel" className="cats mt-5 flex gap-6 overflow-x-auto border-b-2 border-black">
          {ABAS.map((a) => <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)} className={`min-h-11 whitespace-nowrap px-1 font-bold ${aba === a ? "border-b-4 border-[var(--salmao)]" : "text-[var(--cinza)]"}`}>{a}</button>)}
        </div>

        {aba === "Pedidos" && (
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {COLUNAS.map((c) => {
              const l = pedidos.filter((p) => p.status === c.s);
              return (
                <section key={c.s}>
                  <h2 className="text-lg font-bold">{c.t} ({l.length})</h2>
                  {!l.length && <p className="mt-3 text-[var(--cinza)]">Nenhum pedido aqui.</p>}
                  {l.map((p) => (
                    <article key={p.id + p.em} className="mt-3 rounded-md border-[1.5px] border-black p-4">
                      <div className="flex justify-between gap-2"><h3 className="font-bold">Pedido {p.id}</h3><time className="text-[var(--cinza)]">{new Date(p.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })}</time></div>
                      <p>{p.nome}, {p.telefone}</p>
                      <ul className="my-2 border-y border-[var(--linha)] py-2">{p.itens.map((i, k) => <li key={k}><strong>{i.qtd}x {i.n}</strong>{i.opcoes.map((o) => <span key={o} className="block text-sm text-[var(--cinza)]">{o}</span>)}{i.obs && <span className="block text-sm font-bold text-[#a84a08]">Obs.: {i.obs}</span>}</li>)}</ul>
                      <p>{p.tipo === "entrega" ? `Entregar: ${p.endereco}, ${p.bairro}` : "Retirada no balcão"}</p>
                      <p>{p.pagamento}{p.troco ? `, troco para ${p.troco}` : ""}: <strong>{reais(total(p))}</strong></p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button className="bt flex-1 text-sm" onClick={() => status(p.id, c.prox!)}>{c.acao}</button>
                        <button className="bt bt-claro text-sm" onClick={() => status(p.id, "cancelado")}>Cancelar</button>
                      </div>
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
        )}

        {aba === "Financeiro" && (
          <div className="mt-6">
            <label className="flex items-center gap-3 font-bold">Período<select className="campo max-w-52 font-normal" style={{ width: "auto" }} value={dias} onChange={(e) => setDias(Number(e.target.value))}><option value={1}>Hoje</option><option value={7}>Últimos 7 dias</option><option value={30}>Últimos 30 dias</option></select></label>
            <div className="mt-6 grid gap-10 md:grid-cols-2">
              <section>
                <h2 className="text-lg font-bold">Resultado</h2>
                <dl className="mt-3 [&>div]:flex [&>div]:justify-between [&>div]:border-b [&>div]:border-[var(--linha)] [&>div]:py-2">
                  <div><dt>Pedidos entregues e pagos</dt><dd>{fin.n}</dd></div><div><dt>Recebido</dt><dd>{reais(fin.recebido)}</dd></div><div><dt>Despesas lançadas</dt><dd>- {reais(fin.gasto)}</dd></div>
                  <div className="text-xl font-bold"><dt>Sobrou</dt><dd>{reais(fin.recebido - fin.gasto)}</dd></div>
                  <div><dt>Ticket médio</dt><dd>{reais(fin.ticket)}</dd></div><div><dt>Taxas de entrega (dentro do recebido)</dt><dd>{reais(fin.taxas)}</dd></div><div><dt>Ainda em andamento</dt><dd>{reais(fin.receber)}</dd></div>
                </dl>
                <p className="mt-2 text-sm text-[var(--cinza)]">Só entra como recebido o pedido marcado como “Entregue e pago”.</p>
              </section>
              <section>
                <h2 className="text-lg font-bold">Despesas</h2>
                <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const v = centavos(nova.valor); if (!nova.oque.trim() || !v) return setErro("Preencha o que foi e um valor maior que zero."); setErro(""); salvaD([{ id: crypto.randomUUID(), em: new Date().toISOString(), oque: nova.oque.trim(), valor: v }, ...despesas]); setNova({ oque: "", valor: "" }); }}>
                  <input className="campo flex-1" style={{ minWidth: "9rem" }} aria-label="O que foi" placeholder="Ex.: embalagens" value={nova.oque} onChange={(e) => setNova({ ...nova, oque: e.target.value })} />
                  <input className="campo" style={{ width: "7.5rem" }} aria-label="Valor" inputMode="decimal" placeholder="R$ 0,00" value={nova.valor} onChange={(e) => setNova({ ...nova, valor: e.target.value })} /><button className="bt">Lançar</button>
                </form>
                {erro && <p role="alert" className="mt-2 font-bold text-[#8f1d10]">{erro}</p>}
                <ul className="mt-2">{fin.desp.map((d) => <li key={d.id} className="flex items-center justify-between gap-3 border-b border-[var(--linha)] py-1"><span>{d.oque}, {diaBR(d.em).slice(0, 5)}</span><span className="flex items-center gap-1">{reais(d.valor)}<button className="grid h-11 w-11 place-items-center" aria-label={`Apagar ${d.oque}`} onClick={() => salvaD(despesas.filter((x) => x.id !== d.id))}><Trash2 className="h-4 w-4" /></button></span></li>)}</ul>
              </section>
              <section><h2 className="text-lg font-bold">Recebido por forma de pagamento</h2><Barras dados={fin.pag} valor={reais} /></section>
              <section><h2 className="text-lg font-bold">Pratos mais pedidos</h2><Barras dados={fin.pratos} valor={(n) => `${n}x`} /></section>
              <section><h2 className="text-lg font-bold">De onde vêm os pedidos</h2><Barras dados={fin.bairros} valor={(n) => `${n} ${n === 1 ? "pedido" : "pedidos"}`} /></section>
            </div>
          </div>
        )}

        {aba === "Cardápio" && (
          <div className="mt-6">
            <label className="block max-w-sm font-bold">Categoria<select className="campo mt-1 font-normal" value={cat} onChange={(e) => setCat(e.target.value)}>{TERA_MENU.map((c) => <option key={c.n}>{c.n}</option>)}</select></label>
            <p className="mt-3 text-[var(--cinza)]">O que você mudar aqui muda no site na hora.</p>
            <ul className="mt-3">{TERA_MENU.find((c) => c.n === cat)!.items.map((i) => {
              const a = ajustes[i.id] ?? {}, atual = a.preco ?? i.promo ?? i.p;
              return (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--linha)] py-3">
                  <span className={`min-w-48 flex-1 font-bold ${a.pausado ? "text-[var(--cinza)] line-through" : ""}`}>{i.n}</span>
                  <label className="flex items-center gap-2">Preço<input key={atual} className="campo" style={{ width: "7rem" }} inputMode="decimal" defaultValue={(atual / 100).toFixed(2).replace(".", ",")} onBlur={(e) => { const v = centavos(e.target.value); if (v && v !== atual) salvaA(i.id, { preco: v }); else e.target.value = (atual / 100).toFixed(2).replace(".", ","); }} /></label>
                  <button className={`bt text-sm ${a.pausado ? "" : "bt-claro"}`} style={{ minWidth: "10rem" }} onClick={() => salvaA(i.id, { pausado: !a.pausado })}>{a.pausado ? "Voltar a vender" : "Marcar esgotado"}</button>
                </li>
              );
            })}</ul>
          </div>
        )}

        {aba === "Clientes" && (
          <div className="mt-6 overflow-x-auto">
            {!clientes.length ? <p className="text-[var(--cinza)]">Quem fizer pedido pelo site aparece aqui, com histórico e total gasto.</p> : (
              <table className="w-full min-w-[34rem]"><thead><tr className="border-b-2 border-black text-left"><th className="py-2">Cliente</th><th>Telefone</th><th className="text-right">Pedidos</th><th className="text-right">Total pago</th><th className="text-right">Último pedido</th></tr></thead>
                <tbody>{clientes.map((c) => <tr key={c.tel} className="border-b border-[var(--linha)]"><td className="py-2.5 font-bold">{c.nome}</td><td>{c.tel}</td><td className="text-right tabular-nums">{c.n}</td><td className="text-right tabular-nums">{reais(c.gasto)}</td><td className="text-right tabular-nums">{diaBR(c.ultimo)}</td></tr>)}</tbody></table>)}
          </div>
        )}
      </div>
    </div>
  );
}
