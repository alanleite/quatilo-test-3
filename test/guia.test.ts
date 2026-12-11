import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  aberturasDe,
  pessoaDesteNavegador,
  registrarAbertura,
  resumoPorPessoa,
} from "../docs/app.js";

// Um storage como o localStorage do navegador, para os testes do registro.
function storageFalso(): Storage {
  const dados = new Map<string, string>();
  return {
    get length() {
      return dados.size;
    },
    clear: () => dados.clear(),
    getItem: (chave: string) => (dados.has(chave) ? (dados.get(chave) as string) : null),
    key: (indice: number) => [...dados.keys()][indice] ?? null,
    removeItem: (chave: string) => void dados.delete(chave),
    setItem: (chave: string, valor: string) => void dados.set(chave, valor),
  };
}

const pagina = () => readFileSync(new URL("../docs/index.html", import.meta.url), "utf8");

test("a página publicada traz o título e os quatro blocos do esboço, em um só lugar", () => {
  const conteudo = pagina();
  expect(conteudo).toContain("<h1>Guia de uso seguro do Monjaro</h1>");
  expect([...conteudo.matchAll(/<h2>([^<]+)<\/h2>/g)].map((achou) => achou[1])).toEqual([
    "Como usar",
    "Como se precaver",
    "Riscos",
    "Mudanças na rotina",
  ]);
});

test("cada bloco traz de três a cinco frases curtas", () => {
  for (const bloco of pagina().matchAll(/<h2>[^<]+<\/h2>([\s\S]*?)<\/section>/g)) {
    const frases = [...bloco[1].matchAll(/<p>/g)].length;
    expect(frases).toBeGreaterThanOrEqual(3);
    expect(frases).toBeLessThanOrEqual(5);
  }
});

test("o rodapé traz o aviso de que o guia não substitui a orientação do médico", () => {
  expect(pagina()).toContain(
    "<footer>Este guia não substitui a orientação do seu médico</footer>",
  );
});

test("a página cobre apenas o Monjaro, sem citar nenhum outro medicamento", () => {
  const texto = pagina().replace(/<[^>]+>/g, " ");
  expect(texto).toContain("Monjaro");
  for (const outroMedicamento of [
    "Ozempic",
    "Wegovy",
    "Mounjaro",
    "Zepbound",
    "Saxenda",
    "Rybelsus",
    "Trulicity",
    "Victoza",
    "Byetta",
    "Bydureon",
    "Xultophy",
    "Soliqua",
    "Forxiga",
    "Xigduo",
    "Januvia",
    "Glucophage",
    "Semaglutida",
    "Dulaglutida",
    "Liraglutida",
    "Tirzepatida",
  ]) {
    expect(texto).not.toContain(outroMedicamento);
  }
});

test("a página não cria canal de atendimento para dúvidas sobre o medicamento", () => {
  const conteudo = pagina();
  // Sem formulário, e-mail, telefone, WhatsApp ou chat: o guia remete à
  // orientação do médico, não abre um canal de dúvidas.
  expect(conteudo).not.toMatch(/<(form|input|textarea|button)\b/i);
  expect(conteudo).not.toMatch(/(mailto:|tel:|whatsapp|type="submit")/i);
  expect(conteudo).not.toMatch(/\bchat\b/i);
  expect(conteudo).not.toMatch(/\bSAC\b/);
  expect(conteudo).not.toContain("<a ");
  const texto = conteudo.replace(/<[^>]+>/g, " ");
  for (const convite of ["Fale conosco", "Entre em contato", "Ligue para", "Envie um e-mail", "Mande sua dúvida"]) {
    expect(texto).not.toContain(convite);
  }
});

test("a página é servida sob /quatilo-test-3/, então usa só caminhos relativos", () => {
  const conteudo = pagina();
  expect(conteudo).not.toMatch(new RegExp('(src|href)="/'));
  expect(conteudo).toContain('src="./app.js"');
});

test("cada abertura entra na contagem da pessoa que iniciou o uso", () => {
  const storage = storageFalso();
  expect(registrarAbertura(storage, "ana")).toBe(1);
  expect(registrarAbertura(storage, "ana")).toBe(2);
  expect(aberturasDe(storage, "ana")).toHaveLength(2);
});

test("aberturas de pessoas diferentes são contadas separadamente", () => {
  const storage = storageFalso();
  registrarAbertura(storage, "ana");
  registrarAbertura(storage, "bruno");
  registrarAbertura(storage, "ana");
  expect(resumoPorPessoa(storage)).toEqual([
    { pessoa: "ana", aberturas: 2, primeiraEm: expect.any(String) },
    { pessoa: "bruno", aberturas: 1, primeiraEm: expect.any(String) },
  ]);
});

test("o registro guarda o momento de cada abertura, base do primeiro mês de uso", () => {
  const storage = storageFalso();
  registrarAbertura(storage, "ana", new Date("2026-12-11T10:00:00Z"));
  registrarAbertura(storage, "ana", new Date("2027-01-05T12:30:00Z"));
  expect(aberturasDe(storage, "ana").map((abertura) => abertura.abertaEm)).toEqual([
    "2026-12-11T10:00:00.000Z",
    "2027-01-05T12:30:00.000Z",
  ]);
  expect(resumoPorPessoa(storage)[0].primeiraEm).toBe("2026-12-11T10:00:00.000Z");
});

test("sem identificação no link, a abertura entra na contagem da pessoa deste navegador", () => {
  const storage = storageFalso();
  const pessoa = pessoaDesteNavegador(storage);
  registrarAbertura(storage, pessoaDesteNavegador(storage));
  registrarAbertura(storage, pessoaDesteNavegador(storage));
  expect(aberturasDe(storage, pessoa)).toHaveLength(2);
  expect(resumoPorPessoa(storage)).toHaveLength(1);
});

test("a identificação deste navegador é criada uma vez e reutilizada", () => {
  const storage = storageFalso();
  const pessoa = pessoaDesteNavegador(storage);
  expect(pessoa).toMatch(/^pessoa-/);
  expect(pessoaDesteNavegador(storage)).toBe(pessoa);
});
