import { describe, expect, it } from "vitest";
import { parseSheet, leadToSheetRow, COLUMNS } from "@/lib/spreadsheet";

const header = COLUMNS.leads.map((c) => c.header + (c.required ? " *" : ""));

describe("importação de planilha de leads", () => {
  it("lê o modelo atual, converte valores e aplica padrões", () => {
    expect(header).toHaveLength(17);
    const r = parseSheet("leads", [header, ["Ana Souza", "Escolinha Bola de Ouro", "ANA@EXEMPLO.COM", "(31) 98888-7777", "Contagem/MG", "Clube / escolinha", "Escolinha", "Alta", "@bolaouro", "Site para clube", "Instagram", "", "1.500,00", "05/12/2026", "Indicação do IMEF", "Sim", "Não"]]);
    expect(r.errors).toEqual([]);
    expect(r.rows[0].data).toMatchObject({ name: "Ana Souza", email: "ana@exemplo.com", audience: "clube", source: "instagram", stage: "novo", estimated_value_cents: 150000, next_followup_at: "2026-12-05", consent: true, marketing_consent: false, segment: "Escolinha", priority: "alta", instagram_url: "https://instagram.com/bolaouro" });
  });
  it("aceita títulos alternativos (Escola, Telefone, Contato)", () => {
    const r = parseSheet("leads", [["Nome", "Escola", "Telefone"], ["João", "Escolinha X", "31999998888"]]);
    expect(r.rows[0].data).toMatchObject({ name: "João", company: "Escolinha X", phone: "31999998888" });
  });
  it("só recusa linha sem nome; o resto vira observação ou aviso", () => {
    const r = parseSheet("leads", [["Nome", "E-mail", "WhatsApp", "Origem", "Aceita e-mails de marketing?"],
      ["", "x@x.com", "", "", ""], ["Bia", "", "", "", ""], ["Caio", "nao-email", "", "", ""], ["Duda", "", "31999990000", "Rádio", ""], ["Eva", "", "31999990001", "", "Sim"]]);
    expect(r.errors.map((e) => e.row)).toEqual([2]);
    expect(r.rows).toHaveLength(4);
    expect(r.warnings.map((w) => w.row)).toEqual([3, 4]); // sem contato
    const duda = r.rows.find((x) => x.data.name === "Duda")!.data;
    expect(duda.source).toBe("outro");
    expect(duda.notes).toContain("Fonte: Rádio");
    expect(r.rows.find((x) => x.data.name === "Caio")!.data.notes).toContain("E-mail informado (inválido)");
    expect(r.rows.find((x) => x.data.name === "Eva")!.data.marketing_consent).toBe(false); // sem e-mail não entra no marketing
  });
  it("lê listas de prospecção (Nome da empresa, Segmento, Nível de oportunidade, Fonte, colunas extras)", () => {
    const head = ["ID", "Nome da empresa", "Segmento", "Cidade", "Endereço", "Telefone", "Link WhatsApp", "Instagram (colar link)", "Buscar Instagram", "Nível de oportunidade", "Oferta sugerida", "Fonte", "Status", "Observações"];
    const r = parseSheet("leads", [head,
      ["1", "Barbearia Alfa", "Barbearia", "Santa Luzia", "R. Itapioca", "(31) 98902-4443", "https://wa.me/5531989024443", "", "https://www.google.com/search?q=x", "Alta", "Site com agendamento", "Guia Fácil", "Novo", "Pode estar desatualizado"],
      ["2", "Arena Castelo", "Escolinha de futebol", "BH", "", "", "", "@arenacastelo", "", "Média", "", "FMF", "Novo", ""],
    ], "Leads");
    expect(r.errors).toEqual([]);
    expect(r.rows[0].data).toMatchObject({ name: "Barbearia Alfa", company: "Barbearia Alfa", segment: "Barbearia", audience: "empresa", source: "prospeccao", priority: "alta", stage: "novo", phone: "(31) 98902-4443" });
    expect(r.rows[0].data.notes).toContain("Endereço: R. Itapioca");
    expect(r.rows[0].data.notes).toContain("Oferta sugerida: Site com agendamento");
    expect(r.rows[0].data.notes).not.toContain("google.com");
    expect(r.rows[1].data).toMatchObject({ audience: "clube", priority: "media", source: "prospeccao", instagram_url: "https://instagram.com/arenacastelo" });
    expect(r.rows[1].sheet).toBe("Leads");
  });
  it("usa o link do WhatsApp quando a coluna de telefone está vazia", () => {
    const r = parseSheet("leads", [["Nome", "Link WhatsApp"], ["Zeca", "https://wa.me/5531988887777"]]);
    expect(r.rows[0].data.phone).toBe("31988887777");
  });
  it("Tipo livre (Clube amador) vira segmento e classifica como clube", () => {
    const r = parseSheet("leads", [["Nome", "Tipo", "Fonte"], ["EC Vila", "Clube amador", "Prefeitura de BH"]]);
    expect(r.rows[0].data).toMatchObject({ audience: "clube", segment: "Clube amador", source: "prospeccao" });
  });
  it("exige linha de títulos", () => {
    expect(() => parseSheet("leads", [["a", "b"], ["c", "d"]])).toThrow(/títulos/);
  });
  it("exportação usa os mesmos rótulos do modelo (ida e volta)", () => {
    const row = leadToSheetRow({ name: "Ana", email: "ana@x.com", audience: "clube", source: "meta_ads", stage: "proposta", estimated_value_cents: 99000, next_followup_at: "2026-12-01", consent: true, marketing_consent: true });
    expect(row).toMatchObject({ audience: "Clube / escolinha", source: "Meta Ads", stage: "Proposta enviada", estimated_value: "990,00", next_followup_at: "01/12/2026", marketing: "Sim" });
    const back = parseSheet("leads", [COLUMNS.leads.map((c) => c.header), COLUMNS.leads.map((c) => String((row as Record<string, unknown>)[c.key] ?? ""))]);
    expect(back.errors).toEqual([]);
    expect(back.rows[0].data).toMatchObject({ name: "Ana", email: "ana@x.com", audience: "clube", source: "meta_ads", stage: "proposta", estimated_value_cents: 99000, next_followup_at: "2026-12-01", marketing_consent: true });
  });
});

describe("importação de planilha de clientes", () => {
  it("valida vencimento e status", () => {
    const r = parseSheet("clientes", [["Nome", "Valor mensal (R$)", "Dia de vencimento", "Status", "Data de início"], ["Clube A", "1.200,00", "10", "Ativo", "01/02/2026"], ["Clube B", "x", "40", "Talvez", "31/31/2026"]]);
    expect(r.rows[0].data).toMatchObject({ name: "Clube A", monthly_value_cents: 120000, due_day: 10, status: "ativo", start_date: "2026-02-01" });
    expect(r.errors[0].message).toMatch(/valor mensal inválido.*vencimento inválido|status desconhecido/);
  });
});

describe("compatibilidade", () => {
  it("modelo antigo (14 colunas, sem Segmento/Prioridade/Instagram) continua importando", () => {
    const old = ["Nome do contato *", "Empresa / equipe", "E-mail", "WhatsApp", "Cidade / UF", "Tipo", "Serviço de interesse", "Origem", "Etapa do funil", "Valor estimado (R$)", "Próximo retorno", "Observações", "Autorizou contato?", "Aceita e-mails de marketing?"];
    const r = parseSheet("leads", [old, ["Ana", "Clube X", "a@a.com", "", "BH", "Clube / escolinha", "Site", "Instagram", "Qualificado", "900", "", "", "Sim", "Sim"]]);
    expect(r.errors).toEqual([]);
    expect(r.rows[0].data).toMatchObject({ audience: "clube", source: "instagram", stage: "qualificado", estimated_value_cents: 90000, marketing_consent: true });
  });
});

describe("geração do modelo .xlsx (sem exceljs)", () => {
  it("gera arquivo que é lido de volta com os mesmos títulos e valores", async () => {
    const { buildTemplate, readUploadSheets } = await import("@/lib/spreadsheet");
    const buf = await buildTemplate("leads", [{ name: "Ana & Cia <teste>", company: "Escolinha", phone: "31999998888", estimated_value: 1500 }]);
    expect(buf.subarray(0, 2).toString()).toBe("PK");
    const file = new File([new Uint8Array(buf)], "modelo.xlsx", { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const sheets = await readUploadSheets(file);
    const main = sheets[0];
    const rows = main.table;
    expect(JSON.stringify(rows)).toContain("Ana & Cia <teste>");
    const r = parseSheet("leads", main.table);
    expect(r.rows[0].data).toMatchObject({ name: "Ana & Cia <teste>", company: "Escolinha" });
  });
});

describe("nomes de arquivo no armazenamento", () => {
  it("aceita caminhos gerados pelo painel e recusa travessia", async () => {
    const { safeObjectName, mimeFromName } = await import("@/lib/storage");
    expect(safeObjectName("geral/2026/ab12cd34-logo.webp")).toBe(true);
    expect(safeObjectName("../etc/passwd")).toBe(false);
    expect(safeObjectName("geral/../../x.png")).toBe(false);
    expect(safeObjectName("/abs.png")).toBe(false);
    expect(safeObjectName("Maiuscula.PNG")).toBe(false);
    expect(mimeFromName("a/b.webp")).toBe("image/webp");
  });
});
