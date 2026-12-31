import { definirFiltro, filtroAtual, mostrarCatalogo } from "./catalogo.js?v=11&b=3.2.1";
import { areaAtividades, enderecoDaSubcategoria, subcategoriasAtividades } from "./temas.js?v=3&b=3.2.1";

function paginaDeAtividades() {
  return document.querySelector("#titulo-atividades")?.textContent.trim() === "Atividades";
}

function prefixoMidia() {
  return paginaDeAtividades() ? "../" : "";
}

export function fecharSubcategorias() {
  const botao = document.querySelector(".abre-subatividades");
  const painel = document.querySelector("#subcategorias-atividades");
  const categoria = botao?.closest(".categoria-subatividades");
  if (botao) botao.setAttribute("aria-expanded", "false");
  if (painel && botao) painel.hidden = true;
  categoria?.classList.remove("categorias-abertas");
}

function fecharMateriais() {
  const botao = document.querySelector(".abre-areas");
  const painel = document.querySelector("#areas-atividade");
  const coluna = document.querySelector("#subareas-coluna");
  const categoria = botao?.closest(".categoria-atividades");
  if (!botao || !painel) return;
  botao.setAttribute("aria-expanded", "false");
  painel.hidden = true;
  if (coluna) coluna.hidden = true;
  categoria?.classList.remove("categorias-abertas");
  painel.querySelectorAll("[data-area]").forEach((item) => item.setAttribute("aria-expanded", "false"));
  painel.querySelectorAll(".subareas-acordeao").forEach((item) => item.remove());
}

function pintarCartoes() {
  const filtro = filtroAtual();
  document.querySelectorAll("[data-subcategoria-atividade]").forEach((item) => {
    const ativo = filtro.area === areaAtividades && filtro.tema === item.dataset.tema;
    item.setAttribute("aria-pressed", String(ativo));
  });
}

function cartaoCatalogo(item) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = `subcategoria-card subcategoria-${item.cor}`;
  botao.dataset.subcategoriaAtividade = "";
  botao.dataset.tema = item.nome;
  botao.setAttribute("aria-pressed", "false");
  const imagem = document.createElement("img");
  imagem.src = `${prefixoMidia()}${item.ilustracao}?v=1`;
  imagem.alt = "";
  const titulo = document.createElement("span");
  titulo.textContent = item.nome;
  botao.append(imagem, titulo);
  botao.addEventListener("click", () => {
    const atual = filtroAtual();
    const mesmo = atual.area === areaAtividades && atual.tema === item.nome;
    if (mesmo) definirFiltro("", "");
    else definirFiltro(areaAtividades, item.nome);
    pintarCartoes();
    mostrarCatalogo();
    document.querySelector("#atividades")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  return botao;
}

function montarCartoesCatalogo() {
  const grade = document.querySelector("#grade-subcategorias");
  if (!grade || !paginaDeAtividades()) return;
  grade.replaceChildren(...subcategoriasAtividades.map(cartaoCatalogo));
  pintarCartoes();
}

function prepararMenuInicio() {
  const botao = document.querySelector(".abre-subatividades");
  const painel = document.querySelector("#subcategorias-atividades");
  if (!botao || !painel) return;
  const categoria = botao.closest(".categoria-subatividades");
  const grade = painel.querySelector(".subcategorias-grade");
  if (grade && !grade.children.length) {
    subcategoriasAtividades.forEach((item) => {
      const link = document.createElement("a");
      link.className = `subcategoria-card subcategoria-${item.cor}`;
      link.href = enderecoDaSubcategoria(item.nome);
      link.dataset.tema = item.nome;
      const imagem = document.createElement("img");
      imagem.src = `${item.ilustracao}?v=1`;
      imagem.alt = "";
      const titulo = document.createElement("span");
      titulo.textContent = item.nome;
      link.append(imagem, titulo);
      grade.append(link);
    });
  }

  const fechar = () => fecharSubcategorias();

  botao.addEventListener("click", (evento) => {
    evento.stopPropagation();
    const aberto = botao.getAttribute("aria-expanded") === "true";
    if (aberto) fechar();
    else {
      fecharMateriais();
      botao.setAttribute("aria-expanded", "true");
      painel.hidden = false;
      categoria?.classList.add("categorias-abertas");
    }
  });

  painel.addEventListener("click", (evento) => evento.stopPropagation());
  document.addEventListener("click", fechar);
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") fechar();
  });
}

export function prepararSubcategorias() {
  prepararMenuInicio();
  montarCartoesCatalogo();
  window.addEventListener("popstate", pintarCartoes);
}
