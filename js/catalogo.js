import { abrirCarrinho, guardarNoCarrinho, pintarCarrinho } from "./carrinho.js?v=2&b=3.2.1";
import { mesclarOferta, publicarOfertas } from "./ofertas.js?b=3.2.1";
import { escolherNovidades, filtrarCatalogo, montarVitrine, ordenarPorTitulo, paginaDoCatalogo } from "./vitrine.js?v=6&b=3.2.1";
import { dinheiro, escapar, linhas } from "./texto.js?b=3.2.1";
import { enderecoDeMidia, paginaAtividade } from "./rotas.js?v=2&b=3.2.1";

const grade = document.querySelector("#grade");
let catalogo = [];
let areaEscolhida = "";
let temaEscolhido = "";
let paginaEscolhida = null;
let consultaAnterior = null;
let rolarParaLista = false;
let gravarHistorico = false;
let vitrinePronta = false;

export function filtroAtual() {
  return { area: areaEscolhida, tema: temaEscolhido };
}

export function definirFiltro(area, tema) {
  areaEscolhida = area;
  temaEscolhido = tema;
}

export function limparFiltro() {
  areaEscolhida = "";
  temaEscolhido = "";
}

function temasDoItem(item) {
  if (Array.isArray(item.temas) && item.temas.length) return [...new Set(item.temas)];
  if (item.tema) return [item.tema];
  if (item.id === "adicao" || item.id === "adicao-50" || item.id === "resolver-problemas") return ["Situações-Problema"];
  if (item.id === "silabas") return ["Separação e Classificação Silábica"];
  if (item.id === "celulas") return ["Células"];
  return [];
}

function paraCartao(item) {
  return {
    id: item.id,
    titulo: item.titulo,
    uso: item.uso || "",
    resumo: item.resumo || "",
    inclui: Array.isArray(item.inclui) ? item.inclui : linhas(item.inclui),
    preco: Number(item.preco),
    download: item.arquivo || item.download,
    pagina: paginaAtividade(item.id),
    area: item.area || (item.id === "adicao" || item.id === "adicao-50" || item.id === "resolver-problemas" ? "Matemática" : item.id === "silabas" ? "Português" : item.id === "celulas" ? "Ciências" : ""),
    temas: temasDoItem(item),
    destaque: item.destaque !== false,
    explicacao: item.explicacao || "",
    habilidades: Array.isArray(item.habilidades) ? item.habilidades : linhas(item.habilidades),
    capa: enderecoDeMidia(item.capa || ""),
    capaAlt: item.capaAlt || "",
    publicadaEm: item.publicada_em || item.publicadaEm || "",
    arquivadaEm: item.arquivada_em || item.arquivadaEm || "",
  };
}

function cartao(atividade) {
  const artigo = document.createElement("article");
  artigo.className = "card";
  artigo.innerHTML = `
    <div class="amostra amostra-capa">
      <img src="${escapar(atividade.capa)}" alt="${escapar(atividade.capaAlt)}" />
    </div>
    <div class="oferta">
      <h3><a href="${atividade.pagina}">${escapar(atividade.titulo)}</a></h3>
      <p class="preco">${dinheiro(atividade.preco)}</p>
      <a class="botao comprar" href="${atividade.pagina}">Ver Atividade</a>
      <button class="botao botao-secundario adicionar-carrinho" type="button">Adicionar ao carrinho</button>
    </div>
  `;
  if (!atividade.capa) artigo.querySelector(".amostra")?.remove();
  const adicionar = artigo.querySelector(".adicionar-carrinho");
  adicionar.dataset.id = atividade.id;
  adicionar.addEventListener("click", () => {
    guardarNoCarrinho(atividade);
    abrirCarrinho();
  });
  return artigo;
}

function textoBusca(atividade) {
  return [
    atividade.titulo,
    atividade.resumo,
    atividade.uso,
    atividade.area,
    ...(atividade.temas || []),
    ...(atividade.inclui || []),
  ]
    .join(" ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}


function paginaDeAtividades() {
  return document.querySelector("#titulo-atividades")?.textContent.trim() === "Atividades";
}

function paginaNaUrl() {
  return new URLSearchParams(location.search).get("pagina") ?? "1";
}

function aplicarFiltroDaUrl() {
  if (!paginaDeAtividades()) return;
  const params = new URLSearchParams(location.search);
  areaEscolhida = params.get("area") || "";
  temaEscolhido = params.get("tema") || "";
}

function escreverPagina(pagina) {
  if (!paginaDeAtividades() || (!vitrinePronta && !gravarHistorico)) return;
  const url = new URL(location.href);
  if (pagina <= 1) url.searchParams.delete("pagina");
  else url.searchParams.set("pagina", String(pagina));
  if (areaEscolhida) url.searchParams.set("area", areaEscolhida);
  else url.searchParams.delete("area");
  if (temaEscolhido) url.searchParams.set("tema", temaEscolhido);
  else url.searchParams.delete("tema");
  const destino = `${url.pathname}${url.search}${url.hash}`;
  const atual = `${location.pathname}${location.search}${location.hash}`;
  if (destino === atual) {
    gravarHistorico = false;
    return;
  }
  history[gravarHistorico ? "pushState" : "replaceState"]({ pagina }, "", destino);
  gravarHistorico = false;
}

function irParaPagina(numero) {
  paginaEscolhida = numero;
  gravarHistorico = true;
  rolarParaLista = true;
  mostrarCatalogo();
}

function pintarPaginacao(resultado) {
  const nav = document.querySelector("#paginacao");
  if (!nav) return;
  nav.replaceChildren();
  const unica = resultado.paginas <= 1;
  nav.hidden = unica;
  if (unica) return;
  const criar = (rotulo, destino, desabilitado, atual = false) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = rotulo;
    botao.disabled = desabilitado;
    if (atual) botao.setAttribute("aria-current", "page");
    else if (!desabilitado) botao.addEventListener("click", () => irParaPagina(destino));
    return botao;
  };
  nav.append(
    criar("Anterior", resultado.pagina - 1, resultado.pagina === 1),
    ...Array.from({ length: resultado.paginas }, (_, indice) => criar(String(indice + 1), indice + 1, false, indice + 1 === resultado.pagina)),
    criar("Próxima", resultado.pagina + 1, resultado.pagina === resultado.paginas),
  );
}

function mostrarSugestoes(visiveis, termo) {
  const lista = document.querySelector("#sugestoes");
  if (!lista) return;
  lista.replaceChildren();
  if (!termo) {
    lista.hidden = true;
    return;
  }
  visiveis.forEach((atividade) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = atividade.pagina;
    link.textContent = atividade.titulo;
    const preco = document.createElement("span");
    preco.textContent = dinheiro(atividade.preco);
    link.append(preco);
    item.append(link);
    lista.append(item);
  });
  lista.hidden = visiveis.length === 0;
}

export function mostrarCatalogo() {
  if (!grade) return;
  const campo = document.querySelector("#busca-atividade");
  const termo = campo?.value.trim() || "";
  const normal = termo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const secaoNovidades = document.querySelector("#titulo-atividades")?.textContent.trim() === "Novidades";
  if (secaoNovidades) {
    const encontradas = catalogo.filter((item) => {
      const cabeBusca = !normal || textoBusca(item).includes(normal);
      if (normal) return cabeBusca;
      const cabeArea = !areaEscolhida || item.area === areaEscolhida;
      const cabeTema = !temaEscolhido || (item.temas || []).includes(temaEscolhido);
      if (areaEscolhida || temaEscolhido) return cabeArea && cabeTema;
      if (secaoNovidades) return true;
      return item.destaque !== false;
    });
    const visiveis = secaoNovidades && !normal && !areaEscolhida && !temaEscolhido
      ? escolherNovidades(encontradas)
      : encontradas.slice(0, normal || areaEscolhida || temaEscolhido ? undefined : 9);
    grade.replaceChildren();
    visiveis.forEach((atividade) => grade.append(cartao(atividade)));
    mostrarSugestoes(visiveis, termo);
    publicarEstado(visiveis, termo, normal);
    pintarSubcategorias();
    pintarCarrinho();
    return;
  }

  const consulta = `${normal}\n${areaEscolhida}\n${temaEscolhido}`;
  let pedida = paginaEscolhida ?? paginaNaUrl();
  if (consultaAnterior !== null && consulta !== consultaAnterior) {
    pedida = 1;
    paginaEscolhida = 1;
    if (paginaNaUrl() !== "1") rolarParaLista = true;
  }
  consultaAnterior = consulta;
  const ordenadas = ordenarPorTitulo(filtrarCatalogo(catalogo, {
    termo,
    area: areaEscolhida,
    tema: temaEscolhido,
  }));
  const resultado = paginaDoCatalogo(ordenadas, pedida);
  escreverPagina(resultado.pagina);
  grade.replaceChildren();
  resultado.itens.forEach((atividade) => grade.append(cartao(atividade)));
  mostrarSugestoes(ordenadas, termo);
  publicarEstado(resultado.itens, termo, normal, !termo && !areaEscolhida && !temaEscolhido);
  pintarSubcategorias();
  pintarPaginacao(resultado);
  if (rolarParaLista) {
    rolarParaLista = false;
    document.querySelector("#atividades")?.scrollIntoView({ block: "start" });
  }
  pintarCarrinho();
}

function pintarSubcategorias() {
  document.querySelectorAll("[data-subcategoria-atividade]").forEach((item) => {
    const ativo = areaEscolhida === "Atividades" && temaEscolhido === item.dataset.tema;
    item.setAttribute("aria-pressed", String(ativo));
  });
}

function publicarEstado(visiveis, termo, normal, catalogoVazio = false) {
  const vazio = document.querySelector("#busca-vazia");
  const aviso = document.querySelector("#busca-vazia-texto");
  const cartaz = vazio?.querySelector("img");
  if (vazio && aviso && cartaz) {
    const semConteudo = !visiveis.length && !normal && Boolean(temaEscolhido || areaEscolhida);
    vazio.hidden = visiveis.length > 0;
    vazio.classList.toggle("em-breve", semConteudo);
    cartaz.hidden = true;
    aviso.hidden = visiveis.length > 0;
    if (!visiveis.length) {
      aviso.textContent = semConteudo
        ? "Em breve, novos materiais nesta categoria!"
        : catalogoVazio
          ? "Nenhuma atividade disponível."
          : `Nenhuma atividade com “${termo}”.`;
    }
  }
  const voltar = document.querySelector("#voltar-destaque");
  if (voltar) voltar.hidden = !vazio?.classList.contains("em-breve") || vazio.hidden;
}

export function prepararBusca() {
  document.querySelectorAll('a[href="#inicio"]').forEach((link) => {
    link.addEventListener("click", () => {
      const campo = document.querySelector("#busca-atividade");
      if (!campo?.value) return;
      campo.value = "";
      mostrarCatalogo();
    });
  });
}

export async function iniciarCatalogo() {
  if (!grade) return;
  const locais = window.loja.atividades.map(paraCartao);
  document.querySelector("#busca-atividade")?.addEventListener("input", mostrarCatalogo);
  document.querySelector("#voltar-destaque")?.addEventListener("click", () => {
    limparFiltro();
    document.querySelectorAll("[data-area], [data-tema], [data-subcategoria-atividade]").forEach((item) => {
      item.setAttribute("aria-pressed", "false");
      if (item.hasAttribute("aria-expanded")) item.setAttribute("aria-expanded", "false");
    });
    mostrarCatalogo();
    document.querySelector("#atividades")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  window.addEventListener("popstate", () => {
    if (!paginaDeAtividades()) return;
    aplicarFiltroDaUrl();
    paginaEscolhida = null;
    rolarParaLista = true;
    mostrarCatalogo();
  });
  aplicarFiltroDaUrl();
  const concluirVitrine = () => {
    vitrinePronta = true;
    mostrarCatalogo();
  };
  if (!window.contaPronta) return;
  try {
    const conta = await window.contaPronta;
    if (!conta?.configurada) return;
    const remotas = await conta.atividades();
    const autoridade = Boolean(conta.vitrineAutoritativa);
    if (!remotas.length && !autoridade) return;
    const vindas = remotas.map(paraCartao);
    const locaisPorId = new Map(locais.map((item) => [item.id, item]));
    catalogo = montarVitrine([], vindas, autoridade).map((item) => mesclarOferta(item, locaisPorId.get(item.id)));
    publicarOfertas(catalogo);
    concluirVitrine();
  } catch {
    catalogo = [];
  }
}
