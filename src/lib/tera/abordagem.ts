/** Textos de prospecção do Tera Sushi. Só prometem o que a demonstração já faz ou o que está em ESCOPO. */
export const abordagemTera = (s = "Raphael") =>
  `Olá, tudo bem? Aqui é o ${s}, da RB Assessoria & Comunicação, de BH.\n\nVi que o cardápio do Tera Sushi fica hoje em uma página de terceiro. Então montei um site só de vocês, com o cardápio completo, as fotos, a taxa de cada bairro e o pedido chegando pronto no WhatsApp.\n\nJunto vem um painel para acompanhar os pedidos e o financeiro do dia: quanto entrou, quanto saiu, prato mais pedido e forma de pagamento.\n\nJá está funcionando em demonstração. Posso te mostrar em 10 minutos, sem compromisso?`;

export const retornoTera = (s = "Raphael") =>
  `Oi! Aqui é o ${s}, da RB. Passando para saber se você viu minha mensagem sobre o site do Tera Sushi. Ele já está montado com o cardápio de vocês, então dá para mostrar na prática, sem precisar imaginar. Qual horário fica melhor, antes de vocês abrirem?`;

export const MENSAGENS_TERA = (s = "Raphael") => [
  { t: "Quando responderem com interesse", m: `Que bom! São 10 minutos, por vídeo ou aí no restaurante. Eu te mostro três coisas:\n\n1. O site, do jeito que o cliente de vocês vai ver no celular.\n2. Um pedido completo: escolher o combo, os molhos, o bairro e a forma de pagamento.\n3. O mesmo pedido no painel, com o financeiro atualizado.\n\nQual dia fica melhor? Posso antes das 18h, para não atrapalhar o movimento.` },
  { t: "Oferta completa, depois da demonstração", m: `Obrigado pelo tempo! Resumindo o que preparei para o Tera Sushi:\n\n*Site próprio*\nCardápio com fotos, busca, combos com escolha de molhos, taxa por bairro, retirada, horário e mapa. O link é de vocês.\n\n*Pedido organizado*\nO cliente monta tudo no site e o pedido chega completo, com endereço, pagamento e total.\n\n*Painel do restaurante*\nPedidos por etapa (novo, em preparo, saiu, entregue), cardápio com preço editável e botão de esgotado, e lista de clientes com histórico.\n\n*Financeiro*\nRecebido, despesas, quanto sobrou, ticket médio, formas de pagamento, pratos mais pedidos e bairros que mais compram.\n\n*Comigo no dia a dia*\nEu coloco no ar, treino a equipe e fico no WhatsApp para ajustes. Se quiserem, também cuido do Instagram e das campanhas.\n\nO investimento é de [valor de implantação] mais [valor mensal]. Posso preparar a proposta por escrito?` },
  { t: "Depois de enviar a proposta", m: `Oi! Conseguiu olhar a proposta do Tera Sushi? Se ficou alguma dúvida sobre o site, o painel ou o valor, me fala por aqui que eu ajusto. Se estiver tudo certo, o próximo passo é conferir com vocês os preços e as fotos do cardápio.` },
];

export const ARGUMENTOS_TERA = [
  ["O link é de terceiro", "O cardápio está em delivery.yooga.app. O cliente vê a marca Yooga no nome da página, não a do Tera."],
  ["O Google é orientado a não mostrar", "A página do cardápio traz a instrução “noindex, nofollow”, que pede aos buscadores para não exibi-la (conferido em 22/12/2026)."],
  ["Cardápio grande merece vitrine", "São 126 itens, quase todos com foto, combos de 15 a 60 peças e entrega em mais de 50 bairros. No site dá para buscar por ingrediente e montar o combo."],
  ["O dono enxerga o caixa", "No painel, cada pedido entregue vira número: recebido, despesas, sobra, ticket médio e prato mais pedido."],
];

export const OBJECOES_TERA = [
  ["“Já uso o Yooga e funciona.”", "Perfeito, não precisa parar. O site pode começar ao lado dele e até levar para o cardápio atual. Vocês comparam e decidem depois."],
  ["“Meu pedido vem do iFood ou da 99.”", "Eles continuam trazendo cliente novo. O site é para quem já conhece o Tera pedir direto com vocês da próxima vez."],
  ["“Está caro.”", "Dá para começar só com o site e o pedido pelo WhatsApp e deixar o painel para uma segunda etapa."],
  ["“Não tenho tempo de mexer nisso.”", "Eu cuido da montagem e do treino. No dia a dia, a equipe só marca o pedido e avisa quando algo esgotou."],
  ["“Emite nota? Recebe pagamento online?”", "Hoje não. O pagamento segue como vocês já fazem (Pix, cartão ou dinheiro) e a nota continua no sistema atual."],
];

export const PERGUNTAS_TERA = [
  "Quantos pedidos vocês fazem em uma sexta e em uma terça?",
  "O que mais atrasa hoje: anotar o pedido, confirmar endereço ou conferir o pagamento?",
  "Vocês usam o Yooga só para o cardápio ou também para caixa, impressão e nota?",
  "Como vocês fecham o caixa no fim da noite?",
  "Quem atualiza preço e item esgotado?",
  "Quem decide sobre isso além de você?",
];

export const ATENDIMENTO_TERA = [
  ["Conferência", "Revisar com o Tera preços, fotos, taxas, horários e o número do WhatsApp. Confirmar que as fotos do cardápio podem ser usadas."],
  ["Montagem", "Criar o banco de dados e o acesso da equipe, registrar o domínio no nome do restaurante e ligar o pedido ao WhatsApp deles."],
  ["Teste", "Fazer pedidos de teste com a equipe, antes das 18h, e ajustar o que travar."],
  ["Lançamento", "Trocar o link no Instagram, no WhatsApp Business e no Google, e avisar a base de clientes."],
  ["Acompanhamento", "Olhar o painel com o dono uma vez por mês e combinar o que melhorar."],
];

export const ESCOPO_TERA = {
  pronto: ["Site com os 126 itens, fotos, opções e preços atuais", "Carrinho, taxa por bairro, pedido mínimo e mensagem do pedido", "Painel com pedidos, financeiro, cardápio e clientes, em demonstração"],
  falta: ["Banco de dados e login do Tera (hoje a demonstração guarda tudo só no navegador)", "Domínio próprio, pago pelo cliente", "Confirmação do restaurante sobre preços, fotos e taxas"],
  fora: ["Nota fiscal", "Pagamento online automático", "Impressão automática na cozinha"],
};
