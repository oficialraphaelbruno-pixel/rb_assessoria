/**
 * Modelos de demonstração para prospecção (somente no painel).
 * Nomes, preços, depoimentos e contatos são FICTÍCIOS — servem para mostrar
 * ao prospect como ficaria o site dele. Não representam clientes reais.
 */

export type DemoIcon =
  | "Scissors" | "Sparkles" | "Trophy" | "CalendarCheck" | "Clock" | "ShieldCheck" | "Crown" | "Award"
  | "Users" | "Shirt" | "Heart" | "Flower2" | "Timer" | "Gift" | "Droplets" | "Hand" | "Medal" | "Baby" | "Star"
  | "Dumbbell" | "PawPrint" | "Sandwich" | "Fish" | "Bike" | "Gem" | "Flame" | "Bath" | "Bone" | "HeartPulse"
  | "Activity" | "Palette" | "Smile" | "Leaf" | "Truck" | "Utensils" | "WandSparkles" | "Stethoscope";

export const DEMO_CATEGORIES = ["Beleza e estética", "Esporte e saúde", "Alimentação", "Pets"] as const;
export type DemoCategory = (typeof DEMO_CATEGORIES)[number];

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
  category: DemoCategory;
  /** Argumento de venda para o prospect (só aparece no painel). */
  pitch: string;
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
  /** Rótulo do botão dos planos (padrão: "Quero esse"). */
  planCta?: string;
  galleryNote?: string;
  /** Foto de destaque (ilustração ou imagem gerada por IA). */
  heroImage?: string;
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
    heroImage: "/modelos/barbearia.webp",
    segment: "Barbearia",
    category: "Beleza e estética",
    pitch: "Vive de agenda e recorrência: site + agendamento pelo WhatsApp + clube de assinatura aumentam o faturamento fixo.",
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
    heroImage: "/modelos/estetica.webp",
    segment: "Estética",
    category: "Beleza e estética",
    pitch: "Ticket alto e decisão por confiança: site com procedimentos, pacotes e avaliação grátis passa credibilidade e gera agendamentos.",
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
    heroImage: "/modelos/escolinha.webp",
    segment: "Escolinha de futebol",
    category: "Esporte e saúde",
    pitch: "Pais pesquisam antes de matricular: horários, valores e aula experimental online reduzem perguntas repetidas e geram matrículas.",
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
  {
    slug: "academia",
    heroImage: "/modelos/academia.webp",
    segment: "Academia",
    category: "Esporte e saúde",
    pitch: "Concorrência grande e decisão rápida: site com planos claros, aula experimental e horários converte quem pesquisa no Google e no Instagram.",
    brand: "Academia Modelo",
    tagline: "Treino, saúde e resultado",
    description: "Site com modalidades, planos mensais e anuais, horários e aula experimental grátis pelo WhatsApp.",
    icon: "Dumbbell",
    theme: { primary: "#ff5a1f", onPrimary: "#ffffff", dark: "#111317", soft: "#f4f5f7", text: "#16181d", gradient: "linear-gradient(135deg,#1c1f26,#ff5a1f)" },
    hero: { eyebrow: "Academia • Musculação e funcional", title: "Seu melhor shape começa no primeiro treino.", text: "Equipamentos modernos, professores no salão o dia todo e aulas coletivas para todos os níveis. Faça uma aula experimental grátis.", cta: "Agendar aula grátis", secondary: "Ver planos" },
    highlights: [
      { icon: "Users", title: "Professores no salão", text: "Acompanhamento em todos os horários." },
      { icon: "Activity", title: "Avaliação física", text: "Treino montado para o seu objetivo." },
      { icon: "Clock", title: "Aberta até tarde", text: "Treine antes ou depois do trabalho." },
    ],
    servicesTitle: "Modalidades",
    services: [
      { name: "Musculação", detail: "Treino personalizado por objetivo", price: "Livre" },
      { name: "Funcional", detail: "Turmas de 45 minutos", price: "Seg a sex" },
      { name: "Spinning", detail: "Aulas com música e energia", price: "Ter e qui" },
      { name: "Pilates de solo", detail: "Postura e fortalecimento", price: "Seg e qua" },
      { name: "Avaliação física", detail: "Bioimpedância e medidas", price: "Inclusa" },
      { name: "Personal trainer", detail: "Atendimento individual", price: "Sob consulta" },
    ],
    plansTitle: "Planos",
    plans: [
      { name: "Mensal", price: "R$ 109", period: "/mês", items: ["Musculação livre", "Avaliação física", "Sem taxa de cancelamento"] },
      { name: "Anual", price: "R$ 89", period: "/mês", items: ["Musculação + todas as aulas", "Avaliação a cada 3 meses", "1 mês de férias no ano", "Leve um amigo 2x/mês"], featured: true },
    ],
    planCta: "Quero me matricular",
    schedule: { title: "Horário de funcionamento", rows: [
      { label: "Segunda a sexta", days: "Seg–Sex", time: "5h30–23h" },
      { label: "Sábado", days: "Sáb", time: "8h–14h" },
      { label: "Domingo e feriados", days: "Dom", time: "8h–12h" },
    ] },
    gallery: ["Área de musculação", "Sala de funcional", "Aula de spinning", "Vestiários", "Avaliação física", "Recepção"],
    testimonials: [
      { name: "Aluno exemplo", text: "Os professores realmente acompanham. Em 3 meses já vi resultado." },
      { name: "Aluna exemplo", text: "Fiz a aula grátis e me matriculei no mesmo dia. Ambiente muito bom." },
      { name: "Aluno exemplo", text: "Horário amplo, consigo treinar antes do trabalho." },
    ],
    faq: [
      { q: "Tem fidelidade?", a: "O plano mensal não tem fidelidade. O anual tem o menor valor por mês." },
      { q: "Preciso de atestado?", a: "Recomendamos avaliação médica; a avaliação física é feita aqui." },
      { q: "Como agendar a aula grátis?", a: "Pelo WhatsApp: escolha o dia e o horário e é só vir." },
    ],
    contact: { address: "Av. Exemplo, 1000 — Centro, Sua Cidade/UF", hours: "Seg a sex 5h30–23h • Sáb 8h–14h", phone: "(00) 00000-0000", instagram: "@academiamodelo" },
    finalCta: { title: "Bora treinar?", text: "Agende sua aula experimental gratuita hoje mesmo.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "salao-de-beleza",
    heroImage: "/modelos/salao-de-beleza.webp",
    segment: "Salão de beleza",
    category: "Beleza e estética",
    pitch: "Muitos serviços e profissionais: site com tabela de serviços e agendamento pelo WhatsApp tira a dúvida de preço e enche a agenda nos dias fracos.",
    brand: "Salão Modelo",
    tagline: "Cabelo, beleza e autoestima",
    description: "Site com tabela de serviços, pacotes para noivas e festas, galeria de transformações e agendamento.",
    icon: "Palette",
    theme: { primary: "#8e5bd6", onPrimary: "#ffffff", dark: "#24173a", soft: "#f6f2fc", text: "#231a33", gradient: "linear-gradient(135deg,#3b2563,#c08ef0)" },
    hero: { eyebrow: "Salão de beleza • Cabelo e maquiagem", title: "Saia daqui do jeito que você sempre quis.", text: "Cortes, coloração, tratamentos e maquiagem com profissionais especializados. Agende seu horário pelo WhatsApp.", cta: "Agendar horário", secondary: "Ver serviços" },
    highlights: [
      { icon: "WandSparkles", title: "Especialistas em cor", text: "Mechas, luzes e coloração com produtos profissionais." },
      { icon: "Heart", title: "Atendimento acolhedor", text: "Um momento só seu, sem pressa." },
      { icon: "Gift", title: "Pacotes para eventos", text: "Noivas, formaturas e festas." },
    ],
    servicesTitle: "Serviços",
    services: [
      { name: "Corte feminino", detail: "Lavagem, corte e finalização", price: "R$ 80" },
      { name: "Escova", detail: "Lisa ou modelada", price: "R$ 50" },
      { name: "Coloração", detail: "Raiz ou global", price: "a partir de R$ 120" },
      { name: "Mechas / luzes", detail: "Avaliação no salão", price: "a partir de R$ 280" },
      { name: "Hidratação profunda", detail: "Tratamento com máscara e ampola", price: "R$ 90" },
      { name: "Maquiagem", detail: "Social ou festa", price: "R$ 150" },
    ],
    plansTitle: "Pacotes",
    plans: [
      { name: "Dia de beleza", price: "R$ 220", period: "pacote", items: ["Hidratação", "Escova", "Design de sobrancelhas"] },
      { name: "Noiva / festa", price: "R$ 590", period: "pacote", items: ["Penteado", "Maquiagem com teste", "Atendimento no local (opcional)", "Preparação da pele"], featured: true },
    ],
    gallery: ["Mechas loiras", "Corte e escova", "Penteado de festa", "Maquiagem", "Ambiente do salão", "Antes e depois"],
    testimonials: [
      { name: "Cliente exemplo", text: "Meu loiro ficou perfeito, exatamente como eu queria." },
      { name: "Cliente exemplo", text: "Fiz o pacote de noiva e foi tudo impecável no grande dia." },
      { name: "Cliente exemplo", text: "Agendo tudo pelo WhatsApp, super prático." },
    ],
    faq: [
      { q: "Preciso agendar?", a: "Sim, para garantir o horário com a profissional que você prefere." },
      { q: "Fazem teste de mecha?", a: "Sim, a avaliação e o teste de mecha são gratuitos." },
      { q: "Atendem em domicílio?", a: "Para noivas e eventos, sob consulta." },
    ],
    contact: { address: "Rua Exemplo, 321 — Centro, Sua Cidade/UF", hours: "Ter a sáb 9h–19h", phone: "(00) 00000-0000", instagram: "@salaomodelo" },
    finalCta: { title: "Que tal um novo visual?", text: "Escolha o serviço e agende pelo WhatsApp.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "nail-designer",
    heroImage: "/modelos/nail-designer.webp",
    segment: "Nail designer",
    category: "Beleza e estética",
    pitch: "Profissional autônoma que depende do Instagram: um site com valores, portfólio e agendamento passa profissionalismo e justifica preço maior.",
    brand: "Nail Studio Modelo",
    tagline: "Unhas impecáveis",
    description: "Site para nail designer com serviços, manutenção, portfólio de unhas e agendamento pelo WhatsApp.",
    icon: "Gem",
    theme: { primary: "#e2557a", onPrimary: "#ffffff", dark: "#2b1720", soft: "#fdf1f5", text: "#2b1b22", gradient: "linear-gradient(135deg,#f6a6bd,#e2557a)" },
    hero: { eyebrow: "Nail designer • Alongamento e esmaltação", title: "Unhas lindas que duram de verdade.", text: "Alongamento em fibra e gel, blindagem e esmaltação em gel com acabamento impecável. Agende pelo WhatsApp.", cta: "Agendar horário", secondary: "Ver valores" },
    highlights: [
      { icon: "Gem", title: "Acabamento premium", text: "Formatos e nail arts do seu jeito." },
      { icon: "ShieldCheck", title: "Biossegurança", text: "Materiais esterilizados e lixas descartáveis." },
      { icon: "Timer", title: "Durabilidade", text: "Manutenção a cada 20–25 dias." },
    ],
    servicesTitle: "Serviços e valores",
    services: [
      { name: "Alongamento em fibra", detail: "Aplicação completa", price: "R$ 160" },
      { name: "Alongamento em gel", detail: "Aplicação completa", price: "R$ 150" },
      { name: "Manutenção", detail: "Até 25 dias", price: "R$ 100" },
      { name: "Blindagem", detail: "Unha natural mais resistente", price: "R$ 80" },
      { name: "Esmaltação em gel", detail: "Mãos ou pés", price: "R$ 60" },
      { name: "Nail art", detail: "Por unha", price: "a partir de R$ 5" },
    ],
    plansTitle: "Planos de manutenção",
    plans: [
      { name: "Mensal", price: "R$ 180", period: "/mês", items: ["2 manutenções", "Esmaltação inclusa", "Horário fixo garantido"] },
      { name: "Mensal premium", price: "R$ 230", period: "/mês", items: ["2 manutenções", "Nail art simples inclusa", "Esmaltação dos pés 1x", "Prioridade na agenda"], featured: true },
    ],
    gallery: ["Alongamento amendoado", "Francesinha", "Nail art", "Esmaltação em gel", "Blindagem", "Espaço de atendimento"],
    testimonials: [
      { name: "Cliente exemplo", text: "Minhas unhas nunca duraram tanto. Acabamento perfeito!" },
      { name: "Cliente exemplo", text: "O plano mensal me salvou: horário fixo e unhas sempre em dia." },
      { name: "Cliente exemplo", text: "Super cuidadosa com higiene, me sinto segura." },
    ],
    faq: [
      { q: "Quanto tempo dura a aplicação?", a: "Cerca de 2 horas para alongamento completo." },
      { q: "Quando fazer manutenção?", a: "Entre 20 e 25 dias após a aplicação." },
      { q: "Danifica a unha natural?", a: "Não, quando aplicada e removida corretamente por profissional." },
    ],
    contact: { address: "Rua Exemplo, 55 — Sala 4, Sua Cidade/UF", hours: "Seg a sáb • com agendamento", phone: "(00) 00000-0000", instagram: "@nailstudiomodelo" },
    finalCta: { title: "Bora deixar suas unhas um luxo?", text: "Garanta seu horário pelo WhatsApp.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "lash-designer",
    heroImage: "/modelos/lash-designer.svg",
    segment: "Lash designer",
    category: "Beleza e estética",
    pitch: "A cliente entrega o olhar para a lash: quer ver trabalhos, cuidados e valores antes de marcar. O site mostra tudo isso e o painel controla a manutenção de cada cliente.",
    brand: "Lash Studio Modelo",
    tagline: "Olhar que fala por você",
    description: "Site para lash designer com técnicas, valores, cuidados, manutenção, galeria e agendamento.",
    icon: "Sparkles",
    theme: { primary: "#d9a184", onPrimary: "#2a1b1a", dark: "#2a1b1a", soft: "#fbf2ec", text: "#2f201d", gradient: "linear-gradient(135deg,#e8c4ae,#b7795a)" },
    hero: { eyebrow: "Lash designer • Extensão e lash lifting", title: "Um olhar marcante, do jeito que combina com você.", text: "Extensão de cílios com mapeamento para o formato dos seus olhos. Escolha a técnica, veja os valores e agende.", cta: "Agendar horário", secondary: "Ver técnicas" },
    highlights: [
      { icon: "Sparkles", title: "Mapeamento do olhar", text: "Curvatura e tamanho pensados para o seu rosto." },
      { icon: "ShieldCheck", title: "Higiene em cada atendimento", text: "Pinças esterilizadas e materiais descartáveis." },
      { icon: "CalendarCheck", title: "Manutenção organizada", text: "Lembrete no período certo para manter o volume." },
    ],
    servicesTitle: "Técnicas e valores",
    services: [
      { name: "Fio a fio", detail: "Efeito natural", price: "R$ 130" },
      { name: "Volume brasileiro", detail: "Fios em Y, mais preenchido", price: "R$ 150" },
      { name: "Volume russo", detail: "Leques feitos à mão", price: "R$ 190" },
      { name: "Lash lifting", detail: "Curvatura nos cílios naturais", price: "R$ 120" },
      { name: "Manutenção", detail: "De 15 a 20 dias", price: "a partir de R$ 80" },
      { name: "Remoção", detail: "Com produto próprio", price: "R$ 40" },
    ],
    plansTitle: "Planos de manutenção",
    plans: [
      { name: "Olhar em dia", price: "R$ 150", period: "/mês", items: ["2 manutenções", "Horário fixo", "Escovinha de brinde"] },
      { name: "Olhar completo", price: "R$ 210", period: "/mês", items: ["2 manutenções de volume", "Design de sobrancelhas 1x", "Prioridade na agenda"], featured: true },
    ],
    gallery: ["Fio a fio", "Volume brasileiro", "Volume russo", "Lash lifting", "Espaço de atendimento", "Materiais"],
    testimonials: [
      { name: "Cliente exemplo", text: "Ficou natural, do jeito que eu pedi. Acordo pronta!" },
      { name: "Cliente exemplo", text: "Ela explicou cada cuidado e me lembrou da manutenção." },
      { name: "Cliente exemplo", text: "Consegui escolher a técnica pelo site antes de ir." },
    ],
    faq: [
      { q: "Quanto tempo leva?", a: "Em média, de 1h30 a 2h30, conforme a técnica." },
      { q: "Quando fazer a manutenção?", a: "Em geral, entre 15 e 20 dias, porque os cílios naturais se renovam." },
      { q: "Quem tem alergia pode fazer?", a: "Conte na ficha antes do horário. A profissional avalia e, em caso de dúvida, orienta procurar um médico." },
    ],
    contact: { address: "Rua Exemplo, 70 — Sala 2, Sua Cidade/UF", hours: "Ter a sáb • com agendamento", phone: "(00) 00000-0000", instagram: "@lashstudiomodelo" },
    finalCta: { title: "Vamos desenhar o seu olhar?", text: "Escolha o melhor horário pelo WhatsApp.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "petshop",
    heroImage: "/modelos/petshop.webp",
    segment: "Pet shop",
    category: "Pets",
    pitch: "Tutores pagam bem e voltam todo mês: site com banho e tosa, planos e busca e entrega gera recorrência e agenda cheia.",
    brand: "Pet Shop Modelo",
    tagline: "Banho, tosa e carinho",
    description: "Site com banho e tosa, planos mensais, táxi dog, loja e agendamento pelo WhatsApp.",
    icon: "PawPrint",
    theme: { primary: "#2a9df4", onPrimary: "#ffffff", dark: "#0f2a3f", soft: "#eef7fe", text: "#12263a", gradient: "linear-gradient(135deg,#7cc8ff,#2a9df4)" },
    hero: { eyebrow: "Pet shop • Banho e tosa", title: "Seu pet limpinho, cheiroso e feliz.", text: "Banho e tosa com carinho, produtos de qualidade e busca e entrega na sua casa. Agende pelo WhatsApp.", cta: "Agendar banho", secondary: "Ver serviços" },
    highlights: [
      { icon: "Truck", title: "Busca e entrega", text: "Táxi dog com segurança." },
      { icon: "Heart", title: "Atendimento com carinho", text: "Profissionais que amam animais." },
      { icon: "Bath", title: "Produtos de qualidade", text: "Shampoos adequados a cada pelagem." },
    ],
    servicesTitle: "Serviços",
    services: [
      { name: "Banho (porte pequeno)", detail: "Secagem, perfume e laço", price: "R$ 50" },
      { name: "Banho (porte médio)", detail: "Secagem, perfume e laço", price: "R$ 65" },
      { name: "Banho e tosa higiênica", detail: "Patas, barriga e região íntima", price: "R$ 75" },
      { name: "Tosa completa", detail: "Na máquina ou tesoura", price: "a partir de R$ 90" },
      { name: "Hidratação de pelos", detail: "Adicional ao banho", price: "R$ 25" },
      { name: "Táxi dog", detail: "Busca e entrega no bairro", price: "R$ 15" },
    ],
    plansTitle: "Planos mensais",
    plans: [
      { name: "Plano 2 banhos", price: "R$ 90", period: "/mês", items: ["2 banhos no mês", "Corte de unhas", "Perfume e laço"] },
      { name: "Plano 4 banhos", price: "R$ 170", period: "/mês", items: ["4 banhos no mês", "1 tosa higiênica", "Táxi dog com desconto", "Hidratação 1x"], featured: true },
    ],
    gallery: ["Antes e depois do banho", "Tosa na tesoura", "Espaço de banho", "Loja de rações", "Táxi dog", "Clientes felizes"],
    testimonials: [
      { name: "Tutora exemplo", text: "Minha cachorrinha volta linda e calma. Confio demais!" },
      { name: "Tutor exemplo", text: "O táxi dog é uma mão na roda, não preciso sair do trabalho." },
      { name: "Tutora exemplo", text: "Plano mensal compensa muito, ela está sempre cheirosa." },
    ],
    faq: [
      { q: "Quanto tempo demora o banho?", a: "Entre 1h30 e 3h, conforme porte e serviço." },
      { q: "Atendem gatos?", a: "Sim, com horário reservado e ambiente tranquilo." },
      { q: "Precisa de carteira de vacinação?", a: "Sim, pedimos as vacinas em dia para a segurança de todos." },
    ],
    contact: { address: "Rua Exemplo, 900 — Bairro, Sua Cidade/UF", hours: "Seg a sáb 8h–18h", phone: "(00) 00000-0000", instagram: "@petshopmodelo" },
    finalCta: { title: "Hora do banho?", text: "Agende pelo WhatsApp e peça a busca em casa.", button: "Agendar pelo WhatsApp" },
  },
  {
    slug: "hamburgueria",
    heroImage: "/modelos/hamburgueria.webp",
    segment: "Hamburgueria",
    category: "Alimentação",
    pitch: "Paga comissão alta nos apps de delivery (em geral de 12% a 27% por pedido): site com cardápio e pedido direto pelo WhatsApp recupera margem e cria base de clientes própria.",
    brand: "Burger Modelo",
    tagline: "Hambúrguer artesanal",
    description: "Site com cardápio, combos, horário de delivery e pedido direto pelo WhatsApp (sem taxa de aplicativo).",
    icon: "Sandwich",
    theme: { primary: "#f2b705", onPrimary: "#1a1206", dark: "#1a1206", soft: "#fff8e6", text: "#22180a", gradient: "linear-gradient(135deg,#3a1f0b,#d9480f)" },
    hero: { eyebrow: "Hamburgueria artesanal • Delivery e salão", title: "Smash na chapa, queijo derretendo e pedido em 1 minuto.", text: "Blend artesanal, pão brioche e batata crocante. Peça direto pelo WhatsApp, sem taxa de aplicativo.", cta: "Fazer pedido", secondary: "Ver cardápio" },
    highlights: [
      { icon: "Flame", title: "Feito na hora", text: "Carne fresca prensada na chapa." },
      { icon: "Bike", title: "Delivery rápido", text: "Entrega na região em até 40 minutos." },
      { icon: "Gift", title: "Pediu, pontuou", text: "A cada 10 pedidos, 1 burger grátis." },
    ],
    servicesTitle: "Cardápio",
    services: [
      { name: "Smash clássico", detail: "Blend 90g, cheddar, cebola caramelizada", price: "R$ 26" },
      { name: "Duplo bacon", detail: "2 blends, bacon crocante, molho da casa", price: "R$ 36" },
      { name: "Chicken crispy", detail: "Frango empanado, alface, maionese temperada", price: "R$ 29" },
      { name: "Veggie", detail: "Burger de grão-de-bico, queijo e salada", price: "R$ 28" },
      { name: "Batata rústica", detail: "Com páprica e alecrim", price: "R$ 18" },
      { name: "Milkshake", detail: "Chocolate, morango ou Ovomaltine", price: "R$ 19" },
    ],
    plansTitle: "Combos",
    plans: [
      { name: "Combo individual", price: "R$ 42", period: "", items: ["Smash clássico", "Batata rústica", "Refrigerante lata"] },
      { name: "Combo casal", price: "R$ 89", period: "", items: ["2 burgers à escolha", "Batata grande", "2 refrigerantes", "Sobremesa"], featured: true },
    ],
    planCta: "Pedir esse combo",
    schedule: { title: "Horário de funcionamento", rows: [
      { label: "Salão e delivery", days: "Ter a qui", time: "18h–23h" },
      { label: "Salão e delivery", days: "Sex e sáb", time: "18h–00h" },
      { label: "Salão e delivery", days: "Dom", time: "18h–23h" },
    ] },
    gallery: ["Smash clássico", "Duplo bacon", "Batata rústica", "Milkshake", "Salão", "Combo casal"],
    galleryNote: "No site real, aqui entram as fotos dos lanches (as que vendem no Instagram).",
    testimonials: [
      { name: "Cliente exemplo", text: "Melhor smash da cidade, e pedir pelo WhatsApp é muito rápido." },
      { name: "Cliente exemplo", text: "Chegou quentinho e bem embalado. Virei cliente fiel." },
      { name: "Cliente exemplo", text: "O cartão fidelidade é ótimo, já ganhei 2 burgers." },
    ],
    faq: [
      { q: "Qual a taxa de entrega?", a: "Grátis até 3 km; acima disso, conforme o bairro." },
      { q: "Formas de pagamento?", a: "Pix, cartão na entrega e dinheiro." },
      { q: "Tem opção sem glúten?", a: "Sim, pão sem glúten sob pedido." },
    ],
    contact: { address: "Rua Exemplo, 77 — Centro, Sua Cidade/UF", hours: "Ter a dom • 18h às 23h", phone: "(00) 00000-0000", instagram: "@burgermodelo" },
    finalCta: { title: "Bateu a fome?", text: "Peça direto pelo WhatsApp e ganhe pontos no cartão fidelidade.", button: "Pedir pelo WhatsApp" },
  },
  {
    slug: "sushi",
    heroImage: "/modelos/sushi.webp",
    segment: "Sushi / japonês",
    category: "Alimentação",
    pitch: "Pedido de ticket alto e recorrente: site com combinados e pedido direto evita a comissão dos apps e destaca os combos mais lucrativos.",
    brand: "Sushi Modelo",
    tagline: "Culinária japonesa",
    description: "Site com cardápio, combinados, rodízio, horário de delivery e pedido direto pelo WhatsApp.",
    icon: "Fish",
    theme: { primary: "#d7263d", onPrimary: "#ffffff", dark: "#101418", soft: "#f6f4f1", text: "#15191d", gradient: "linear-gradient(135deg,#101418,#d7263d)" },
    hero: { eyebrow: "Culinária japonesa • Delivery e rodízio", title: "Peixe fresco todo dia, do jeito que você gosta.", text: "Combinados, temakis e pratos quentes preparados na hora. Peça direto pelo WhatsApp ou venha para o rodízio.", cta: "Fazer pedido", secondary: "Ver cardápio" },
    highlights: [
      { icon: "Fish", title: "Peixe fresco", text: "Salmão e atum selecionados diariamente." },
      { icon: "Bike", title: "Delivery caprichado", text: "Embalagem que mantém tudo perfeito." },
      { icon: "Utensils", title: "Rodízio completo", text: "À vontade, com pratos quentes inclusos." },
    ],
    servicesTitle: "Cardápio",
    services: [
      { name: "Temaki salmão", detail: "Salmão, cream cheese e cebolinha", price: "R$ 32" },
      { name: "Uramaki filadélfia (8 un.)", detail: "Salmão e cream cheese", price: "R$ 28" },
      { name: "Hot roll (10 un.)", detail: "Empanado e crocante", price: "R$ 26" },
      { name: "Sashimi salmão (10 un.)", detail: "Corte tradicional", price: "R$ 45" },
      { name: "Yakisoba", detail: "Legumes e carne ou frango", price: "R$ 38" },
      { name: "Rodízio (por pessoa)", detail: "Ter a dom no salão", price: "R$ 99" },
    ],
    plansTitle: "Combinados",
    plans: [
      { name: "Combinado 30 peças", price: "R$ 89", period: "", items: ["Sashimis, niguiris e uramakis", "Hot roll", "Serve 1–2 pessoas"] },
      { name: "Combinado 60 peças", price: "R$ 159", period: "", items: ["Seleção do chef", "2 temakis", "Hot roll e harumaki", "Serve 3–4 pessoas"], featured: true },
    ],
    planCta: "Pedir esse combinado",
    schedule: { title: "Horário de funcionamento", rows: [
      { label: "Almoço (salão)", days: "Ter a dom", time: "11h30–15h" },
      { label: "Jantar e delivery", days: "Ter a dom", time: "18h–23h" },
    ] },
    gallery: ["Combinado 60 peças", "Temaki salmão", "Hot roll", "Sashimi", "Salão", "Barca especial"],
    galleryNote: "No site real, aqui entram as fotos dos pratos e combinados.",
    testimonials: [
      { name: "Cliente exemplo", text: "Peixe fresquíssimo e entrega no horário. O combinado de 60 é perfeito para a família." },
      { name: "Cliente exemplo", text: "Peço direto pelo WhatsApp e sai mais em conta que no app." },
      { name: "Cliente exemplo", text: "Rodízio com variedade enorme e atendimento ótimo." },
    ],
    faq: [
      { q: "Qual a área de entrega?", a: "Bairros da região; a taxa é informada no WhatsApp." },
      { q: "Tem opções sem peixe cru?", a: "Sim: hot rolls, yakisoba, frango teriyaki e veganos." },
      { q: "Aceitam encomendas para festas?", a: "Sim, barcas e combinados sob encomenda com 24h de antecedência." },
    ],
    contact: { address: "Av. Exemplo, 2020 — Centro, Sua Cidade/UF", hours: "Ter a dom • 11h30–15h e 18h–23h", phone: "(00) 00000-0000", instagram: "@sushimodelo" },
    finalCta: { title: "Que tal um japa hoje?", text: "Peça pelo WhatsApp e receba em casa.", button: "Pedir pelo WhatsApp" },
  },
];

/** Ilustrações da galeria, na mesma ordem de `gallery`. */
export const galleryImage = (slug: string, i: number) => `/modelos/galeria/${slug}-${i + 1}.svg`;

export function getDemoModel(slug: string) {
  return DEMO_MODELS.find((m) => m.slug === slug) ?? null;
}

/* ------------------------------------------------------------------ */
/* O que a RB pode implementar em cada segmento (mostrado no modelo).  */
/* ------------------------------------------------------------------ */

/** Incluso em todos os projetos. */
export const COMMON_FEATURES = [
  "Painel administrativo: você mesmo altera textos, preços, fotos e horários",
  "Botão de WhatsApp com mensagem pronta em todas as páginas",
  "Site rápido, pensado para celular, com domínio próprio",
  "Google (SEO) e perfil no Google Maps integrados",
  "Formulário de contato que vira lead no painel",
  "Privacidade e LGPD (política, consentimento e cookies)",
];

export const DEMO_FEATURES: Record<string, { title: string; items: string[] }[]> = {
  barbearia: [
    { title: "Agenda e clientes", items: ["Agenda online com escolha de barbeiro, serviço e horário", "Controle da agenda pelo painel, com bloqueio de horários e folgas", "Lembrete automático do horário pelo WhatsApp", "Cadastro e histórico de clientes"] },
    { title: "Vendas", items: ["Clube de assinatura com controle de assinantes", "Cartão fidelidade digital (a cada X cortes, 1 grátis)", "Vitrine de produtos (pomadas, óleos) com pedido pelo WhatsApp", "Cupons e campanhas de datas especiais"] },
  ],
  estetica: [
    { title: "Agenda e atendimento", items: ["Agenda online por procedimento e profissional", "Ficha de anamnese e avaliação digital", "Lembretes de sessão e de retorno pelo WhatsApp", "Controle de pacotes: sessões feitas e restantes"] },
    { title: "Vendas e confiança", items: ["Página de cada procedimento (indicações, cuidados, perguntas)", "Galeria de antes e depois (com autorização)", "Venda de pacotes e vale-presente", "Captação de leads para campanhas"] },
  ],
  escolinha: [
    { title: "Matrículas e alunos", items: ["Ficha de matrícula online com dados do responsável", "Agendamento de aula experimental", "Controle de alunos por categoria e turma", "Controle de mensalidades e lembrete de vencimento"] },
    { title: "Comunicação", items: ["Calendário de treinos, jogos e festivais", "Avisos para os pais pelo WhatsApp", "Galeria de fotos de jogos e eventos", "Página de patrocinadores e loja de uniformes"] },
  ],
  academia: [
    { title: "Alunos e aulas", items: ["Agendamento de aula experimental", "Grade de aulas coletivas com reserva de vaga", "Cadastro de alunos e controle de planos", "Lembrete de vencimento da mensalidade"] },
    { title: "Vendas", items: ["Página de planos com comparativo", "Campanhas de matrícula (promoções e indique um amigo)", "Página de personal trainers", "Captação de leads para remarketing"] },
  ],
  "salao-de-beleza": [
    { title: "Agenda e equipe", items: ["Agenda online por profissional e serviço, com controle no painel", "Bloqueio de horários, folgas e encaixes", "Lembretes automáticos pelo WhatsApp", "Histórico de clientes (fórmulas de coloração, preferências)"] },
    { title: "Vendas", items: ["Tabela de serviços sempre atualizada", "Pacotes de noiva e festa com orçamento online", "Galeria de transformações", "Vale-presente e campanhas de datas especiais"] },
  ],
  "nail-designer": [
    { title: "Agenda e controle", items: ["Agenda online com controle pelo painel (o mesmo tipo de sistema do estúdio que a RB já atende)", "Controle de manutenções e retorno a cada 20–25 dias", "Lembrete automático pelo WhatsApp", "Cadastro de clientes e preferências"] },
    { title: "Vendas", items: ["Planos mensais de manutenção", "Portfólio de unhas por estilo", "Cursos e workshops com inscrição online", "Vale-presente"] },
  ],
  "lash-designer": [
    { title: "Agenda e controle", items: ["Agenda online por técnica, com o tempo certo de cada uma", "Aviso de manutenção de 15 a 20 dias", "Ficha da cliente com alergias, mapeamento e curvatura usada", "Lembrete do horário pelo WhatsApp"] },
    { title: "Vendas e confiança", items: ["Galeria por técnica (com autorização das clientes)", "Página de cuidados antes e depois", "Planos mensais de manutenção", "Cursos com inscrição online"] },
  ],
  petshop: [
    { title: "Agenda e pets", items: ["Agendamento de banho e tosa por porte", "Cadastro do pet (raça, porte, vacinas, observações)", "Agendamento de táxi dog (busca e entrega)", "Aviso no WhatsApp quando o pet estiver pronto"] },
    { title: "Vendas", items: ["Planos mensais de banho com controle de uso", "Vitrine de rações e acessórios com pedido pelo WhatsApp", "Lembrete de vacina e de próximo banho", "Cartão fidelidade"] },
  ],
  hamburgueria: [
    { title: "Pedidos", items: ["Cardápio digital com fotos, adicionais e observações", "Pedido direto pelo WhatsApp, já montado", "Link de delivery (iFood e outros) para quem preferir o app", "Cardápio por QR Code nas mesas"] },
    { title: "Fidelização", items: ["Cartão fidelidade digital", "Cupons e promoções do dia", "Horário de funcionamento automático (aberto/fechado)", "Base de clientes para campanhas no WhatsApp"] },
  ],
  sushi: [
    { title: "Pedidos e encomendas", items: ["Cardápio digital com combinados e temakis", "Pedido direto pelo WhatsApp, já montado", "Encomendas para festas com data e horário", "Link de delivery (iFood e outros)"] },
    { title: "Fidelização", items: ["Reserva de mesa para o rodízio", "Cartão fidelidade e cupons", "Cardápio por QR Code", "Campanhas para a base de clientes"] },
  ],
};
