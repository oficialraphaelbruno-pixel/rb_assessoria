-- Páginas de clientes: capas, logo da Manu e textos reescritos só com dados já cadastrados.
update public.portfolio_clients set summary='Social media, conteúdo e vídeo para o Instituto Mineiro das Escolas de Futebol.', description='O IMEF é o Instituto Mineiro das Escolas de Futebol. O trabalho da RB envolve a gestão das redes sociais, a criação de conteúdo e a edição de vídeos voltados para o futebol de base.

Entre janeiro e junho de 2026, o perfil somou 2,9 milhões de visualizações e alcançou 229,2 mil contas. Foram 59,3 mil visitas ao perfil, mais de 4,7 mil novos seguidores e mais de mil cliques no link.

O conteúdo ampliou a exposição da marca, fortaleceu a comunidade e estimulou ações dentro e fora do perfil.', cover_url='/clientes/imef/capa.webp', featured=true where slug='imef';
update public.portfolio_clients set summary='Posicionamento e redes sociais para fortalecer a autoridade de um treinador.', description='Samuel do Carmo é treinador. O trabalho da RB une a gestão das redes sociais ao posicionamento de marca pessoal, para que mais pessoas conheçam a sua atuação no esporte.

No primeiro semestre de 2026, o conteúdo chegou a 617,7 mil visualizações e alcançou 252,4 mil contas no Instagram, com 23,7 mil interações.

A visibilidade também virou ação: foram 1.520 cliques no link do perfil, um caminho direto entre o público e o trabalho do Samuel.', cover_url='/clientes/samuel/capa.webp', featured=true where slug='samuel-do-carmo';
update public.portfolio_clients set summary='Presença digital para quem registra o esporte por trás das lentes.', description='Manu Aguilar trabalha com fotografia esportiva. A RB cuida da presença nas redes sociais, para que a experiência da Manu em campo também seja reconhecida no digital.

No primeiro semestre de 2026, o perfil teve 287,4 mil visualizações, mais de 37 mil interações, mais de 3,3 mil visitas e 435 novos seguidores.

O conteúdo ampliou a visibilidade do trabalho e ajudou a transformar experiência em presença, conexão e autoridade.', cover_url='/clientes/manu/capa.webp', featured=true, logo_url='/clientes/manu/logo.webp' where slug='manu-aguilar-fotografia';
update public.portfolio_clients set summary='Redes sociais e agendamento online para um negócio local de epilação.', description='Julia Santos Epil é um negócio local de epilação. O trabalho da RB reúne a gestão das redes sociais e um sistema de agendamento, para que a descoberta do perfil leve até o atendimento.

No Instagram profissional, o conteúdo somou 1,282 milhão de visualizações, alcançou mais de 548 mil contas e trouxe 5.880 novos seguidores.

Uma comunicação mais presente e organizada facilitou a descoberta do serviço e fortaleceu o contato com o público.', cover_url='/clientes/julia/capa.webp', featured=true where slug='julia-santos-epil';

-- Tera Sushi como lead prioritário (dados públicos do WhatsApp Business e do cardápio).
insert into public.leads (name, company, phone, city, segment, audience, service, stage, source, priority, notes)
select 'Tera Sushi','Tera Sushi','(31) 8608-6702','Santa Luzia','Restaurante (sushi)','empresa','Desenvolvimento de Sites','novo','prospeccao','alta',
  'Rua Geraldo Teixeira da Costa, 1609, São Benedito. Cardápio em página de terceiro: https://delivery.yooga.app/tera-sushi-delivery. Proposta pronta em Modelos de site > Tera Sushi.'
where not exists (select 1 from public.leads where company='Tera Sushi');
