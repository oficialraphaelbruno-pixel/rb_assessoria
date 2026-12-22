import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { Stat } from "@/components/admin/stat";
import { SingleBarChart } from "@/components/admin/charts";
import { currentMonth, financeSummary, MONTHS } from "@/lib/finance";
import { SOURCE_LABEL, STAGES } from "@/lib/admin/crm-constants";
import { formatBRL } from "@/lib/utils";
import { OutreachButton } from "@/components/admin/outreach-button";
import { followupMessage, isLikelyMobile, OUTREACH_LABEL, outreachKind, outreachMessage, outreachWhatsappLink } from "@/lib/outreach";
import { getSettings } from "@/lib/content";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ periodo?: string; erro?: string }> }) {
  const staff = await requireStaff();
  const { periodo = "30", erro } = await searchParams;
  const db = await createClient();

  if (staff.role !== "admin") {
    const [{ count: services }, { count: clients }, { count: media }] = await Promise.all([
      db.from("services").select("id", { count: "exact", head: true }),
      db.from("portfolio_clients").select("id", { count: "exact", head: true }),
      db.from("media").select("id", { count: "exact", head: true }),
    ]);
    return (
      <>
        <PageHeader title={`Olá${staff.full_name ? `, ${staff.full_name}` : ""}!`} description="Você tem acesso ao gerenciamento de conteúdo do site." />
        <div className="grid gap-4 sm:grid-cols-3">
          <Link href="/admin/servicos"><Stat label="Serviços" value={String(services ?? 0)} /></Link>
          <Link href="/admin/portfolio"><Stat label="Clientes & Projetos" value={String(clients ?? 0)} /></Link>
          <Link href="/admin/midia"><Stat label="Imagens na biblioteca" value={String(media ?? 0)} /></Link>
        </div>
      </>
    );
  }

  const days = ["7", "30", "90", "365"].includes(periodo) ? Number(periodo) : 30;
  const since = new Date(Date.now() - days * 864e5).toISOString();
  const prevSince = new Date(Date.now() - 2 * days * 864e5).toISOString();
  const yearAgo = new Date(); yearAgo.setUTCMonth(yearAgo.getUTCMonth() - 11, 1);

  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const [{ data: queueRaw }, siteSettings] = await Promise.all([
    db.from("leads").select("id, name, company, city, segment, audience, phone, priority").eq("stage", "novo").eq("no_whatsapp", false).is("next_followup_at", null).not("phone", "is", null).limit(600),
    getSettings(),
  ]);
  const prioRank = (p: string | null) => (p === "alta" ? 0 : p === "media" ? 1 : 2);
  const queue = (queueRaw ?? []).sort((a, b) => prioRank(a.priority) - prioRank(b.priority) || Number(isLikelyMobile(b.phone)) - Number(isLikelyMobile(a.phone))).slice(0, 5);
  const sender = (siteSettings.founder.name || "Raphael").split(" ")[0];
  const { data: followups } = await db.from("leads").select("id, name, company, phone, next_followup_at, stage, city, segment, audience").lte("next_followup_at", today)
    .not("stage", "in", "(fechado,perdido)").order("next_followup_at").limit(15);
  const { data: sent } = followups?.length ? await db.from("lead_activities").select("lead_id").eq("kind", "whatsapp").in("lead_id", followups.map((f) => f.id)).limit(500) : { data: [] };
  const enviadas = (id: string) => (sent ?? []).filter((a) => a.lead_id === id).length;
  const [{ data: leads }, { count: prevLeads }, { data: leads12 }, { count: crmActive }, { count: projActive }, { count: projDone }, { count: chats }, { count: handoffs }, fin] = await Promise.all([
    db.from("leads").select("source, stage, service, created_at").gte("created_at", since),
    db.from("leads").select("id", { count: "exact", head: true }).gte("created_at", prevSince).lt("created_at", since),
    db.from("leads").select("created_at").gte("created_at", yearAgo.toISOString()),
    db.from("crm_clients").select("id", { count: "exact", head: true }).eq("status", "ativo"),
    db.from("projects").select("id", { count: "exact", head: true }).eq("status", "ativo"),
    db.from("projects").select("id", { count: "exact", head: true }).eq("status", "concluido"),
    db.from("chat_conversations").select("id", { count: "exact", head: true }).gte("created_at", since),
    db.from("chat_conversations").select("id", { count: "exact", head: true }).eq("needs_human", true),
    financeSummary(db, currentMonth()),
  ]);
  const L = leads ?? [];
  const growth = prevLeads ? Math.round(((L.length - prevLeads) / prevLeads) * 100) : null;
  const won = L.filter((l) => l.stage === "fechado").length;
  const count = (key: "source" | "service") => {
    const m = new Map<string, number>();
    L.forEach((l) => { const k = (l[key] as string) || "Não informado"; m.set(k, (m.get(k) ?? 0) + 1); });
    return [...m.entries()].map(([name, value]) => ({ name: key === "source" ? SOURCE_LABEL[name] ?? name : name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  };
  const monthly = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(yearAgo); d.setUTCMonth(yearAgo.getUTCMonth() + i);
    const key = d.toISOString().slice(0, 7);
    return { name: `${MONTHS[d.getUTCMonth()]}`, value: (leads12 ?? []).filter((l) => l.created_at.slice(0, 7) === key).length };
  });
  const overdue = fin.overdueReceivable.reduce((s, t) => s + t.amount_cents, 0);

  return (
    <>
      <PageHeader title="Dashboard" description="Visão geral comercial, financeira e do atendimento."
        actions={<div className="flex gap-1">{[["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"], ["365", "12 meses"]].map(([v, l]) => (
          <Link key={v} href={`?periodo=${v}`} className={`rounded-lg px-3 py-2 text-sm ${String(days) === v ? "bg-navy-800 text-white" : "bg-white"}`}>{l}</Link>))}</div>} />
      {erro === "permissao" && <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Você não tem permissão para acessar aquela área.</p>}
      {!!followups?.length && (
        <Panel title={`Retornos para hoje (${followups.length})`} className="mb-6 border-amber-200">
          <ul className="divide-y divide-mist-100 text-sm">
            {followups.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/admin/leads/${f.id}`} className="font-medium hover:text-teal-600">{f.name}{f.company ? ` — ${f.company}` : ""}</Link>
                <span className="flex items-center gap-3">
                  <span className={f.next_followup_at! < today ? "text-red-600" : "text-amber-700"}>{f.next_followup_at! < today ? "Atrasado desde " : "Hoje · "}{f.next_followup_at!.split("-").reverse().join("/")}</span>
                  {f.stage === "contato" && <OutreachButton leadId={f.id} href={isLikelyMobile(f.phone) ? outreachWhatsappLink(f, followupMessage(f, sender, enviadas(f.id))) : null} message={followupMessage(f, sender, enviadas(f.id))} compact />}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {queue.length > 0 && (
        <Panel title="Prospecção de hoje" className="mb-6" actions={<Link href="/admin/abordar" className="btn-primary px-3 py-1.5 text-xs">Abrir a fila de hoje</Link>}>
          <p className="-mt-2 mb-3 text-xs text-mist-600">Leads novos, prioridade alta e celulares primeiro. “Abordar” abre o WhatsApp com a mensagem do segmento e registra o contato.</p>
          <ul className="divide-y divide-mist-100 text-sm">
            {queue.map((l) => {
              const msg = outreachMessage(l, sender);
              return (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0">
                    <Link href={`/admin/leads/${l.id}`} className="font-medium hover:text-teal-600">{l.company || l.name}</Link>
                    <span className="block text-xs text-mist-600">{[l.segment || OUTREACH_LABEL[outreachKind(l)], l.city, isLikelyMobile(l.phone) ? "celular" : "fixo"].filter(Boolean).join(" · ")}{l.priority === "alta" && <span className="ml-1 font-semibold text-red-600">· alta</span>}</span>
                  </span>
                  <OutreachButton leadId={l.id} href={isLikelyMobile(l.phone) ? outreachWhatsappLink(l, msg) : null} message={msg} compact />
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/leads"><Stat label={`Leads (${days} dias)`} value={String(L.length)} hint={growth == null ? "Sem período anterior para comparar" : `${growth >= 0 ? "+" : ""}${growth}% vs. período anterior`} tone="dark" /></Link>
        <Stat label="Solicitações de orçamento" value={String(L.filter((l) => l.source === "site").length)} hint={`${won} lead(s) fechado(s) no período`} />
        <Link href="/admin/clientes"><Stat label="Clientes ativos" value={String(crmActive ?? 0)} hint={`MRR ${formatBRL(fin.mrr)}`} /></Link>
        <Link href="/admin/projetos"><Stat label="Projetos" value={`${projActive ?? 0} ativos`} hint={`${projDone ?? 0} concluídos`} /></Link>
        <Link href="/admin/financeiro"><Stat label="Receita do mês (prevista)" value={formatBRL(fin.incomeExpected)} hint={`Recebido: ${formatBRL(fin.incomeReceived)}`} /></Link>
        <Link href="/admin/financeiro/lancamentos?tipo=receita&status=previsto"><Stat label="Contas a receber" value={formatBRL(fin.incomeExpected - fin.incomeReceived)} hint={overdue ? `${formatBRL(overdue)} vencido` : "Nada vencido"} tone={overdue ? "bad" : "default"} /></Link>
        <Link href="/admin/financeiro/lancamentos?tipo=despesa"><Stat label="Contas a pagar (mês)" value={formatBRL(fin.expenseExpected - fin.expensePaid)} hint={`Pago: ${formatBRL(fin.expensePaid)}`} /></Link>
        <Link href="/admin/chatbot/conversas"><Stat label={`Conversas com IA (${days} dias)`} value={String(chats ?? 0)} hint={handoffs ? `${handoffs} aguardando humano` : "Fila humana vazia"} /></Link>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Leads por mês (12 meses)" className="xl:col-span-2"><SingleBarChart data={monthly} label="Leads" /></Panel>
        <Panel title="Funil (período)">
          <ul className="space-y-2">
            {STAGES.map((s) => {
              const n = L.filter((l) => l.stage === s.value).length;
              const pct = L.length ? (n / L.length) * 100 : 0;
              return (
                <li key={s.value}>
                  <div className="flex justify-between text-sm"><span>{s.label}</span><span className="font-semibold">{n}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-mist-100"><div className="h-2 rounded-full bg-turq-400" style={{ width: `${pct}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Origem dos leads"><SingleBarChart data={count("source")} label="Leads" horizontal /></Panel>
        <Panel title="Serviços mais procurados" className="xl:col-span-2"><SingleBarChart data={count("service")} label="Leads" horizontal /></Panel>
      </div>
    </>
  );
}
