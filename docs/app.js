// Registro de aberturas da página do guia, contadas por pessoa que iniciou o
// uso do Monjaro: é dele que sai a métrica primária (percentual de pessoas que
// abrem a página no primeiro mês de uso). O site é estático, publicado no
// GitHub Pages, então o registro vive no armazenamento do navegador: cada
// abertura grava um evento com a pessoa e o momento, sem autenticação nova.

const CHAVE_DAS_ABERTURAS = "monjaro-guia-aberturas";
const CHAVE_DA_PESSOA = "monjaro-guia-pessoa";

function lerAberturas(storage) {
  try {
    const lista = JSON.parse(storage.getItem(CHAVE_DAS_ABERTURAS) ?? "[]");
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

// Cada abertura entra na contagem: um evento por abertura, atribuído à pessoa
// que abriu a página naquele momento.
export function registrarAbertura(storage, pessoa, agora = new Date()) {
  const aberturas = lerAberturas(storage);
  aberturas.push({ pessoa, abertaEm: agora.toISOString() });
  storage.setItem(CHAVE_DAS_ABERTURAS, JSON.stringify(aberturas));
  return aberturas.length;
}

// Todas as aberturas de uma pessoa, na ordem em que aconteceram.
export function aberturasDe(storage, pessoa) {
  return lerAberturas(storage).filter((abertura) => abertura.pessoa === pessoa);
}

// Contagem por pessoa, com a primeira abertura de cada uma: a base do
// percentual que abre a página no primeiro mês de uso.
export function resumoPorPessoa(storage) {
  const resumo = new Map();
  for (const { pessoa, abertaEm } of lerAberturas(storage)) {
    const atual = resumo.get(pessoa) ?? { pessoa, aberturas: 0, primeiraEm: abertaEm };
    atual.aberturas += 1;
    resumo.set(pessoa, atual);
  }
  return [...resumo.values()];
}

// Sem um link com ?pessoa=nome, a pessoa deste navegador é uma identificação
// criada na primeira visita e reutilizada nas seguintes, para que toda abertura
// entre na contagem de alguém.
export function pessoaDesteNavegador(storage) {
  const existente = storage.getItem(CHAVE_DA_PESSOA);
  if (existente !== null) return existente;
  const criada = `pessoa-${crypto.randomUUID()}`;
  storage.setItem(CHAVE_DA_PESSOA, criada);
  return criada;
}

// No navegador: registra a abertura desta página e, no modo de conferência
// (?registro na URL), mostra a contagem por pessoa guardada neste navegador.
if (typeof document !== "undefined") {
  const parametros = new URLSearchParams(window.location.search);
  const storage = window.localStorage;
  const doLink = (parametros.get("pessoa") ?? "").trim();
  const pessoa = doLink === "" ? pessoaDesteNavegador(storage) : doLink;
  registrarAbertura(storage, pessoa);

  if (parametros.has("registro")) {
    const secao = document.getElementById("registro-de-aberturas");
    const titulo = document.createElement("h2");
    titulo.textContent = "Registro de aberturas";
    const lista = document.createElement("ul");
    for (const resumo of resumoPorPessoa(storage)) {
      const item = document.createElement("li");
      const vezes = resumo.aberturas === 1 ? "abertura" : "aberturas";
      item.textContent = `${resumo.pessoa}: ${resumo.aberturas} ${vezes}, primeira em ${resumo.primeiraEm}`;
      lista.append(item);
    }
    secao.hidden = false;
    secao.append(titulo, lista);
  }
}
