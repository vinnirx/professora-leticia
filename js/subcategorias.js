import { definirFiltro, filtroAtual, mostrarCatalogo } from "./catalogo.js?v=11&b=3.2.2";
import { areaAtividades } from "./temas.js?v=3&b=3.2.2";

function paginaDeAtividades() {
  return document.querySelector("#titulo-atividades")?.textContent.trim() === "Atividades";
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

function pintarItens() {
  const filtro = filtroAtual();
  document.querySelectorAll("[data-subcategoria-atividade]").forEach((item) => {
    const ativo = filtro.area === areaAtividades && filtro.tema === item.dataset.tema;
    item.setAttribute("aria-pressed", String(ativo));
  });
}

function prepararCatalogo() {
  if (!paginaDeAtividades()) return;
  document.querySelectorAll("[data-subcategoria-atividade]").forEach((item) => {
    item.addEventListener("click", () => {
      const tema = item.dataset.tema;
      const atual = filtroAtual();
      const mesmo = atual.area === areaAtividades && atual.tema === tema;
      if (mesmo) definirFiltro("", "");
      else definirFiltro(areaAtividades, tema);
      pintarItens();
      mostrarCatalogo();
      document.querySelector("#atividades")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  pintarItens();
}

function prepararMenuInicio() {
  const botao = document.querySelector(".abre-subatividades");
  const painel = document.querySelector("#subcategorias-atividades");
  if (!botao || !painel) return;
  const categoria = botao.closest(".categoria-subatividades");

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
  prepararCatalogo();
  window.addEventListener("popstate", pintarItens);
}
