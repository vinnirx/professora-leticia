import { abrirCarrinho, guardarNoCarrinho, prepararCarrinho, rotuloAdicionar } from "./carrinho.js?v=2&b=3.1.1";
import { abrirPix, prepararCheckout } from "./checkout.js?v=13&b=3.1.1";
import { decidirFicha, idPedido, respostaAindaVale } from "./ficha-atividade.js?v=1&b=3.1.1";
import { publicarOferta } from "./ofertas.js?b=3.1.1";
import { enderecoDeMidia } from "./rotas.js?v=2&b=3.1.1";
import { dinheiro, linhas } from "./texto.js?b=3.1.1";

function preencherFicha(atividade) {
  const uso = document.querySelector("#ficha-uso");
  if (uso) {
    uso.textContent = atividade.uso || "";
    uso.hidden = !atividade.uso;
  }
  document.querySelector("#ficha-titulo").textContent = atividade.titulo;
  document.title = `${atividade.titulo} — Inclusão no Cotidiano`;
  document.querySelectorAll("[data-preco]").forEach((elemento) => {
    elemento.textContent = dinheiro(atividade.preco);
  });
  const texto = document.querySelector("#ficha-texto");
  texto.replaceChildren();
  linhas(atividade.explicacao).forEach((paragrafo) => {
    const p = document.createElement("p");
    p.textContent = paragrafo;
    texto.append(p);
  });
  const habilidades = linhas(atividade.habilidades);
  const tituloHabilidades = document.querySelector("#ficha-habilidades-titulo");
  const lista = document.querySelector("#ficha-habilidades");
  tituloHabilidades.hidden = habilidades.length === 0;
  lista.hidden = habilidades.length === 0;
  lista.replaceChildren();
  habilidades.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    lista.append(li);
  });
  const amostra = document.querySelector("#ficha-amostra");
  const imagem = amostra?.querySelector("img");
  if (amostra && imagem && atividade.capa) {
    amostra.hidden = false;
    imagem.src = enderecoDeMidia(atividade.capa);
    imagem.alt = atividade.capaAlt || "";
  } else if (amostra) {
    amostra.hidden = true;
  }
  const informacoes = Array.isArray(atividade.informacoes) ? atividade.informacoes.filter((item) => item?.[0] && item?.[1]) : [];
  const tituloInfo = document.querySelector("#ficha-info-titulo");
  const fichaInfo = document.querySelector("#ficha-info");
  if (tituloInfo && fichaInfo) {
    tituloInfo.hidden = informacoes.length === 0;
    fichaInfo.hidden = informacoes.length === 0;
    fichaInfo.replaceChildren();
    informacoes.forEach(([rotulo, valor]) => {
      const linha = document.createElement("div");
      const termo = document.createElement("dt");
      const descricao = document.createElement("dd");
      termo.textContent = rotulo;
      descricao.textContent = valor;
      linha.append(termo, descricao);
      fichaInfo.append(linha);
    });
  }
  const extra = document.querySelector("#ficha-extra");
  const inclui = linhas(atividade.inclui);
  extra.textContent = inclui[0] || "Para imprimir.";
  const comprar = document.querySelector("#comprar");
  comprar.dataset.id = atividade.id;
  comprar.textContent = rotuloAdicionar(atividade.id);
  comprar.onclick = () => {
    if (atividade.id !== idPedido(new URLSearchParams(location.search).get("id"))) return;
    guardarNoCarrinho({
      id: atividade.id,
      titulo: atividade.titulo,
      resumo: atividade.resumo,
      inclui,
      preco: Number(atividade.preco),
    });
    abrirCarrinho();
  };
}

let pedidoAtual = 0;

function mostrarEstado(estado) {
  const espera = document.querySelector("#ficha-espera");
  const erro = document.querySelector("#ficha-erro");
  const fora = document.querySelector("#ficha-fora");
  const corpo = document.querySelector("#ficha-corpo");
  const comprar = document.querySelector("#comprar");
  if (espera) espera.hidden = estado !== "espera";
  if (erro) erro.hidden = estado !== "erro";
  if (fora) fora.hidden = estado !== "indisponivel";
  if (corpo) corpo.hidden = estado !== "pronto";
  if (comprar) comprar.hidden = estado !== "pronto";
  if (estado !== "pronto" && comprar) {
    comprar.dataset.id = "";
    comprar.onclick = null;
  }
}

function idAtual() {
  return idPedido(new URLSearchParams(location.search).get("id"));
}

async function abrirAtividade() {
  const pedido = ++pedidoAtual;
  const id = idAtual();
  mostrarEstado("espera");
  document.title = "Atividade — Inclusão no Cotidiano";
  if (!id || !window.contaPronta) {
    mostrarEstado(id ? "erro" : "indisponivel");
    return;
  }
  try {
    const conta = await window.contaPronta;
    if (!respostaAindaVale(pedido, pedidoAtual, id, idAtual())) return;
    if (!conta?.configurada || !conta.atividade) {
      mostrarEstado("erro");
      return;
    }
    const remota = await conta.atividade(id);
    if (!respostaAindaVale(pedido, pedidoAtual, id, idAtual())) return;
    const decisao = decidirFicha({
      id,
      remota,
      autoridade: Boolean(conta.vitrineAutoritativa),
      falhou: false,
    });
    if (decisao.estado !== "pronto") {
      mostrarEstado(decisao.estado);
      return;
    }
    publicarOferta(decisao.atividade);
    preencherFicha(decisao.atividade);
    mostrarEstado("pronto");
  } catch {
    if (!respostaAindaVale(pedido, pedidoAtual, id, idAtual())) return;
    mostrarEstado("erro");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  prepararCarrinho(abrirPix);
  prepararCheckout();
  document.querySelector("#ficha-tentar")?.addEventListener("click", abrirAtividade);
  abrirAtividade();
});

window.addEventListener("pageshow", (evento) => {
  if (!evento.persisted) return;
  const corpo = document.querySelector("#ficha-corpo");
  const mostrado = document.querySelector("#comprar")?.dataset.id || "";
  if (corpo && !corpo.hidden && mostrado && mostrado === idAtual()) return;
  abrirAtividade();
});
