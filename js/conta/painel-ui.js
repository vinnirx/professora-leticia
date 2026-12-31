const ROTULOS = {
  visao: "Visão geral",
  atividades: "Atividades",
  arquivos: "Arquivos PDF",
  pedidos: "Pedidos",
  financeiro: "Financeiro",
  clientes: "Clientes",
  relatorios: "Relatórios",
  suporte: "Suporte",
  equipe: "Equipe e permissões",
  configuracoes: "Configurações",
};

function atualizarRecolher(botao, recolhido) {
  if (!botao) return;
  const rotulo = recolhido ? "Expandir menu" : "Recolher menu";
  botao.setAttribute("aria-pressed", String(recolhido));
  botao.setAttribute("aria-label", rotulo);
  botao.title = rotulo;
  const caminho = botao.querySelector("path");
  if (caminho) caminho.setAttribute("d", recolhido ? "M9 6.5 15 12 9 17.5" : "M15 6.5 9 12l6 5.5");
}

export function iniciarPainelUi() {
  const abrir = document.querySelector("#abrir-menu");
  const recolher = document.querySelector("#recolher-menu");
  abrir?.addEventListener("click", () => {
    const aberto = document.body.classList.toggle("menu-aberto");
    abrir.setAttribute("aria-expanded", String(aberto));
  });
  recolher?.addEventListener("click", () => {
    const recolhido = document.body.classList.toggle("menu-recolhido");
    atualizarRecolher(recolher, recolhido);
  });
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      document.body.classList.remove("menu-aberto");
      abrir?.setAttribute("aria-expanded", "false");
    }
  });
  document.querySelectorAll("[data-secao]").forEach((botao) => {
    botao.addEventListener("click", () => {
      const topo = document.querySelector("#topbar-secao");
      if (topo) topo.textContent = ROTULOS[botao.dataset.secao] || "Visão geral";
    });
  });
}

if (document.body.dataset.pagina === "admin" || document.body.classList.contains("previa-30")) {
  iniciarPainelUi();
}
