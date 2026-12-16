/**
 * Modelos de demonstração para prospecção (somente no painel).
 * Nomes, preços, depoimentos e contatos são FICTÍCIOS — servem para mostrar
 * ao prospect como ficaria o site dele. Não representam clientes reais.
 */

export type DemoIcon =
  | "Scissors" | "Sparkles" | "Trophy" | "CalendarCheck" | "Clock" | "ShieldCheck" | "Crown" | "Award"
  | "Users" | "Shirt" | "Heart" | "Flower2" | "Timer" | "Gift" | "Droplets" | "Hand" | "Medal" | "Baby" | "Star";

export interface DemoTheme {
  /** cor principal (botões, destaques) */ primary: string;
  /** texto sobre a cor principal */ onPrimary: string;
  /** fundo do topo e rodapé */ dark: string;
  /** fundo das seções claras */ soft: string;
  /** texto principal */ text: string;
  /** degradê das imagens de exemplo */ gradient: string;
}

export interface DemoModel {
  slug: string;
  segment: string;
  brand: string;
  tagline: string;
  description: string;
  theme: DemoTheme;
  icon: DemoIcon;
  hero: { eyebrow: string; title: string; text: string; cta: string; secondary: string };
  highlights: { icon: DemoIcon; title: string; text: string }[];
  servicesTitle: string;
  services: { name: string; detail: string; price: string }[];
  plansTitle: string;
  plans: { name: string; price: string; period: string; items: string[]; featured?: boolean }[];
  schedule?: { title: string; rows: { label: string; days: string; time: string }[] };
  gallery: string[];
  testimonials: { name: string; text: string }[];
  faq: { q: string; a: string }[];
  contact: { address: string; hours: string; phone: string; instagram: string };
  finalCta: { title: string; text: string; button: string };
}

export const DEMO_MODELS: DemoModel[] = [
  {
    slug: "barbearia",
    segment: "Barbearia",
    brand: "Barbearia Modelo",
    tagline: "Corte, barba e estilo",
    description: "Site com serviços e preços, clube de assinatura, galeria de cortes e agendamento pelo WhatsApp.",
    icon: "Scissors",
    theme: { primary: "#d4a24c", onPrimary: "#16120c", dark: "#121212", soft: "#f6f2ea", text: "#1c1a17", gradient: "linear-gradient(135deg,#2b2620,#5a4a32)" },
    hero: {
      eyebrow: "Barbearia • Agendamento online",
      title: "Seu estilo, no horário que você escolher.",
      text: "Cortes clássicos e modernos, barba na toalha quente e um ambiente feito para você relaxar. Agende em segundos pelo WhatsApp.",
      cta: "Agendar horário",
      secondary: "Ver serviços",
    },
    highlights: [
      { icon: "CalendarCheck", title: "Agenda sem espera", text: "Reserve pelo WhatsApp e chegue na hora certa." },
      { icon: "Crown", title: "Clube de assinatura", text: "Cortes ilimitados no mês com valor fixo." },
      { icon: "ShieldCheck", title: "Higiene garantida", text: "Material esterilizado e lâmina descartável." },
    ],
    servicesTitle: "Serviços e valores",
    services: [
      { name: "Corte masculino", detail: "Tesoura ou máquina, lavagem e finalização", price: "R$ 45" },
      { name: "Barba completa", detail: "Toalha quente, navalha e hidratação", price: "R$ 35" },
      { name: "Combo corte + barba", detail: "O mais pedido da casa", price: "R$ 70" },
      { name: "Pigmentação", detail: "Barba ou cabelo", price: "R$ 40" },
      { name: "Sobrancelha", detail: "Na navalha ou pinça", price: "R$ 20" },
      { name: "Corte infantil", detail: "Até 10 anos", price: "R$ 35" },
    ],
    plansTitle: "Clube da barba",
    plans: [
      { name: "Clube Corte", price: "R$ 99", period: "/mês", items: ["Cortes ilimitados", "Agendamento prioritário", "10% em produtos"] },
      { name: "Clube Completo", price: "R$ 149", period: "/mês", items: ["Cortes e barbas ilimitados", "Agendamento prioritário", "1 pigmentação por mês", "15% em produtos"], featured: true },
    ],
    gallery: ["Degradê navalhado", "Barba desenhada", "Corte social", "Ambiente da barbearia", "Pigmentação", "Corte infantil"],
    testimonials: [
      { name: "Cliente exemplo", text: "Agendei pelo WhatsApp, fui atendido no horário e saí com o melhor corte que já fiz." },
      { name: "Cliente exemplo", text: "O clube de assinatura vale muito a pena. Corto toda semana sem pensar no preço." },
      { name: "Cliente exemplo", text: "Ambiente top, atendimento rápido e barba impecável." },
    ],
    faq: [
      { q: "Preciso agendar?", a: "Recomendamos agendar pelo WhatsApp para garantir seu horário, mas atendemos por ordem de chegada quando há vaga." },
      { q: "Quais formas de pagamento?", a: "Pix, cartão de débito e crédito." },
      { q: "Como funciona o clube?", a: "Você paga um valor fixo por mês e usa os serviços do plano quantas vezes quiser." },
    ],
    contact: { address: "Rua Exemplo, 123 — Centro, Sua Cidade/UF", hours: "Seg a sex 9h–20h • Sáb 8h–18h", phone: "(00) 00000-0000", instagram: "@barbeariamodelo" },
    finalCta: { title: "Bora dar um tapa no visual?", text: "Escolha o serviço, o horário e pronto. A gente te espera.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "estetica",
    segment: "Estética",
    brand: "Estética Modelo",
    tagline: "Beleza e bem-estar",
    description: "Site elegante com procedimentos, pacotes, galeria de resultados e avaliação gratuita pelo WhatsApp.",
    icon: "Sparkles",
    theme: { primary: "#c0848a", onPrimary: "#ffffff", dark: "#3a2a2c", soft: "#fbf4f1", text: "#2f2426", gradient: "linear-gradient(135deg,#e9cfc9,#c0848a)" },
    hero: {
      eyebrow: "Estética facial e corporal",
      title: "Cuide de você com quem entende de resultado.",
      text: "Protocolos personalizados para pele, corpo e autoestima, em um espaço acolhedor. Agende sua avaliação gratuita.",
      cta: "Agendar avaliação",
      secondary: "Ver procedimentos",
    },
    highlights: [
      { icon: "Heart", title: "Atendimento personalizado", text: "Avaliação antes de qualquer procedimento." },
      { icon: "Award", title: "Profissionais qualificadas", text: "Equipe com formação e atualização constante." },
      { icon: "Droplets", title: "Produtos de qualidade", text: "Dermocosméticos e equipamentos certificados." },
    ],
    servicesTitle: "Procedimentos",
    services: [
      { name: "Limpeza de pele profunda", detail: "Extração, peeling e máscara calmante", price: "R$ 150" },
      { name: "Design de sobrancelhas", detail: "Com ou sem henna", price: "R$ 50" },
      { name: "Drenagem linfática", detail: "Sessão de 60 minutos", price: "R$ 120" },
      { name: "Massagem modeladora", detail: "Sessão de 50 minutos", price: "R$ 130" },
      { name: "Peeling facial", detail: "Renovação e uniformização da pele", price: "R$ 180" },
      { name: "Depilação", detail: "Cera ou linha, por região", price: "a partir de R$ 30" },
    ],
    plansTitle: "Pacotes",
    plans: [
      { name: "Pele em dia", price: "R$ 390", period: "3 sessões", items: ["3 limpezas de pele", "Avaliação de pele", "Kit home care"] },
      { name: "Corpo leve", price: "R$ 990", period: "10 sessões", items: ["Drenagem e modeladora", "Avaliação corporal", "Acompanhamento de medidas"], featured: true },
    ],
    gallery: ["Espaço de atendimento", "Resultado limpeza de pele", "Design de sobrancelhas", "Sala de massagem", "Produtos", "Recepção"],
    testimonials: [
      { name: "Cliente exemplo", text: "Minha pele mudou depois do pacote. Atendimento carinhoso do começo ao fim." },
      { name: "Cliente exemplo", text: "Agendei pelo WhatsApp e já fiz a avaliação no mesmo dia." },
      { name: "Cliente exemplo", text: "Ambiente lindo e muito cuidado com cada detalhe." },
    ],
    faq: [
      { q: "A avaliação é paga?", a: "Não. A primeira avaliação é gratuita e define o melhor protocolo para você." },
      { q: "Posso parcelar os pacotes?", a: "Sim, em até 6x no cartão." },
      { q: "Quanto tempo dura cada sessão?", a: "Entre 40 e 90 minutos, conforme o procedimento." },
    ],
    contact: { address: "Av. Exemplo, 456 — Sala 2, Sua Cidade/UF", hours: "Seg a sex 9h–19h • Sáb 9h–14h", phone: "(00) 00000-0000", instagram: "@esteticamodelo" },
    finalCta: { title: "Seu momento de cuidado começa aqui.", text: "Fale com a gente e agende sua avaliação gratuita.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "escolinha",
    segment: "Escolinha de futebol",
    brand: "Escolinha Modelo FC",
    tagline: "Formação de atletas e cidadãos",
    description: "Site para escolinha com categorias por idade, horários de treino, mensalidades e aula experimental grátis.",
    icon: "Trophy",
    theme: { primary: "#1f9d55", onPrimary: "#ffffff", dark: "#0c2a1a", soft: "#f1f8f3", text: "#10241a", gradient: "linear-gradient(135deg,#145c35,#2fbf6c)" },
    hero: {
      eyebrow: "Escolinha de futebol • 4 a 17 anos",
      title: "Aqui seu filho aprende futebol e valores para a vida.",
      text: "Treinos com metodologia, professores formados em Educação Física e um ambiente seguro. Agende uma aula experimental gratuita.",
      cta: "Agendar aula grátis",
      secondary: "Ver horários",
    },
    highlights: [
      { icon: "Medal", title: "Metodologia por idade", text: "Treinos adequados a cada fase do desenvolvimento." },
      { icon: "ShieldCheck", title: "Ambiente seguro", text: "Equipe treinada e acompanhamento dos responsáveis." },
      { icon: "Trophy", title: "Campeonatos e festivais", text: "Experiência de jogo e convivência em equipe." },
    ],
    servicesTitle: "Categorias",
    services: [
      { name: "Sub-7 (baby)", detail: "4 a 6 anos • coordenação e diversão", price: "2x/semana" },
      { name: "Sub-9", detail: "7 e 8 anos • fundamentos", price: "2x/semana" },
      { name: "Sub-11", detail: "9 e 10 anos • técnica e jogo coletivo", price: "2x/semana" },
      { name: "Sub-13", detail: "11 e 12 anos • tática e competição", price: "3x/semana" },
      { name: "Sub-15", detail: "13 e 14 anos • preparação física e tática", price: "3x/semana" },
      { name: "Sub-17", detail: "15 a 17 anos • alto rendimento", price: "3x/semana" },
    ],
    plansTitle: "Mensalidades",
    plans: [
      { name: "2x por semana", price: "R$ 120", period: "/mês", items: ["Treinos de 1h", "Acompanhamento do professor", "Festivais internos"] },
      { name: "3x por semana", price: "R$ 160", period: "/mês", items: ["Treinos de 1h30", "Preparação física", "Campeonatos externos", "Avaliação semestral"], featured: true },
    ],
    schedule: {
      title: "Horários de treino",
      rows: [
        { label: "Sub-7 e Sub-9", days: "Ter e Qui", time: "8h–9h • 17h–18h" },
        { label: "Sub-11", days: "Ter e Qui", time: "9h–10h • 18h–19h" },
        { label: "Sub-13", days: "Seg, Qua e Sex", time: "17h–18h30" },
        { label: "Sub-15 e Sub-17", days: "Seg, Qua e Sex", time: "18h30–20h" },
      ],
    },
    gallery: ["Treino Sub-9", "Festival de fim de ano", "Equipe Sub-13", "Uniforme oficial", "Campo de treino", "Premiação"],
    testimonials: [
      { name: "Responsável exemplo", text: "Meu filho ganhou disciplina e amigos. Os professores são muito atenciosos." },
      { name: "Responsável exemplo", text: "Fizemos a aula experimental e ele não quis mais sair. Organização nota 10." },
      { name: "Responsável exemplo", text: "Gosto de receber os avisos de treino e jogos pelo WhatsApp." },
    ],
    faq: [
      { q: "A aula experimental é grátis?", a: "Sim. Agende pelo WhatsApp e traga roupa de treino, chuteira ou tênis e garrafinha de água." },
      { q: "Precisa comprar uniforme?", a: "O uniforme é opcional no primeiro mês e obrigatório nos jogos e festivais." },
      { q: "Meninas podem participar?", a: "Sim! Temos turmas mistas e categorias femininas." },
    ],
    contact: { address: "Campo Exemplo — Rua do Esporte, 789, Sua Cidade/UF", hours: "Seg a sáb • conforme categoria", phone: "(00) 00000-0000", instagram: "@escolinhamodelofc" },
    finalCta: { title: "Vem fazer parte do time!", text: "Agende a aula experimental gratuita e conheça a escolinha.", button: "Agendar pelo WhatsApp" },
  },
];

export function getDemoModel(slug: string) {
  return DEMO_MODELS.find((m) => m.slug === slug) ?? null;
}
