const materiais = [
  {
    categoria: "Alfabetização",
    titulo: "Pareamento de Vogais",
    detalhe: "PDF · 2 páginas",
    capa: "img/logo-inclusao.png",
  },
  {
    categoria: "Matemática",
    titulo: "Situações-Problema de Adição com Apoio Visual para interpretação de enunciados longos",
    detalhe: "PDF · 12 páginas",
    capa: "img/logo-inclusao.png",
  },
  {
    categoria: "",
    titulo: "Material antigo",
    detalhe: "PDF",
    capa: "",
  },
  {
    categoria: "Ciências",
    titulo: "Células",
    detalhe: "",
    capa: "img/logo-inclusao.png",
  },
];

const chamados = [
  {
    assunto: "Download",
    status: "Aberto",
    tipo: "neutro",
    protocolo: "AJ-EXEMPLO1",
    mensagens: [
      { autor: "Você", data: "31/12/2026, 10:12", texto: "Não consegui abrir o PDF depois da compra." },
      { autor: "Equipe", data: "31/12/2026, 10:40", texto: "Recebemos o protocolo e vamos conferir o arquivo." },
      { autor: "Você", data: "31/12/2026, 11:05", texto: "Obrigado. Continuo na mesma conta." },
    ],
  },
  {
    assunto: "Pagamento",
    status: "Resolvido",
    tipo: "ok",
    protocolo: "AJ-EXEMPLO2",
    resolvido: true,
    mensagens: [
      { autor: "Você", data: "30/12/2026, 16:20", texto: "O Pix ficou em conferência." },
      { autor: "Equipe", data: "30/12/2026, 17:02", texto: "O pagamento foi confirmado e o material já está na biblioteca." },
    ],
  },
];

function indicador(rotulo, valor, nota, classe) {
  const artigo = document.createElement("article");
  artigo.className = "indicador";
  const icone = document.createElement("span");
  icone.className = `indicador-icone ${classe}`;
  icone.setAttribute("aria-hidden", "true");
  const texto = document.createElement("div");
  texto.className = "indicador-texto";
  texto.innerHTML = `<span>${rotulo}</span><strong>${valor}</strong><small>${nota}</small>`;
  artigo.append(icone, texto);
  return artigo;
}

function cartao(item) {
  const artigo = document.createElement("article");
  artigo.className = "card-biblioteca";
  const capa = document.createElement("div");
  capa.className = "capa-material";
  if (item.capa) {
    const imagem = document.createElement("img");
    imagem.src = item.capa;
    imagem.alt = "";
    capa.append(imagem);
  } else {
    const vazia = document.createElement("div");
    vazia.className = "capa-vazia";
    vazia.textContent = "Sem capa cadastrada";
    capa.append(vazia);
  }
  const corpo = document.createElement("div");
  corpo.className = "card-biblioteca-corpo";
  if (item.categoria) {
    const categoria = document.createElement("p");
    categoria.className = "categoria-material";
    categoria.textContent = item.categoria;
    corpo.append(categoria);
  }
  const titulo = document.createElement("h3");
  titulo.textContent = item.titulo;
  corpo.append(titulo);
  if (item.detalhe) {
    const meta = document.createElement("p");
    meta.className = "meta-material";
    meta.textContent = item.detalhe;
    corpo.append(meta);
  }
  const disponivel = document.createElement("p");
  disponivel.className = "disponivel-material";
  disponivel.textContent = "Disponível";
  const botao = document.createElement("button");
  botao.className = "botao botao-baixar";
  botao.type = "button";
  botao.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v10"/><path d="m8.2 11.2 3.8 3.8 3.8-3.8"/><path d="M5 18.5h14"/></svg><span>Baixar PDF</span>`;
  corpo.append(disponivel, botao);
  artigo.append(capa, corpo);
  return artigo;
}

const params = new URLSearchParams(location.search);
if (params.get("vista") === "celular") document.body.classList.add("vista-celular");
if (params.get("vista") === "tablet") document.body.classList.add("vista-tablet");

const vazio = params.get("perfil") === "vazio";
document.querySelector("#saudacao-previa").textContent = vazio ? "Olá, Cliente Sem Compra" : "Olá, Cliente Exemplo";
document.querySelector("#indicadores-previa").replaceChildren(
  indicador("Materiais", vazio ? "0" : "4", "Disponíveis para download", "icone-verde"),
  indicador("Pedidos", vazio ? "0" : "3", "Cada código conta uma vez", "icone-azul"),
  indicador("Compras confirmadas", vazio ? "R$ 0,00" : "R$ 24,80", "Soma dos pagamentos confirmados", "icone-coral"),
);

const grade = document.querySelector("#previa-grade");
const vazioTexto = document.querySelector("#previa-biblioteca-vazia");
if (vazio) {
  vazioTexto.hidden = false;
} else {
  materiais.forEach((item) => grade.append(cartao(item)));
}

const lista = document.querySelector("#previa-chamados");
chamados.forEach((item) => {
  const artigo = document.createElement("article");
  artigo.className = "chamado-conta";
  artigo.innerHTML = `<div class="chamado-conta-topo"><h3>${item.assunto}</h3><div class="chamado-conta-marcas"><span class="situacao situacao-${item.tipo}">${item.status}</span><span class="chamado-protocolo">${item.protocolo}</span></div></div>`;
  const historico = document.createElement("div");
  historico.className = "chamado-historico";
  item.mensagens.forEach((mensagem) => {
    const bloco = document.createElement("article");
    bloco.className = mensagem.autor === "Equipe" ? "mensagem-suporte mensagem-equipe" : "mensagem-suporte mensagem-cliente";
    bloco.innerHTML = `<p class="mensagem-suporte-meta">${mensagem.autor} · ${mensagem.data}</p><p>${mensagem.texto}</p>`;
    historico.append(bloco);
  });
  artigo.append(historico);
  if (item.resolvido) {
    const nota = document.createElement("p");
    nota.className = "chamado-resolvido";
    nota.textContent = "Esta solicitação está resolvida. Você ainda pode enviar uma mensagem. O status permanece Resolvido até a equipe atualizar o atendimento.";
    artigo.append(nota);
  }
  lista.append(artigo);
});

document.querySelectorAll(".conta-nav button").forEach((botao) => {
  botao.addEventListener("click", () => {
    document.querySelectorAll(".conta-nav button").forEach((outro) => outro.removeAttribute("aria-current"));
    botao.setAttribute("aria-current", "page");
    document.querySelector("#previa-biblioteca").hidden = botao.dataset.secao !== "biblioteca";
    document.querySelector("#previa-ajuda").hidden = botao.dataset.secao !== "ajuda";
  });
});
