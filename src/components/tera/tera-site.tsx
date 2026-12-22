"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, MapPin, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import {
  aplicarAjustes, DIAS, gravarLS, grupoPendente, hora, LS, lerLS, mensagemPedido, precoUnitario, reais, selecaoVazia, situacao, subtotal,
  TERA, TERA_BAIRROS, TERA_HORARIOS, TERA_MENU, textoOpcoes, total, type Ajustes, type LinhaPedido, type Pedido, type Selecao, type TeraItem,
} from "@/lib/tera/data";
import { Salmao, TeraFaixa } from "./tera-base";

const foto = (k: string) => `/clientes/tera/pratos/${k}.webp`;
const ancora = (n: string) => "c-" + n.normalize("NFD").replace(/[^a-zA-Z]+/g, "").toLowerCase();
const acha = (nome: string) => TERA_MENU.flatMap((c) => c.items).find((i) => i.n.startsWith(nome))?.img ?? "";

/** Compartimentos da caixa de abertura: cada um leva à sua parte do cardápio. */
const CAIXA = [
  { cat: "Combos Tera", rot: "Combos", img: acha("Hokkaido"), cls: "col-span-2 row-span-2" },
  { cat: "Temaki", rot: "Temaki", img: acha("Temaki Sake"), cls: "" },
  { cat: "Hot", rot: "Hot", img: acha("Hot Tera"), cls: "" },
  { cat: "Poke", rot: "Poke", img: acha("Monte seu Poke"), cls: "" },
  { cat: "Nigirizushi", rot: "Nigiri", img: acha("Nigirizushi Salmão (2"), cls: "" },
  { cat: "Uramaki", rot: "Uramaki", img: acha("Uramaki Tera"), cls: "" },
];

function Preco({ i }: { i: TeraItem }) {
  return i.promo ? <span className="block font-bold"><span className="mr-2 font-normal text-[var(--cinza)] line-through">{reais(i.p)}</span>{reais(i.promo)}</span> : <span className="block font-bold">{reais(i.p)}</span>;
}

function Passo({ valor, menos, mais, bloqueia, rotulo }: { valor: number; menos: () => void; mais: () => void; bloqueia?: boolean; rotulo: string }) {
  const b = "grid h-10 w-10 place-items-center rounded-md border-[1.5px] border-black disabled:opacity-30";
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={b} onClick={menos} disabled={valor <= 0} aria-label={`Tirar ${rotulo}`}><Minus className="h-4 w-4" /></button>
      <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{valor}</span>
      <button type="button" className={b} onClick={mais} disabled={bloqueia} aria-label={`Adicionar ${rotulo}`}><Plus className="h-4 w-4" /></button>
    </div>
  );
}

function Prato({ item, fechar, adicionar }: { item: TeraItem; fechar: () => void; adicionar: (l: LinhaPedido) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sel, setSel] = useState<Selecao>(() => selecaoVazia(item));
  const [qtd, setQtd] = useState(1);
  const [obs, setObs] = useState("");
  useEffect(() => { ref.current?.showModal(); }, []);
  const muda = (gi: number, f: (a: number[]) => number[]) => setSel((s) => s.map((a, i) => (i === gi ? f(a) : a)));
  const falta = grupoPendente(item, sel);
  const unit = precoUnitario(item, sel);
  return (
    <dialog ref={ref} className="prato overflow-y-auto" onClose={fechar} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-labelledby="prato-nome">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.img && <img src={foto(item.img)} alt="" className="h-60 w-full object-cover" />}
        <button type="button" onClick={() => ref.current?.close()} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-white shadow" aria-label="Fechar"><X className="h-5 w-5" /></button>
        <div className="p-5">
          <h2 id="prato-nome" className="pr-12 text-2xl font-bold">{item.n}</h2>
          {item.d && <p className="mt-1 text-[var(--cinza)]">{item.d}</p>}
          <div className="mt-2 text-lg"><Preco i={item} /></div>
          {item.g?.map((g, gi) => {
            const n = sel[gi].reduce((a, b) => a + b, 0);
            const regra = g.min === 0 ? `Opcional, até ${g.max}` : g.min === g.max ? `Escolha ${g.min}` : `Escolha de ${g.min} a ${g.max}`;
            return (
              <fieldset key={gi} className="mt-6">
                <legend className="flex w-full items-baseline justify-between gap-3 border-b-2 border-black pb-1"><span className="font-bold">{g.n}</span><span className="text-sm text-[var(--cinza)]">{regra}{g.max > 1 && n > 0 ? ` (${n})` : ""}</span></legend>
                {g.o.map(([nome, preco], oi) => {
                  const v = sel[gi][oi];
                  const txt = <span>{nome}{preco > 0 && <span className="ml-2 text-[var(--cinza)]">+ {reais(preco)}</span>}</span>;
                  if (g.max === 1) return (
                    <label key={oi} className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border-b border-[var(--linha)] py-2">
                      {txt}<input type={g.min ? "radio" : "checkbox"} name={`g${gi}`} checked={v === 1} onChange={() => muda(gi, (a) => a.map((_, k) => (k === oi ? (g.min ? 1 : v ? 0 : 1) : 0)))} className="h-5 w-5 accent-black" />
                    </label>
                  );
                  return (
                    <div key={oi} className="flex min-h-11 items-center justify-between gap-3 border-b border-[var(--linha)] py-1.5">
                      {txt}<Passo valor={v} rotulo={nome} bloqueia={n >= g.max} menos={() => muda(gi, (a) => a.map((x, k) => (k === oi ? x - 1 : x)))} mais={() => muda(gi, (a) => a.map((x, k) => (k === oi ? x + 1 : x)))} />
                    </div>
                  );
                })}
              </fieldset>
            );
          })}
          <label className="mt-6 block font-bold">Observação<textarea className="campo mt-1 font-normal" rows={2} maxLength={200} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: sem cebolinha" /></label>
        </div>
      </div>
      <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[var(--linha)] bg-white p-4">
        <Passo valor={qtd} rotulo="uma unidade" menos={() => setQtd((q) => Math.max(1, q - 1))} mais={() => setQtd((q) => q + 1)} />
        <button type="button" className="bt flex-1" disabled={!!falta} onClick={() => { adicionar({ id: item.id, n: item.n, qtd, unit, opcoes: textoOpcoes(item, sel), obs: obs.trim() || undefined }); ref.current?.close(); }}>
          {falta ? `Falta escolher: ${falta.toLowerCase()}` : `Adicionar ${reais(unit * qtd)}`}
        </button>
      </div>
    </dialog>
  );
}

const vazio = { nome: "", telefone: "", tipo: "entrega" as Pedido["tipo"], bairro: "", endereco: "", pagamento: "", troco: "" };

function Carrinho({ itens, setItens, fechar }: { itens: LinhaPedido[]; setItens: (l: LinhaPedido[]) => void; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [f, setF] = useState(vazio);
  const [erro, setErro] = useState("");
  const [feito, setFeito] = useState<Pedido | null>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const taxa = f.tipo === "entrega" ? TERA_BAIRROS.find(([n]) => n === f.bairro)?.[1] ?? 0 : 0;
  const sub = subtotal(itens);
  const campo = (k: keyof typeof vazio) => ({ value: f[k], onChange: (e: { target: { value: string } }) => { setErro(""); setF((x) => ({ ...x, [k]: e.target.value })); } });

  const finalizar = () => {
    if (sub < TERA.minimo) return setErro(`O pedido mínimo é ${reais(TERA.minimo)}. Faltam ${reais(TERA.minimo - sub)}.`);
    if (f.nome.trim().length < 2) return setErro("Informe seu nome.");
    if (f.telefone.replace(/\D/g, "").length < 10) return setErro("Informe um telefone com DDD.");
    if (f.tipo === "entrega" && !f.bairro) return setErro("Escolha o bairro da entrega.");
    if (f.tipo === "entrega" && f.endereco.trim().length < 5) return setErro("Informe rua e número.");
    if (!f.pagamento) return setErro("Escolha a forma de pagamento.");
    const pedidos = lerLS<Pedido[]>(LS.pedidos, []);
    const n = pedidos.reduce((m, p) => Math.max(m, Number(p.id) || 0), 100) + 1;
    const p: Pedido = {
      id: String(n), em: new Date().toISOString(), nome: f.nome.trim(), telefone: f.telefone.trim(), tipo: f.tipo, taxa, itens, status: "novo", pagamento: f.pagamento,
      ...(f.tipo === "entrega" ? { bairro: f.bairro, endereco: f.endereco.trim() } : {}), ...(f.pagamento === "Dinheiro" && f.troco.trim() ? { troco: f.troco.trim() } : {}),
    };
    gravarLS(LS.pedidos, [p, ...pedidos]);
    setFeito(p); setItens([]);
  };

  const msg = feito ? mensagemPedido(feito) : "";
  return (
    <dialog ref={ref} className="gaveta overflow-y-auto" onClose={fechar} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-labelledby="carrinho-tit">
      <div className="p-5">
        <div className="flex items-center justify-between"><h2 id="carrinho-tit" className="text-2xl font-bold">{feito ? `Pedido ${feito.id} pronto` : "Seu pedido"}</h2>
          <button type="button" onClick={() => ref.current?.close()} className="grid h-11 w-11 place-items-center" aria-label="Fechar"><X className="h-5 w-5" /></button></div>

        {feito ? (
          <div className="mt-4">
            <p>É assim que o pedido chega no WhatsApp do restaurante. Ele também já entrou no painel de demonstração.</p>
            <pre className="mt-4 whitespace-pre-wrap rounded-md bg-[var(--salmao-claro)] p-4 font-[inherit] text-[15px] leading-relaxed">{msg}</pre>
            <div className="mt-4 grid gap-2">
              <a className="bt" href="/admin/modelo/tera-sushi/painel">Ver o pedido no painel</a>
              <a className="bt bt-claro" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer">Testar no meu WhatsApp</a>
              <button type="button" className="bt bt-claro" onClick={() => { navigator.clipboard.writeText(msg).then(() => setCopiado(true)); }}>{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copiado ? "Pedido copiado" : "Copiar pedido"}</button>
            </div>
            <p className="mt-4 text-sm text-[var(--cinza)]">Nesta proposta, nada é enviado ao Tera: o teste abre o WhatsApp para você escolher o contato.</p>
          </div>
        ) : itens.length === 0 ? (
          <p className="mt-6 text-[var(--cinza)]">Ainda não tem nada aqui. Escolha um prato no cardápio para começar.</p>
        ) : (
          <>
            <ul className="mt-3">
              {itens.map((l, i) => (
                <li key={i} className="flex justify-between gap-4 border-b border-[var(--linha)] py-3">
                  <div className="min-w-0"><p className="font-bold">{l.n}</p>{l.opcoes.map((o) => <p key={o} className="text-sm text-[var(--cinza)]">{o}</p>)}{l.obs && <p className="text-sm text-[var(--cinza)]">Obs.: {l.obs}</p>}<p className="mt-1">{reais(l.unit * l.qtd)}</p></div>
                  <Passo valor={l.qtd} rotulo={l.n} menos={() => setItens(l.qtd === 1 ? itens.filter((_, k) => k !== i) : itens.map((x, k) => (k === i ? { ...x, qtd: x.qtd - 1 } : x)))} mais={() => setItens(itens.map((x, k) => (k === i ? { ...x, qtd: x.qtd + 1 } : x)))} />
                </li>
              ))}
            </ul>
            <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); finalizar(); }} noValidate>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Como receber">
                {(["entrega", "retirada"] as const).map((t) => <button key={t} type="button" role="radio" aria-checked={f.tipo === t} onClick={() => setF((x) => ({ ...x, tipo: t }))} className={`bt ${f.tipo === t ? "" : "bt-claro"}`}>{t === "entrega" ? "Receber em casa" : "Retirar no Tera"}</button>)}
              </div>
              <label className="block font-bold">Nome<input className="campo mt-1 font-normal" autoComplete="name" {...campo("nome")} /></label>
              <label className="block font-bold">Telefone<input className="campo mt-1 font-normal" type="tel" autoComplete="tel" placeholder="(31) 90000-0000" {...campo("telefone")} /></label>
              {f.tipo === "entrega" && <>
                <label className="block font-bold">Bairro<select className="campo mt-1 font-normal" {...campo("bairro")}><option value="">Escolha o bairro</option>{TERA_BAIRROS.map(([n, v]) => <option key={n} value={n}>{n} ({reais(v)})</option>)}</select></label>
                <label className="block font-bold">Rua, número e complemento<input className="campo mt-1 font-normal" autoComplete="street-address" {...campo("endereco")} /></label>
              </>}
              <label className="block font-bold">Pagamento<select className="campo mt-1 font-normal" {...campo("pagamento")}><option value="">Escolha como pagar</option>{TERA.pagamentos.map((p) => <option key={p}>{p}</option>)}</select></label>
              {f.pagamento === "Dinheiro" && <label className="block font-bold">Troco para quanto?<input className="campo mt-1 font-normal" placeholder="Deixe em branco se não precisar" {...campo("troco")} /></label>}
              <dl className="space-y-1 border-t-2 border-black pt-3">
                <div className="flex justify-between"><dt>Subtotal</dt><dd>{reais(sub)}</dd></div>
                {f.tipo === "entrega" && <div className="flex justify-between"><dt>Entrega</dt><dd>{f.bairro ? reais(taxa) : "escolha o bairro"}</dd></div>}
                <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd>{reais(sub + taxa)}</dd></div>
              </dl>
              {erro && <p role="alert" className="rounded-md bg-[#fde7e4] p-3 font-bold text-[#8f1d10]">{erro}</p>}
              <button className="bt w-full">Finalizar pedido</button>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}

export function TeraSite() {
  const [ajustes, setAjustes] = useState<Ajustes>({});
  const [itens, setItensState] = useState<LinhaPedido[]>([]);
  const [aberto, setAberto] = useState<TeraItem | null>(null);
  const [carrinho, setCarrinho] = useState(false);
  const [busca, setBusca] = useState("");
  const [sit, setSit] = useState<ReturnType<typeof situacao> | null>(null);
  const [bairro, setBairro] = useState("");
  useEffect(() => { setAjustes(lerLS<Ajustes>(LS.ajustes, {})); setItensState(lerLS<LinhaPedido[]>(LS.carrinho, [])); setSit(situacao()); const t = setInterval(() => setSit(situacao()), 60000); return () => clearInterval(t); }, []);
  const setItens = (l: LinhaPedido[]) => { setItensState(l); gravarLS(LS.carrinho, l); };
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cats = useMemo(() => {
    const q = norm(busca.trim());
    const c = aplicarAjustes(TERA_MENU, ajustes);
    return q ? c.map((x) => ({ ...x, items: x.items.filter((i) => norm(`${x.n} ${i.n} ${i.d ?? ""}`).includes(q)) })).filter((x) => x.items.length) : c;
  }, [busca, ajustes]);
  const n = itens.reduce((t, l) => t + l.qtd, 0);
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${TERA.endereco} ${TERA.cep}`)}`;

  return (
    <div className="tera">
      <TeraFaixa atual="site" />
      <header className="sticky top-0 z-30 border-b border-[var(--linha)] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <a href="#topo" aria-label="Tera Sushi, início"><img src="/clientes/tera/logo.svg" alt="Tera Sushi" width={62} height={60} /></a>
          <p className="hidden items-center gap-2 text-sm sm:flex"><span className={`h-2.5 w-2.5 rounded-full ${sit?.aberto ? "bg-[#1f8a4c]" : "bg-[var(--cinza)]"}`} />{sit?.texto ?? "Terça a domingo, a partir das 18h"}</p>
          <button type="button" className="bt" onClick={() => setCarrinho(true)}><ShoppingBag className="h-4 w-4" />{n ? `${n} ${n === 1 ? "item" : "itens"}, ${reais(subtotal(itens))}` : "Meu pedido"}</button>
        </div>
      </header>

      <main id="topo">
        <section className="relative overflow-hidden bg-[var(--salmao)]">
          <Salmao />
          <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1fr_1.1fr] lg:py-16">
            <div>
              <h1 className="tera-titulo text-[clamp(2.5rem,6.4vw,4.6rem)]">Bonito, suculento e fresco</h1>
              <p className="mt-5 max-w-md text-lg font-bold">Combos, temakis e hots do Tera na sua casa, em São Benedito e mais de 50 bairros da região.</p>
              <div className="mt-7 flex flex-wrap gap-3"><a href="#cardapio" className="bt">Ver o cardápio</a><a href="#entrega" className="bt bt-claro">Consultar taxa de entrega</a></div>
            </div>
            <nav aria-label="Partes do cardápio" className="grid grid-cols-3 gap-2 rounded-lg bg-black p-2 sm:gap-3 sm:p-3">
              {CAIXA.map((c) => (
                <a key={c.cat} href={`#${ancora(c.cat)}`} className={`relative block overflow-hidden rounded-[3px] ${c.cls}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={foto(c.img)} alt="" className="aspect-square h-full w-full object-cover" />
                  <span className="absolute bottom-0 left-0 bg-white px-2 py-1 text-sm font-bold">{c.rot}</span>
                </a>
              ))}
            </nav>
          </div>
        </section>

        <section id="cardapio" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="tera-titulo text-4xl">Cardápio</h2>
            <label className="relative w-full sm:w-80"><span className="sr-only">Buscar no cardápio</span><Search className="absolute left-3 top-3 h-5 w-5 text-[var(--cinza)]" /><input type="search" className="campo pl-10" style={{ paddingLeft: "2.5rem" }} placeholder="Buscar prato ou ingrediente" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
          </div>
        </section>
        <nav aria-label="Categorias" className="cats sticky top-[77px] z-20 mt-5 overflow-x-auto border-y border-[var(--linha)] bg-white">
          <ul className="mx-auto flex max-w-6xl gap-6 whitespace-nowrap px-4">{cats.map((c) => <li key={c.n}><a href={`#${ancora(c.n)}`} className="block py-3 font-bold hover:text-[#a84a08]">{c.n}</a></li>)}</ul>
        </nav>
        <div className="mx-auto max-w-6xl px-4 pb-16">
          {cats.length === 0 && <p className="py-12">Nada encontrado para “{busca}”. Tente “salmão”, “hot” ou “temaki”.</p>}
          {cats.map((c) => (
            <section key={c.n} id={ancora(c.n)} className="scroll-mt-32 pt-10">
              <h3 className="text-2xl font-bold">{c.n}</h3>
              <ul className="mt-3 grid gap-x-10 md:grid-cols-2">
                {c.items.map((i) => {
                  const pausado = !!ajustes[i.id]?.pausado;
                  return (
                    <li key={i.id} className="border-t border-[var(--linha)]">
                      <button type="button" disabled={pausado} onClick={() => setAberto(i)} className="group flex w-full items-start justify-between gap-4 py-4 text-left disabled:opacity-50">
                        <span className="min-w-0">
                          <span className="block text-lg font-bold leading-snug group-hover:underline">{i.n}</span>
                          {i.d && <span className="mt-1 line-clamp-3 block text-[15px] leading-snug text-[var(--cinza)]">{i.d}</span>}
                          <span className="mt-2 block">{pausado ? "Esgotado hoje" : <Preco i={i} />}</span>
                        </span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {i.img && <img src={foto(i.img)} alt="" loading="lazy" className="h-28 w-28 shrink-0 rounded-md object-cover" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        <section id="entrega" className="scroll-mt-20 bg-[var(--salmao-claro)]">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 md:grid-cols-2">
            <div>
              <h2 className="tera-titulo text-3xl">Entrega e retirada</h2>
              <label className="mt-5 block font-bold">Seu bairro<select className="campo mt-1 font-normal" value={bairro} onChange={(e) => setBairro(e.target.value)}><option value="">Escolha para ver a taxa</option>{TERA_BAIRROS.map(([x]) => <option key={x}>{x}</option>)}</select></label>
              <p className="mt-3 min-h-7 text-lg" aria-live="polite">{bairro && <>Entrega em {bairro}: <strong>{reais(TERA_BAIRROS.find(([x]) => x === bairro)![1])}</strong></>}</p>
              <ul className="mt-3 space-y-1"><li>Pedido mínimo de {reais(TERA.minimo)}</li><li>Entrega em {TERA.prazo}</li><li>Retirada no restaurante, sem taxa</li><li>{TERA.pagamentos.join(", ")}</li></ul>
            </div>
            <div>
              <h2 className="tera-titulo text-3xl">Onde e quando</h2>
              <p className="mt-5">{TERA.endereco}</p>
              <a className="mt-2 inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4" href={mapa} target="_blank" rel="noopener noreferrer"><MapPin className="h-4 w-4" />Abrir no mapa</a>
              <table className="mt-3 w-full max-w-sm"><tbody>{[1, 2, 3, 4, 5, 6, 0].map((d) => { const h = TERA_HORARIOS[d]; return <tr key={d} className={sit?.dia === d ? "font-bold" : ""}><th scope="row" className="py-1 text-left font-[inherit]">{DIAS[d]}</th><td className="py-1 text-right">{h ? `${hora(h[0])} às ${hora(h[1])}` : "Fechado"}</td></tr>; })}</tbody></table>
            </div>
          </div>
        </section>
      </main>
      <footer className="bg-black text-white"><div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-8"><p className="font-bold">Tera Sushi, WhatsApp {TERA.telefone}</p><p>Site por RB Assessoria &amp; Comunicação</p></div></footer>
      {aberto && <Prato key={aberto.id} item={aberto} fechar={() => setAberto(null)} adicionar={(l) => setItens([...itens, l])} />}
      {carrinho && <Carrinho itens={itens} setItens={setItens} fechar={() => setCarrinho(false)} />}
    </div>
  );
}
