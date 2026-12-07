# Gera modelos/ficha-cadastro-rb.xlsx — ficha única para o cliente preencher (Empresa, CRM, Despesas, Projetos, Portfólio, Depoimentos, Usuários, Chatbot).
# Uso: python3 scripts/gerar-ficha.py
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation

NAVY = PatternFill("solid", fgColor="0D3845"); TURQ = "34B4B2"; HINT = PatternFill("solid", fgColor="F0F9F8")
wb = Workbook()

def head(ws, cols, widths):
    ws.append(cols)
    for i, c in enumerate(ws[1], 1):
        c.font = Font(bold=True, color="FFFFFF"); c.fill = NAVY
        c.alignment = Alignment(vertical="center", wrap_text=True)
        c.border = Border(bottom=Side(style="medium", color=TURQ))
        ws.column_dimensions[c.column_letter].width = widths[i - 1]
    ws.row_dimensions[1].height = 32; ws.freeze_panes = "A2"

def lista(ws, col, values, rows=300):
    dv = DataValidation(type="list", formula1='"' + ",".join(values) + '"', allow_blank=True)
    ws.add_data_validation(dv); dv.add(f"{col}2:{col}{rows}")

# Leia-me
ws = wb.active; ws.title = "Leia-me"
ws.column_dimensions["A"].width = 110
for t in [
  "FICHA DE CADASTRO — RB ASSESSORIA & COMUNICAÇÃO",
  "",
  "Preencha só o que souber, no seu tempo. Pode deixar abas em branco. Depois envie este arquivo ao Claude: ele cadastra tudo no site e no painel de uma vez.",
  "",
  "Abas:",
  "• Empresa — dados institucionais, preços dos planos e respostas que você sempre dá no WhatsApp.",
  "• Clientes (CRM) — clientes atuais: com valor mensal e vencimento o financeiro já calcula a receita e a inadimplência.",
  "• Despesas fixas — o que a RB paga todo mês (ferramentas, contador, internet, impostos...).",
  "• Projetos — trabalhos em andamento e prazos.",
  "• Portfólio — clientes que aparecem no site. Fotos e logos: envie os arquivos direto no chat, com o nome do cliente.",
  "• Depoimentos — textos reais de clientes, com autorização. Há uma mensagem pronta para pedir.",
  "• Usuários — quem mais terá acesso ao painel.",
  "• Chatbot — perguntas que clientes fazem e a sua resposta oficial.",
  "",
  "LGPD: inclua apenas dados que você obteve de forma legítima e, nos depoimentos e resultados, somente com autorização da pessoa.",
]:
    ws.append([t])
ws["A1"].font = Font(bold=True, size=14, color="0D3845")

# Empresa
ws = wb.create_sheet("Empresa")
head(ws, ["Campo", "Sua resposta", "Exemplo / observação"], [42, 60, 60])
for campo, ex in [
  ("Razão social", "Como está no CNPJ"), ("CNPJ", "00.000.000/0001-00 (aparece no rodapé e na política de privacidade)"),
  ("Horário de atendimento", "Seg. a sex., 9h às 18h"), ("LinkedIn (link)", ""), ("Outro e-mail de contato (opcional)", ""),
  ("Domínio desejado para o site", "rbassessoria.com.br — compre no Registro.br e me avise"),
  ("Preço do plano Bronze (R$/mês)", "Em branco = Sob consulta. Referência: R$ 900 a 1.200"),
  ("Preço do plano Prata (R$/mês)", "Referência: R$ 1.500 a 2.200"),
  ("Preço do plano Ouro (R$/mês)", "Referência: R$ 2.800 a 3.800"),
  ("Preço do plano Ultra Diamante (R$/mês)", "Referência: a partir de R$ 4.500"),
  ("Exibir preço como “a partir de”? (Sim/Não)", ""),
  ("Formas de pagamento aceitas", "Pix, boleto, cartão..."),
  ("Prazo médio para entregar um site", "Ex.: 15 a 30 dias, conforme escopo"),
  ("Prazo para começar a gestão de redes", "Ex.: primeira semana após a assinatura"),
  ("Tem contrato com fidelidade? Qual?", "Ex.: sem fidelidade / mínimo 3 meses"),
  ("Correções no texto “Quem está por trás da RB”", "Formação, experiência, cursos, conquistas..."),
  ("Instituição/curso de formação (opcional)", "Se quiser que apareça no site"),
]:
    ws.append([campo, "", ex])
for r in ws.iter_rows(min_row=2):
    r[2].fill = HINT; r[2].font = Font(italic=True, color="52676E"); r[1].alignment = Alignment(wrap_text=True)

# Clientes (mesmas colunas do modelo de importação do CRM)
ws = wb.create_sheet("Clientes (CRM)")
head(ws, ["Nome *", "Empresa / equipe", "E-mail", "Telefone / WhatsApp", "Cidade / UF", "Serviço contratado", "Valor mensal (R$)", "Data de início", "Dia de vencimento", "Status", "Observações"], [24, 26, 28, 20, 18, 28, 16, 14, 14, 12, 36])
lista(ws, "J", ["Ativo", "Pausado", "Encerrado", "Prospect"])

# Despesas
ws = wb.create_sheet("Despesas fixas")
head(ws, ["Descrição *", "Categoria", "Valor (R$) *", "Dia de vencimento *", "Fixa ou variável", "Forma de pagamento", "Observações"], [30, 26, 14, 16, 16, 18, 36])
lista(ws, "B", ["Ferramentas e softwares", "Hospedagem e domínio", "Impostos", "Marketing e anúncios", "Equipamentos", "Terceiros e freelancers", "Transporte", "Outras despesas"])
lista(ws, "E", ["Fixa", "Variável"])
for ex in [("Ex.: Canva Pro", "Ferramentas e softwares", "", "", "Fixa", "Cartão", "Apague as linhas de exemplo ou preencha o valor"),
           ("Ex.: Contador", "Terceiros e freelancers", "", "", "Fixa", "Pix", ""),
           ("Ex.: Internet", "Outras despesas", "", "", "Fixa", "Boleto", ""),
           ("Ex.: DAS / MEI", "Impostos", "", "", "Fixa", "Boleto", "")]:
    ws.append(list(ex))
    for c in ws[ws.max_row]: c.font = Font(italic=True, color="8AA1A8")

# Projetos
ws = wb.create_sheet("Projetos")
head(ws, ["Projeto *", "Cliente", "Status", "Início", "Prazo de entrega", "O que falta / tarefas"], [30, 26, 14, 14, 16, 50])
lista(ws, "C", ["Planejado", "Ativo", "Pausado", "Concluído", "Cancelado"])

# Portfólio
ws = wb.create_sheet("Portfólio")
head(ws, ["Cliente", "Link do Instagram", "Link do site", "Pode publicar os números de resultado? (Sim/Não)", "Logo enviada no chat? (Sim/Não)", "Fotos enviadas no chat? (quantas)", "Texto/observação para o card"], [28, 40, 34, 22, 18, 18, 40])
for nome, ig, site in [("IMEF Futebol de Base", "https://www.instagram.com/imef.futebolbaseminas/", ""), ("Julia Santos Epil", "https://www.instagram.com/julia.santos_epil/", "https://juliasantosepil.com.br/"),
                       ("Manu Aguilar Fotografia", "", ""), ("Samuel do Carmo", "https://www.instagram.com/samueldocf/", "")]:
    ws.append([nome, ig, site, "", "", "", ""])
lista(ws, "D", ["Sim", "Não"]); lista(ws, "E", ["Sim", "Não"])

# Depoimentos
ws = wb.create_sheet("Depoimentos")
head(ws, ["Nome *", "Cargo / função", "Empresa / equipe", "Depoimento *", "Autorizou publicar no site? *"], [24, 22, 26, 70, 18])
lista(ws, "E", ["Sim", "Não"])
ws.append([]); ws.append(["Mensagem pronta para pedir depoimento (copie e envie no WhatsApp):"])
ws.append(["Oi, [nome]! Tudo bem? Estou atualizando o site da RB e queria muito contar com a sua opinião sobre o nosso trabalho juntos. Você toparia me mandar 2 ou 3 frases sobre como foi a experiência (o que mudou, o que você mais gostou)? Com a sua autorização, publico no site com seu nome e empresa. Obrigado!"])
ws.merge_cells(start_row=ws.max_row, start_column=1, end_row=ws.max_row, end_column=5)
ws.cell(ws.max_row, 1).alignment = Alignment(wrap_text=True); ws.row_dimensions[ws.max_row].height = 60
ws.cell(ws.max_row - 1, 1).font = Font(bold=True, color="0D3845")

# Usuários
ws = wb.create_sheet("Usuários")
head(ws, ["E-mail *", "Nome", "Papel *", "Observação"], [32, 26, 30, 40])
lista(ws, "C", ["Administrador (acesso total)", "Editor (só conteúdo do site)"])

# Chatbot
ws = wb.create_sheet("Chatbot")
head(ws, ["Pergunta que o cliente faz", "Sua resposta oficial"], [50, 80])
for q in ["Vocês atendem por chamada de vídeo?", "Quanto tempo leva para ver resultado?", "Vocês fazem só o site, sem gestão de redes?", "Tem fidelidade?", "Como é o pagamento?"]:
    ws.append([q, ""])

wb.save("modelos/ficha-cadastro-rb.xlsx")
print("modelos/ficha-cadastro-rb.xlsx")
