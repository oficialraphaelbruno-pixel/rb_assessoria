# Rotina de prospecção (15 minutos por dia)

A lista importada tem **505 leads**, sendo **280 de prioridade alta**. O painel já organiza a fila e escreve as mensagens.

## Todo dia
1. Abra o **Dashboard**.
2. **Retornos para hoje**: clique em **Abordar** em cada um. O WhatsApp abre com a *mensagem de retorno*. Envie.
3. **Prospecção de hoje** (15 leads, prioridade alta e celulares primeiro): clique em **Abordar**, confira a mensagem no WhatsApp e envie.
   - O lead vai sozinho para **Contato iniciado**, a mensagem fica no histórico e o retorno é marcado para daqui a 3 dias.
4. Quem responder: abra a ficha, registre a conversa no **Histórico comercial** e mova a etapa (Qualificado → Proposta enviada → Negociação).

Ritmo sugerido: 15 novos por dia + retornos = cerca de 300 abordagens por mês, sem virar spam.

## Mensagens por segmento (geradas automaticamente)
| Segmento | Gancho da mensagem |
|---|---|
| Barbearia | menos horários vagos: agenda online, lembretes automáticos, Instagram local |
| Salão, estética, unhas, cílios, depilação | agenda organizada e novas clientes: agendamento online, lembretes, conteúdo no Instagram |
| Escolinha de futebol | matrícula online, controle de alunos e mensalidades, captação no Instagram |
| Clube / liga | site oficial com história, categorias, calendário e patrocinadores; pergunta quem decide no clube |
| Outros | presença digital: Instagram profissional, site, atendimento no WhatsApp |

Na ficha do lead dá para **editar a mensagem** antes de enviar.

## Sem celular (fixos e clubes sem telefone)
- Use **Buscar Instagram** na ficha, encontre o perfil, cole o link no campo Instagram e mande a mensagem pelo Direct (botão **Copiar mensagem**).
- Depois clique em **Marcar como abordado** para registrar.

## Respostas comuns
- **“Quanto custa?”** → “Depende do que faz sentido para vocês. Te mostro em 5 minutos as opções e mando a proposta certinha. Qual o melhor horário?”
- **“Já tenho alguém que cuida”** → “Ótimo! Se quiser, faço um diagnóstico rápido do perfil sem compromisso, para comparar.”
- **“Agora não”** → registre no histórico, coloque **Próximo retorno** para 30 dias e siga.

## Boas práticas
- Envie em horário comercial e no máximo 1 retorno após a primeira mensagem; sem resposta, mova para **Perdido** com motivo “sem retorno”.
- Os leads importados não deram consentimento para e-mail marketing: não os adicione à base do Resend sem autorização.
- Quem pedir para não ser contatado: **Excluir** o lead (LGPD).

## Tera Sushi (proposta pronta)

- **Onde:** Painel → Modelos de site → Tera Sushi. Exige login; não aparece no site público.
- **Fonte:** cardápio público em delivery.yooga.app/tera-sushi-delivery e perfil do WhatsApp Business, lidos em 22/12/2026. Preços mudam: conferir antes da reunião.
- **Código:** dados em `src/lib/tera/menu.json` e `data.ts`, textos em `src/lib/tera/abordagem.ts`, telas em `src/components/tera/`, imagens em `public/clientes/tera/`.
- **Para virar site real:** autorização do restaurante para usar fotos e marca, banco de dados e login próprios, domínio e envio do pedido ao WhatsApp deles.
- As fotos em `public/` abrem para quem tiver o endereço exato do arquivo; as telas da proposta, não.
- **Valores:** ficam no histórico do lead (registro “Valores da proposta Tera Sushi”), porque o repositório é público. Cada “Salvar valores” cria um novo registro; vale o mais recente.
