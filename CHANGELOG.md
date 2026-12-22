# Changelog

## 0.7.2 — 2026-12-22
- Chatbot preparado para a **OpenAI** (GPT-6 Luna), com a IA gratuita da Cloudflare como reserva. GPT-4o mini saiu da lista: será desligado em 14/01/2027.
- Preços dos planos publicados no site; o chatbot lê os mesmos valores.

## 0.7.1 — 2026-12-22
- **Mensagens de abordagem consultivas**: primeiro entender o dia a dia, depois explicar por que site e painel importam para o segmento, e fechar com uma pergunta fácil. Unhas/cílios e estética ganharam texto próprio. O retorno muda conforme quantas mensagens já foram enviadas. O agente de captação segue o mesmo estilo.
- **Modelos de site**: novo modelo Lash designer; as galerias dos 10 modelos ganharam 60 ilustrações próprias (SVG em `public/modelos/galeria/`), no lugar dos quadros vazios.
- Chatbot: respostas sem asteriscos e encaminhamento para atendimento só quando a pessoa pede, reclama ou negocia.

## 0.7.0 — 2026-12-22
- **Agente de captação** (Painel → Comercial): lê o link de uma empresa ou o texto copiado do Google, separa os contatos, avisa quem já está no CRM, sugere serviço, mensagem, resposta à objeção e desconto (nunca abaixo do mínimo) e gera o prompt do PDF para colar no Claude.
- **Abordar hoje**: retornos vencidos e contatos novos até 10 por dia, com resultado em um clique.
- **Propostas**: montagem a partir da tabela de preços, link para o cliente ver, aceitar, recusar ou salvar em PDF, com aviso no painel.
- **Tabela de preços** interna com mínimos, referência de mercado e botão para mostrar o preço de um plano no site. Os valores ficam só no banco.
- **Chatbot** com a IA da Cloudflare, dentro da cota diária gratuita e sem chave. Ligar ou desligar no painel vale na hora.
- Converter lead em cliente usa a mensalidade da proposta aceita; antes usava o valor estimado do contrato.

## 0.6.1 — 2026-12-22
- Tera Sushi: três opções de proposta com valores editáveis, mensagem de oferta que acompanha a opção e botão para salvar na ficha do lead. Valores e dicas de negociação ficam só no banco (histórico do lead, administradores), nunca no repositório.
- Ficha do lead do Tera ganhou o atalho “Proposta, mensagens e valores”. Instagram da Manu Aguilar cadastrado.

## 0.6.0 — 2026-12-22
- **Tera Sushi (prospecto prioritário)**, em Painel → Modelos de site → Tera Sushi: site completo com o cardápio público (126 itens, opções, promoções, 58 bairros com taxa), carrinho e mensagem do pedido; painel do restaurante em demonstração (pedidos, financeiro, cardápio e clientes); mensagens de abordagem, objeções, roteiro e escopo. A demonstração guarda dados só no navegador e não envia nada ao restaurante.
- Lead “Tera Sushi” no CRM com prioridade alta. Novo segmento de abordagem “Restaurante e delivery”. Celular salvo sem o 9 passa a ser aceito para WhatsApp.
- Clientes & Projetos: capas próprias, logo vetorizada da Manu Aguilar, páginas reorganizadas (trabalho, serviços, resultados, próximo projeto) e textos feitos só com dados já cadastrados.
- Publicação: depois do deploy, o GitHub abre o site em um Chrome real e falha se alguma página quebrar.

## 0.4.0 — 2026-12-15 (branch migration/cloudflare-neon, não publicada)
- Infraestrutura preparada para Cloudflare Workers (OpenNext) + Neon (Data API, Neon Auth), custo R$ 0. Ver docs/MIGRACAO-CLOUDFLARE-NEON.md.
- Mesmas consultas e políticas RLS; usuários mantêm os mesmos ids; arquivos servidos em /media com cache de borda.
- Worker reduzido para 1,83 MB (planilhas .xlsx sem exceljs; IA por HTTP direto).
- Login com limite de tentativas por IP/e-mail, sessão em cookie assinado de 5 min, uploads validados no servidor.
- Testes: 36 unitários, 99/99 de permissões pela Data API, ponta a ponta do painel.

## 0.3.1 — 2026-11-29
- Importação tolerante para listas de prospecção: “Nome da empresa”, segmento livre, nível de oportunidade, fontes de guias comerciais, leads sem telefone, colunas extras nas observações e leitura de todas as abas do Excel. Gravação em lotes (até 3.000 linhas).
- Novos campos nos leads: Segmento, Prioridade e Instagram, com filtros, selos no funil, exportação filtrada e botão “Buscar Instagram”.

## 0.3.0 — 2026-11-24
- Importação de planilhas (.xlsx/.csv) para Leads e Clientes, com modelos para download, validação linha a linha e tratamento de duplicados. Exportação no mesmo formato do modelo.
- Cidade em leads e clientes; data de próximo retorno com lista no dashboard e lembrete diário.
- Site: seção “Segmentos atendidos”, depoimentos (CMS), apresentação do fundador na home, barra fixa de contato no celular, página /planos com comparativo.
- Conteúdo v2: topo da home, página do fundador (formação, experiência, especialidades, valores e visão), FAQ com 21 perguntas, planos Bronze/Prata/Ouro/Ultra Diamante.
- Segurança: 68 testes de RLS, testes HTTP, correção do honeypot, 0 vulnerabilidades em dependências.

## 0.2.0 — 2026-11-23
- Tema claro/escuro no painel; planilhas de contatos; e-mail marketing com Resend; área de tráfego (Meta Ads).

## 0.1.0 — 2026-11-21 · Etapas 1 a 5 (base completa)

- Planejamento: análise da logomarca, design system, arquitetura, banco de dados com RLS.
- Site comercial: home, serviços (5 páginas), Clientes & Projetos, Quem está por trás da RB, Clubes & Escolinhas, Contato, Privacidade, SEO (metadados, Open Graph, sitemap, robots, dados estruturados).
- Painel: login com papéis, dashboard, CMS com rascunho/publicação/pré-visualização/histórico, biblioteca de mídia com otimização, serviços, planos SaaS, FAQ, portfólio.
- CRM: funil de leads (kanban), histórico comercial, conversão em cliente, clientes, projetos, documentos privados, exportação CSV.
- Financeiro: contas a pagar/receber, recorrência, baixa com confirmação, inadimplência, fluxo de caixa, relatórios, CSV, importação de extrato OFX/CSV com conciliação.
- Chatbot: provedores Anthropic/OpenAI, base de conhecimento com busca, limites de custo, fila humana, correções, teste.
- Integrações: webhook de leads, cron diário, e-mail opcional (Resend), GA4/Pixel com consentimento.
- Segurança: RLS, CSP e cabeçalhos, rate limiting, validação, auditoria, CI com testes e gitleaks.
