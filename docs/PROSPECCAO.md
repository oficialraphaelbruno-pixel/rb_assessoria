# Rotina de prospecção (15 minutos por dia)

A lista importada tem **505 leads**, sendo **280 de prioridade alta**. O painel já organiza a fila e escreve as mensagens.

## Todo dia
1. Abra **Comercial → Abordar hoje**.
2. Mande primeiro os **retornos**, depois os **contatos novos** até completar 10.
3. Marque o resultado de cada um. Quem respondeu volta no dia seguinte.
4. Faltou contato bom? Use o **Agente de captação** com uma busca do Google Maps.
5. Conversa quente: **Criar proposta** e enviar o link no mesmo dia.

São cerca de 200 abordagens novas por mês em dias úteis. Não aumente muito o ritmo: mensagens iguais em volume podem bloquear o WhatsApp.

## Mensagens por segmento (geradas automaticamente)
A primeira mensagem abre conversa, não vende: (1) se apresenta, (2) diz que quer entender o dia a dia antes de oferecer, (3) explica por que site e painel importam para aquele segmento, (4) termina com uma pergunta de três opções. A oferta só entra depois que a pessoa responde.

| Segmento | Por que importa | Pergunta sobre |
|---|---|---|
| Barbearia | credibilidade antes da visita; agenda, clientes e caixa no painel | horários, faltas ou gente nova |
| Unhas, cílios e sobrancelhas | trabalhos, valores e cuidados à vista; manutenção de cada cliente | tempo no WhatsApp, manutenção ou clientes novas |
| Estética | segurança para marcar; fichas e pacotes | agenda, pacotes ou clientes novas |
| Salão de beleza | serviços e valores na hora; agenda por profissional | encaixes, faltas ou clientes novas |
| Escolinha de futebol | confiança dos pais; alunos e mensalidades | mensalidades, pais ou alunos novos |
| Clube / liga | site oficial para famílias e patrocinadores | jogos, patrocínio ou inscrições |
| Restaurante | canal próprio, sem depender só dos aplicativos | taxas, pedidos ou recompra |
| Outros | responde às primeiras dúvidas; contatos e agenda | ser encontrado, organização ou recompra |

Retornos: o primeiro retoma a pergunta; do segundo em diante, a mensagem encerra com educação e deixa a porta aberta. O Tera Sushi continua com a mensagem própria.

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
