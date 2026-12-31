const PERFIS = {
  proprietaria: { nome: "Leticia Exemplo", papel: "Proprietária", email: "proprietaria.exemplo@email.invalido", gestao: true },
  superadmin: { nome: "Super Admin Exemplo", papel: "Super Admin", email: "superadmin.exemplo@email.invalido", gestao: true },
  admin: { nome: "Admin Exemplo", papel: "Administrador", email: "admin.exemplo@email.invalido", gestao: true },
  cliente: { nome: "Cliente Exemplo", papel: "Cliente", email: "cliente.exemplo@email.invalido", gestao: false },
  vazia: { nome: "Cliente Sem Compras", papel: "Cliente", email: "vazia.exemplo@email.invalido", gestao: false },
  pendente: { nome: "Cliente Pendente", papel: "Cliente", email: "pendente.exemplo@email.invalido", gestao: false },
};

const BIBLIOTECA = [
  { id: "adicao", titulo: "Situações-Problema de Adição", categoria: "Matemática", formato: "PDF", paginas: "12 páginas", capa: "img/capa-adicao.png", arquivado: false, data: "2026-12-12" },
  { id: "silabas", titulo: "Pareamento de Sílabas", categoria: "Alfabetização", formato: "PDF", paginas: "", capa: "img/capa-silabas.png", arquivado: false, data: "2026-12-12" },
  { id: "celulas", titulo: "Células em cartões", categoria: "Ciências", formato: "PDF", paginas: "", capa: "img/capa-celulas.jpg", arquivado: true, data: "2026-11-02" },
];

const PEDIDOS = {
  cliente: [
    { codigo: "EXEMPLO-31A", data: "12/12/2026", valor: "R$ 15,80", status: "Pagamento confirmado", itens: ["Situações-Problema de Adição", "Pareamento de Sílabas"] },
    { codigo: "EXEMPLO-31B", data: "02/11/2026", valor: "R$ 9,90", status: "Pagamento confirmado", itens: ["Células em cartões"] },
  ],
  pendente: [
    { codigo: "EXEMPLO-31C", data: "28/12/2026", valor: "R$ 9,90", status: "Pagamento pendente", itens: ["Tabuada de exemplo"] },
  ],
  vazia: [],
  proprietaria: [],
  superadmin: [],
  admin: [],
};

function qs(nome) {
  return new URLSearchParams(location.search).get(nome) || "";
}

function pintar() {
  const perfilId = PERFIS[qs("perfil")] ? qs("perfil") : "cliente";
  const perfil = PERFIS[perfilId];
  const celular = qs("vista") === "celular";
  document.body.classList.toggle("vista-celular", celular);
  document.querySelector("#previa-perfil").textContent = `${perfil.papel} · ${celular ? "celular" : "desktop"}`;
  document.querySelector("#avatar").textContent = perfil.nome.charAt(0);
  document.querySelector("#cargo").textContent = perfil.papel;
  document.querySelector("#saudacao").textContent = `Olá, ${perfil.nome}`;
  document.querySelector("#email").textContent = perfil.email;
  document.querySelector("#perfil-nome-previa").textContent = perfil.nome;
  document.querySelector("#perfil-email-previa").textContent = perfil.email;
  document.querySelector("#perfil-papel-previa").textContent = perfil.papel;
  document.querySelector("#abrir-painel").hidden = !perfil.gestao;
  document.querySelector("#indicadores").hidden = perfil.gestao;
  const rotulos = perfil.gestao
    ? { biblioteca: "Meus materiais", pedidos: "Minhas compras", perfil: "Meu perfil", ajuda: "Central de ajuda" }
    : { biblioteca: "Minha biblioteca", pedidos: "Meus pedidos", perfil: "Meu perfil", ajuda: "Central de ajuda" };
  document.querySelectorAll("[data-secao]").forEach((botao) => {
    botao.textContent = rotulos[botao.dataset.secao] || botao.textContent;
  });
  document.querySelector("[data-painel-conta='biblioteca'] h2").textContent = rotulos.biblioteca;
  document.querySelector("[data-painel-conta='pedidos'] h2").textContent = rotulos.pedidos;
  const materiais = perfilId === "cliente" ? BIBLIOTECA : [];
  const pedidos = PEDIDOS[perfilId] || [];
  if (!perfil.gestao) {
    const pagos = pedidos.filter((item) => item.status === "Pagamento confirmado");
    document.querySelector("#ind-materiais").textContent = String(materiais.length);
    document.querySelector("#ind-pedidos").textContent = String(pedidos.length);
    document.querySelector("#ind-total").textContent = pagos.length ? (perfilId === "cliente" ? "R$ 25,70" : "R$ 0,00") : "R$ 0,00";
  }
  const grade = document.querySelector("#lista-biblioteca");
  grade.replaceChildren();
  const vazioBib = document.querySelector("#biblioteca-vazia");
  const termo = (document.querySelector("#busca-biblioteca")?.value || "").toLocaleLowerCase("pt-BR");
  const categoria = document.querySelector("#filtro-categoria")?.value || "";
  const ordem = document.querySelector("#ordem-biblioteca")?.value || "nome";
  const visiveis = materiais
    .filter((item) => (!termo || item.titulo.toLocaleLowerCase("pt-BR").includes(termo)) && (!categoria || item.categoria === categoria))
    .sort((a, b) => ordem === "data" ? String(b.data).localeCompare(String(a.data)) : a.titulo.localeCompare(b.titulo, "pt-BR"));
  const filtros = document.querySelector("#filtros-biblioteca");
  if (filtros) filtros.hidden = !materiais.length;
  if (!materiais.length) {
    vazioBib.hidden = false;
    vazioBib.innerHTML = 'Você ainda não tem materiais nesta conta. <a href="atividades/">Explorar materiais</a>';
  } else if (!visiveis.length) {
    vazioBib.hidden = false;
    vazioBib.textContent = "Nenhum material encontrado com essa busca.";
  } else {
    vazioBib.hidden = true;
    visiveis.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card-biblioteca";
      card.innerHTML = `<img src="${item.capa}" alt="Capa de ${item.titulo}" /><h3>${item.titulo}</h3><p class="meta-material"><span>${item.categoria}</span><span>${item.formato}</span>${item.paginas ? `<span>${item.paginas}</span>` : ""}${item.arquivado ? "<span>Arquivado, já adquirido</span>" : ""}</p><p>Disponível para download.</p><button class="botao" type="button">Baixar PDF</button>`;
      grade.append(card);
    });
  }
  const lista = document.querySelector("#lista-pedidos");
  lista.replaceChildren();
  const vazioPed = document.querySelector("#pedidos-vazios");
  if (!pedidos.length) {
    vazioPed.hidden = false;
  } else {
    vazioPed.hidden = true;
    pedidos.forEach((pedido) => {
      const card = document.createElement("article");
      card.className = "item-conta";
      card.innerHTML = `<h3>Pedido ${pedido.codigo}</h3><p>${pedido.valor} · ${pedido.data} · ${pedido.itens.length} ${pedido.itens.length === 1 ? "material" : "materiais"}</p><p class="situacao">${pedido.status}</p><ul class="pedido-itens">${pedido.itens.map((item) => `<li>${item}</li>`).join("")}</ul>${pedido.status === "Pagamento pendente" ? '<button class="botao" type="button">Continuar pagamento</button>' : ""}`;
      lista.append(card);
    });
  }
}

document.querySelectorAll("[data-secao]").forEach((botao) => {
  botao.addEventListener("click", () => {
    document.querySelectorAll("[data-secao]").forEach((outro) => outro.removeAttribute("aria-current"));
    botao.setAttribute("aria-current", "page");
    document.querySelectorAll("[data-painel-conta]").forEach((secao) => {
      secao.hidden = secao.dataset.painelConta !== botao.dataset.secao;
    });
  });
});

["#busca-biblioteca", "#filtro-categoria", "#ordem-biblioteca"].forEach((seletor) => {
  document.querySelector(seletor)?.addEventListener("input", pintar);
  document.querySelector(seletor)?.addEventListener("change", pintar);
});

pintar();
