import { abordagemTera, retornoTera } from "@/lib/tera/abordagem";

/**
 * Mensagens de primeira abordagem por segmento (WhatsApp).
 * Tom: próximo, curto, sem promessas de resultado. Editáveis aqui ou no painel (texto final pode ser ajustado antes de enviar).
 */
export interface OutreachLead { name: string; company: string | null; city: string | null; segment: string | null; audience: string | null; phone: string | null }

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export type OutreachKind = "barbearia" | "beleza" | "escolinha" | "clube" | "restaurante" | "geral";

export function outreachKind(l: OutreachLead): OutreachKind {
  const t = norm(`${l.segment ?? ""} ${l.company ?? ""} ${l.name}`);
  if (/barbear/.test(t)) return "barbearia";
  if (/restaurante|sushi|hamburg|pizzaria|lanchonete|delivery|marmita|acai\b/.test(t)) return "restaurante";
  if (/escolinha|escola de futebol|centro de formacao|futsal|society/.test(t)) return "escolinha";
  if (/clube|liga|esporte clube|\bec\b|\bfc\b|atletico|futebol|equipe/.test(t) || l.audience === "clube") return "clube";
  if (/salao|beleza|estetica|unha|manicure|cilio|sobrancelha|depila|bronze|spa|cabelo|maquiagem|nail|lash/.test(t)) return "beleza";
  return "geral";
}

export const OUTREACH_LABEL: Record<OutreachKind, string> = {
  barbearia: "Barbearia", beleza: "Beleza e estética", escolinha: "Escolinha de futebol", clube: "Clube / equipe", restaurante: "Restaurante e delivery", geral: "Negócio local",
};

export function outreachMessage(l: OutreachLead, sender = "Raphael"): string {
  const nome = (l.company || l.name).trim();
  if (nome === "Tera Sushi") return abordagemTera(sender);
  const onde = l.city ? ` aqui em ${l.city.replace(/\/.*$/, "")}` : "";
  const intro = `Olá, tudo bem? Aqui é o ${sender}, da RB Assessoria & Comunicação, de BH.`;
  switch (outreachKind(l)) {
    case "barbearia":
      return `${intro} Vi a ${nome}${onde} e trabalho com barbearias que querem menos horários vagos: agenda online com link próprio, lembretes automáticos para os clientes e um Instagram que atrai gente da região. Posso te mostrar em 5 minutos como ficaria para a ${nome}?`;
    case "beleza":
      return `${intro} Conheci o ${nome}${onde} e ajudo salões e espaços de beleza a organizar a agenda e atrair novas clientes: agendamento online pelo link, lembretes automáticos e conteúdo profissional no Instagram. Posso te mandar um exemplo de como ficaria para vocês?`;
    case "escolinha":
      return `${intro} Vi a ${nome}${onde} e trabalho com escolinhas de futebol: site com matrícula online, controle de alunos, turmas e mensalidades sem planilha, e Instagram para captar novos alunos. Posso te mostrar em poucos minutos como funciona?`;
    case "clube":
      return `${intro} Trabalho com comunicação para o futebol de base mineiro e vi o ${nome}${onde}. Ajudo clubes a terem um site oficial com história, categorias, calendário de jogos e espaço para patrocinadores, além de redes sociais mais profissionais. Quem é a melhor pessoa para conversar sobre isso no clube?`;
    case "restaurante":
      return `${intro} Conheci o trabalho do ${nome}${onde} e ajudo restaurantes a vender direto: site próprio com cardápio, pedido que chega pronto no WhatsApp e painel para acompanhar pedidos e financeiro. Posso te mostrar um exemplo funcionando em 10 minutos?`;
    default:
      return `${intro} Vi a ${nome}${onde} e ajudo negócios locais a serem mais encontrados e escolhidos: Instagram profissional, site e atendimento organizado no WhatsApp. Posso te mostrar uma ideia rápida para a ${nome}?`;
  }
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

/** Mensagem de retorno (follow-up) para quem já foi abordado e não respondeu. */
export function followupMessage(l: OutreachLead, sender = "Raphael"): string {
  const nome = (l.company || l.name).trim();
  if (nome === "Tera Sushi") return retornoTera(sender);
  const tema: Record<OutreachKind, string> = {
    barbearia: "agenda online e Instagram para a barbearia",
    beleza: "agenda online e Instagram para o salão",
    escolinha: "matrícula online e controle de alunos",
    clube: "o site oficial e as redes do clube",
    restaurante: "o site próprio e o painel de pedidos",
    geral: "a presença digital da empresa",
  };
  return `Oi! Aqui é o ${sender}, da RB. Passando para saber se você conseguiu ver minha mensagem sobre ${tema[outreachKind(l)]}. Se fizer sentido, te mostro em 5 minutos um exemplo pensado para a ${nome}. Pode ser esta semana?`;
}
