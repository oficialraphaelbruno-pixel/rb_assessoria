import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { CopyText } from "@/components/admin/copy-text";
import { OutreachButton } from "@/components/admin/outreach-button";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { createClient } from "@/lib/db/server";
import { outreachWhatsappLink } from "@/lib/outreach";
import { abordagemTera, ARGUMENTOS_TERA, ATENDIMENTO_TERA, ESCOPO_TERA, MENSAGENS_TERA, OBJECOES_TERA, PERGUNTAS_TERA, retornoTera } from "@/lib/tera/abordagem";
import { TeraProposta } from "@/components/admin/tera-proposta";
import { lerDicas, lerTabela, MERCADO, PREFIXO, PREFIXO_DICAS, type Tabela } from "@/lib/tera/proposta";
import { TERA } from "@/lib/tera/data";

export const metadata = { title: "Tera Sushi" };

const Pares = ({ itens }: { itens: string[][] }) => <dl className="space-y-3 text-sm">{itens.map(([t, d]) => <div key={t}><dt className="font-semibold text-navy-800">{t}</dt><dd className="text-mist-600">{d}</dd></div>)}</dl>;
const Lista = ({ t, itens }: { t: string; itens: string[] }) => <div><h3 className="text-sm font-semibold text-navy-800">{t}</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-mist-600">{itens.map((i) => <li key={i}>{i}</li>)}</ul></div>;

/** Central de prospecção do Tera Sushi: demonstração, mensagens e roteiro. */
export default async function TeraPage() {
  await requireStaff();
  const db = await createClient();
  const [{ data: lead }, settings] = await Promise.all([db.from("leads").select("id,stage").eq("company", TERA.nome).order("created_at").limit(1).maybeSingle(), getSettings()]);
  const ultima = (prefixo: string) => lead ? db.from("lead_activities").select("content").eq("lead_id", lead.id).like("content", `${prefixo}%`).order("created_at", { ascending: false }).limit(1).maybeSingle() : { data: null };
  const [{ data: salva }, { data: notas }] = await Promise.all([ultima(PREFIXO), ultima(PREFIXO_DICAS)]);
  const dicas = lerDicas(notas?.content);
  const zero = { setup: 0, minimo: 0, mensal: 0 };
  const proposta = lerTabela(salva?.content) ?? { tabela: { site: zero, painel: zero, completo: zero } as Tabela, escolhida: "painel" as const };
  const [interesse, depois] = MENSAGENS_TERA();
  const quem = (settings.founder.name || "Raphael").split(" ")[0];
  const zap = (m: string) => outreachWhatsappLink({ name: TERA.nome, company: TERA.nome, city: null, segment: null, audience: null, phone: TERA.whatsapp }, m);
  const jaFalou = lead && lead.stage !== "novo";
  const bloco = (titulo: string, msg: string, ativa: boolean) => <Panel title={titulo}>{lead && ativa ? <OutreachButton leadId={lead.id} href={zap(msg)} message={msg} editable /> : <CopyText text={msg} label={titulo} />}</Panel>;

  return (
    <>
      <PageHeader title="Tera Sushi" back={{ href: "/admin/modelos", label: "Modelos de site" }} description={`Prospecto prioritário. WhatsApp ${TERA.telefone}, ${TERA.endereco}.`}
        actions={<>
          <Link href="/admin/modelo/tera-sushi" target="_blank" className="btn-primary px-4 py-2 text-xs">Abrir o site <ExternalLink className="h-3.5 w-3.5" /></Link>
          <Link href="/admin/modelo/tera-sushi/painel" target="_blank" className="btn-ghost px-4 py-2 text-xs">Abrir o painel do restaurante</Link>
          {lead && <Link href={`/admin/leads/${lead.id}`} className="btn-ghost px-4 py-2 text-xs">Ver lead</Link>}
        </>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {bloco("Mensagem de abordagem", abordagemTera(quem), !jaFalou)}
          {bloco("Retorno, se não responderem", retornoTera(quem), lead?.stage === "contato")}
          <Panel title={interesse.t}><CopyText text={interesse.m} label={interesse.t} /></Panel>
          {lead && <Panel title="Valores sugeridos e oferta">
            <TeraProposta leadId={lead.id} inicial={proposta.tabela} escolhida={proposta.escolhida} />
            <p className="mt-4 text-xs text-mist-600">{MERCADO}</p>
          </Panel>}
          <Panel title={depois.t}><CopyText text={depois.m} label={depois.t} /></Panel>
          <Panel title="Respostas para objeções"><Pares itens={OBJECOES_TERA} /></Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Por que faz sentido para eles"><Pares itens={ARGUMENTOS_TERA} /></Panel>
          <Panel title="Roteiro da demonstração">
            <ol className="list-decimal space-y-2 pl-5 text-sm text-mist-600">
              <li>Abra o painel do restaurante e carregue os dados de exemplo.</li><li>No site, monte um combo Hokkaido com molhos e finalize o pedido.</li><li>Volte ao painel: o pedido aparece em “Novos”. Leve até “Entregue e pago”.</li><li>Abra o Financeiro e mostre o valor somado.</li><li>Marque um prato como esgotado e mostre o site mudando.</li>
            </ol>
          </Panel>
          {dicas.length > 0 && <Panel title="Como negociar o valor"><Pares itens={dicas} /></Panel>}
          <Panel title="Perguntas para fazer"><ul className="list-disc space-y-2 pl-5 text-sm text-mist-600">{PERGUNTAS_TERA.map((p) => <li key={p}>{p}</li>)}</ul></Panel>
          <Panel title="Como atender depois do sim"><Pares itens={ATENDIMENTO_TERA} /></Panel>
          <Panel title="O que prometer"><div className="space-y-4"><Lista t="Já funciona na demonstração" itens={ESCOPO_TERA.pronto} /><Lista t="Entra depois do fechamento" itens={ESCOPO_TERA.falta} /><Lista t="Não prometa agora" itens={ESCOPO_TERA.fora} /></div></Panel>
        </div>
      </div>
    </>
  );
}
