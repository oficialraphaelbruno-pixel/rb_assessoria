import { abordagemTera, retornoTera } from "@/lib/tera/abordagem";

/**
 * Mensagens de primeira abordagem por segmento (WhatsApp).
 * Tom: próximo, curto, sem promessas de resultado. Editáveis aqui ou no painel (texto final pode ser ajustado antes de enviar).
 */
export interface OutreachLead { name: string; company: string | null; city: string | null; segment: string | null; audience: string | null; phone: string | null }

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type OutreachKind = "barbearia" | "olhar_unhas" | "estetica" | "beleza" | "escolinha" | "clube" | "restaurante" | "geral";

export function outreachKind(l: OutreachLead): OutreachKind {
  const t = norm(`${l.segment ?? ""} ${l.company ?? ""} ${l.name}`);
  if (/barbear/.test(t)) return "barbearia";
  if (/restaurante|sushi|hamburg|pizzaria|lanchonete|delivery|marmita|acai\b/.test(t)) return "restaurante";
  if (/escolinha|escola de futebol|centro de formacao|futsal|society/.test(t)) return "escolinha";
  if (/clube|liga|esporte clube|\bec\b|\bfc\b|atletico|futebol|equipe/.test(t) || l.audience === "clube") return "clube";
  if (/unha|manicure|cilio|sobrancelha|nail|lash/.test(t)) return "olhar_unhas";
  if (/estetica|depila|bronze|\bspa\b|massag/.test(t)) return "estetica";
  if (/salao|beleza|cabelo|maquiagem/.test(t)) return "beleza";
  return "geral";
}

export const OUTREACH_LABEL: Record<OutreachKind, string> = {
  barbearia: "Barbearia", olhar_unhas: "Unhas, cílios e sobrancelhas", estetica: "Estética", beleza: "Salão de beleza", escolinha: "Escolinha de futebol", clube: "Clube / equipe", restaurante: "Restaurante e delivery", geral: "Negócio local",
};

/**
 * Conversa consultiva: por que importa para o segmento e uma pergunta fácil de responder.
 * A oferta só entra depois que a pessoa conta o que precisa.
 */
const CONVERSA: Record<OutreachKind, { importa: string; pergunta: string }> = {
  barbearia: {
    importa: "Muita gente olha a barbearia pelo celular antes de ir. Um site próprio, com serviços, valores e horários, passa mais credibilidade. E um painel com agenda, clientes e caixa deixa a rotina mais leve para quem está na cadeira.",
    pergunta: "Hoje, o que mais pesa aí: organizar os horários, cliente que marca e não aparece ou trazer gente nova?",
  },
  olhar_unhas: {
    importa: "Quem cuida de unhas, cílios ou sobrancelhas vende confiança. Um site com seus trabalhos, valores e cuidados mostra profissionalismo antes da primeira visita. E um painel com agenda e manutenção de cada cliente evita horário perdido.",
    pergunta: "Hoje, o que mais toma seu tempo: responder mensagem para marcar, lembrar as clientes da manutenção ou conseguir clientes novas?",
  },
  estetica: {
    importa: "Em estética, a pessoa quer se sentir segura antes de marcar. Um site que explica os procedimentos, mostra o espaço e tira dúvidas aumenta a credibilidade. E um painel com agenda, fichas e pacotes ajuda a acompanhar cada cliente de perto.",
    pergunta: "Hoje, o que você mais gostaria de melhorar: a organização da agenda, o acompanhamento dos pacotes ou a chegada de clientes novas?",
  },
  beleza: {
    importa: "Antes de escolher um salão, a cliente costuma pesquisar fotos, serviços e valores. Um site próprio passa mais credibilidade e responde isso na hora. E um painel com agenda por profissional, clientes e financeiro deixa o dia mais organizado.",
    pergunta: "Hoje, o que dá mais trabalho aí: encaixar os horários da equipe, as faltas ou atrair clientes novas?",
  },
  escolinha: {
    importa: "Para os pais, a escolinha precisa passar segurança desde o primeiro contato. Um site com turmas, horários, professores e matrícula ajuda muito nisso. E um painel com alunos e mensalidades tira o controle do papel e do WhatsApp.",
    pergunta: "Hoje, o que mais dá trabalho: controlar alunos e mensalidades, falar com os pais ou trazer alunos novos?",
  },
  clube: {
    importa: "Um site oficial, com história, categorias, jogos e patrocinadores, dá mais credibilidade ao clube na hora de falar com famílias, atletas e apoiadores. E um painel simples deixa a própria diretoria atualizar tudo.",
    pergunta: "Hoje, o que mais faria diferença para vocês: divulgar melhor os jogos, atrair patrocinadores ou organizar atletas e inscrições?",
  },
  restaurante: {
    importa: "Um site próprio, com cardápio e pedido, dá mais credibilidade e cria um canal que é seu, sem depender só dos aplicativos. E um painel com pedidos e financeiro mostra o que vende mais e quanto entra.",
    pergunta: "Hoje, o que mais incomoda aí: as taxas dos aplicativos, organizar os pedidos ou fazer o cliente voltar?",
  },
  geral: {
    importa: "Hoje quase todo mundo pesquisa antes de comprar. Um site próprio passa mais credibilidade e responde às primeiras dúvidas. E um painel com contatos, agenda e financeiro ajuda a não perder cliente no meio da correria.",
    pergunta: "Hoje, o que você mais gostaria de melhorar: ser mais encontrado, organizar o atendimento ou vender mais para quem já é cliente?",
  },
};

/** “Barbearia Alfa - Santa Luzia” → “Barbearia Alfa”: ninguém fala o nome com a cidade junto. */
function nomeFalado(l: OutreachLead) {
  const nome = (l.company || l.name).trim(), cidade = norm((l.city ?? "").replace(/\/.*$/, "").trim());
  const m = nome.match(/^(.{3,}?)\s+[-–|]\s+(.+)$/);
  return m && cidade && norm(m[2]).startsWith(cidade) ? m[1] : nome;
}

export function outreachMessage(l: OutreachLead, sender = "Raphael"): string {
  if ((l.company || l.name).trim() === "Tera Sushi") return abordagemTera(sender);
  const c = CONVERSA[outreachKind(l)];
  return `Olá, tudo bem? Aqui é o ${sender}, da RB Assessoria & Comunicação, de BH.

Encontrei o contato de vocês, ${nomeFalado(l)}, e antes de oferecer qualquer coisa eu queria entender como funciona o dia a dia aí e onde a gente poderia ajudar.

${c.importa}

Me conta uma coisa? ${c.pergunta}`;
}

/** Link do WhatsApp com DDI 55 e mensagem pronta; null se não houver celular/telefone válido. */
export function outreachWhatsappLink(l: OutreachLead, message: string) {
  const d = (l.phone ?? "").replace(/\D/g, "");
  if (d.length < 10) return null;
  const full = d.length <= 11 ? `55${d}` : d;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

/** Fixo (8 dígitos após o DDD, começando com 2-5) dificilmente tem WhatsApp. */
export function isLikelyMobile(phone: string | null) {
  const d = (phone ?? "").replace(/\D/g, "").replace(/^55/, "");
  return (d.length === 11 && d[2] === "9") || (d.length === 10 && /[6-9]/.test(d[2])); // 10 dígitos: celular cadastrado sem o 9
}

/** Retorno para quem não respondeu. `enviadas`: quantas mensagens a pessoa já recebeu. */
export function followupMessage(l: OutreachLead, sender = "Raphael", enviadas = 1): string {
  if ((l.company || l.name).trim() === "Tera Sushi") return retornoTera(sender);
  const nome = nomeFalado(l), c = CONVERSA[outreachKind(l)];
  if (enviadas >= 2) return `Oi! Aqui é o ${sender}, da RB. Imagino que a rotina aí esteja corrida, então esta é minha última mensagem por enquanto.

Se um dia vocês quiserem conversar sobre site, agenda ou painel de gestão para a ${nome}, é só me chamar. Mesmo que seja só para tirar uma dúvida. Bom trabalho para vocês!`;
  return `Oi, tudo bem? Aqui é o ${sender}, da RB. Te escrevi esses dias e sei que a rotina aí é corrida.

Voltei porque queria te ouvir antes de sugerir qualquer coisa para a ${nome}. ${c.importa}

Me responde só uma coisa? ${c.pergunta} Com a sua resposta eu já consigo te dizer se dá para ajudar e por onde começar.`;
}
