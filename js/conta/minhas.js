import { origemDaImagemPix } from "../imagem-pix.js?v=1&b=3.2.2";
import { aviso, moeda, quando } from "./avisos.js?b=3.2.2";
import { protocoloVisivel, rotuloAssunto, rotuloSolicitacao } from "../suporte.js?v=1&b=3.2.2";
import { mensagensEmOrdem, tipoDaSituacao } from "./cartao-suporte.js?b=3.2.2";
import { acionarSaida } from "./saida.js?b=3.2.2";
import { administra, rotuloPapel } from "./papeis.js?b=3.2.2";
import { agruparPorCodigo, apresentacao, intervaloDaTela, podeOcultar, prioridadeDaAcao } from "./retomada.js?v=2&b=3.2.2";
import { enderecoDeMidia, rota } from "../rotas.js?b=3.2.2";
import { linkAjuda, MENSAGEM_COMPRA_INDISPONIVEL } from "../texto.js?b=3.2.2";
import {
  categoriasDaBiblioteca,
  detalheFormatoPaginas,
  filtrarBiblioteca,
  indicadoresCliente,
  inicialDoNome,
  materiaisDaBiblioteca,
  ordenarBiblioteca,
  podeAbrirPainel,
  rotuloStatusPedido,
  saudacaoDaConta,
} from "./biblioteca.js?b=3.2.2";

function contato(pedido, motivo) {
  const link = document.createElement("a");
  link.className = "botao botao-secundario";
  link.textContent = "Falar com a Letícia";
  link.href = linkAjuda({ txid: pedido.txid, motivo });
  return link;
}

function selo(tipo, texto) {
  const marca = document.createElement("p");
  marca.className = `situacao situacao-${tipo}`;
  marca.textContent = texto;
  return marca;
}

function cartaoPedido(pedido, loja) {
  const artigo = document.createElement("article");
  artigo.className = "item-conta";
  const titulo = document.createElement("h3");
  titulo.textContent = `Pedido ${pedido.txid}`;
  const meta = document.createElement("p");
  const data = pedido.criado_em ? quando.format(new Date(pedido.criado_em)) : "";
  const quantidade = (pedido.atividades || [pedido.atividade_id]).filter(Boolean).length;
  meta.textContent = `${moeda.format(Number(pedido.valor))}${data ? ` · ${data}` : ""} · ${quantidade} ${quantidade === 1 ? "material" : "materiais"}`;
  artigo.append(titulo, meta);
  const itens = document.createElement("ul");
  itens.className = "pedido-itens";
  materiaisDoPedido(pedido).forEach((material) => {
    const linha = document.createElement("li");
    linha.textContent = material.titulo;
    itens.append(linha);
  });
  artigo.append(itens);
  const estado = document.createElement("p");
  estado.className = "aviso-conta";
  estado.setAttribute("role", "status");
  if (pedido.status === "estornado" || pedido.status === "cancelado") {
    const acao = pedido.status === "estornado" ? "estornado" : "tentativa";
    const visual = apresentacao(acao);
    const motivo = pedido.status === "estornado" ? "Meu pagamento foi estornado." : "Meu pedido foi cancelado.";
    artigo.append(selo(visual.tipo, visual.titulo), estado, contato(pedido, motivo));
    estado.textContent = pedido.status === "estornado"
      ? "Este pagamento foi estornado. O PDF deixa de ficar disponível."
      : "Este pedido foi cancelado. O PDF continua bloqueado.";
    botoesSecundarios(artigo, pedido, loja, { cancelavel: false, ocultavel: podeOcultar(acao) });
    acompanharPedido(artigo, pedido, loja, acao);
    return artigo;
  }
  if (pedido.status !== "pago") {
    artigo.append(
      selo("espera", rotuloStatusPedido(pedido.status)),
      estado,
      contato(pedido, "Meu Pix ainda não foi confirmado."),
    );
    estado.textContent = "Estamos conferindo se existe um Pix válido. Nenhum pagamento novo foi gerado.";
    acompanharPedido(artigo, pedido, loja, "aguardar");
    return artigo;
  }
  artigo.append(selo("ok", "Pagamento confirmado"), estado, contato(pedido, "Preciso de ajuda com este pedido."));
  estado.textContent = "Pagamento confirmado. Os materiais desta compra ficam na biblioteca.";
  acompanharPedido(artigo, pedido, loja, "confirmar");
  return artigo;
}

function materiaisDoPedido(pedido) {
  const ids = Array.isArray(pedido.atividades) && pedido.atividades.length
    ? pedido.atividades
    : [pedido.atividade_id].filter(Boolean);
  const titulos = Array.isArray(pedido.titulos) ? pedido.titulos : [];
  return ids.map((id, indice) => ({
    id,
    titulo: titulos[indice] || "Material",
  }));
}

function botaoDownload(pedido, loja, material) {
  const botao = document.createElement("button");
  botao.className = "botao botao-baixar";
  botao.type = "button";
  botao.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.5v10"/><path d="m8.2 11.2 3.8 3.8 3.8-3.8"/><path d="M5 18.5h14"/></svg><span>Baixar PDF</span>`;
  botao.addEventListener("click", async () => {
    const artigo = botao.closest(".item-conta, .card-biblioteca");
    const estado = artigo?.querySelector(".aviso-conta");
    botao.disabled = true;
    try {
      await loja.baixar(material.id);
      if (estado) aviso(estado, "O download começou.", true);
    } catch (erro) {
      artigo?.querySelector(".situacao")?.replaceWith(selo("problema", "Problema para baixar"));
      const mensagem = erro?.message === "entrar"
        ? "Entre de novo para baixar este material."
        : erro?.message === "negado"
          ? "Este material ainda não está liberado."
          : erro?.message === "tentar"
            ? "O download não respondeu. Tente de novo."
            : "O PDF não saiu. Fale com a Letícia e informe o código do pedido.";
      if (estado) aviso(estado, mensagem);
      if (estado && artigo && !artigo.querySelector("a[href^='mailto:']")) {
        artigo.append(contato(pedido, "O pagamento está confirmado, mas o PDF não baixou."));
      }
    }
    botao.disabled = false;
  });
  return botao;
}

function mostrarDownloads(artigo, pedido, loja, estado) {
  if (artigo.querySelector("[data-downloads]")) return;
  const caixa = document.createElement("div");
  caixa.className = "downloads-pedido";
  caixa.dataset.downloads = "sim";
  materiaisDoPedido(pedido).forEach((material) => {
    const linha = document.createElement("div");
    linha.className = "linha-download";
    const nome = document.createElement("span");
    nome.textContent = material.titulo;
    linha.append(nome, botaoDownload(pedido, loja, material));
    caixa.append(linha);
  });
  artigo.insertBefore(caixa, estado);
}

function botaoDaConta(pedido, acao) {
  const visual = apresentacao(acao);
  const botao = document.createElement("button");
  botao.className = "botao";
  botao.type = "button";
  botao.dataset.acao = acao;
  botao.textContent = visual.botao;
  return botao;
}

function mostrarPix(artigo, resultado) {
  let caixa = artigo.querySelector(".pix-retomado");
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.className = "pix-retomado";
    artigo.append(caixa);
  }
  caixa.replaceChildren();
  const valor = document.createElement("p");
  const titulos = (resultado.titulos || []).filter(Boolean).join(", ");
  valor.textContent = `Valor ${moeda.format(Number(resultado.valor || 0))}${titulos ? ` · ${titulos}` : ""}`;
  const prazo = document.createElement("p");
  prazo.textContent = resultado.expiraEm
    ? `Vencimento ${new Date(resultado.expiraEm).toLocaleString("pt-BR")}`
    : "Use este mesmo Pix até o vencimento informado pelo banco.";
  const recebedor = document.createElement("p");
  recebedor.textContent = "O recebedor é Letícia Pimentel de Macedo. No aplicativo do banco, o nome aparece como LETICIA PIMENTEL MACEDO. Se aparecer outro nome, não pague.";
  caixa.append(valor, prazo, recebedor);
  const origem = origemDaImagemPix(resultado.imagem);
  if (origem) {
    const imagem = document.createElement("img");
    imagem.alt = "QR Code Pix da cobrança";
    imagem.width = 180;
    imagem.height = 180;
    imagem.src = origem;
    caixa.append(imagem);
  }
  if (resultado.copiaCola) {
    const codigo = document.createElement("textarea");
    codigo.readOnly = true;
    codigo.rows = 3;
    codigo.value = resultado.copiaCola;
    caixa.append(codigo);
  }
}

function idsDoPedido(pedido) {
  return Array.isArray(pedido.atividades) && pedido.atividades.length
    ? pedido.atividades
    : [pedido.atividade_id];
}

async function agirNoPedido(artigo, pedido, loja) {
  const estado = artigo.querySelector(".aviso-conta");
  const botao = artigo.querySelector("button.botao");
  const acao = botao?.dataset.acao || "continuar";
  if (botao) botao.disabled = true;
  if (acao === "vencido") {
    const consulta = await loja.consultarPedido(pedido.txid);
    if (!consulta.ok || !consulta.renovavel) {
      aviso(estado, consulta.mensagem || "A cobrança anterior ainda não pode ser renovada.");
      if (botao) botao.disabled = false;
      return;
    }
    await gerarNoPedido(artigo, pedido, loja, estado, botao);
    return;
  }
  if (acao === "tentar") {
    const consulta = await loja.consultarPedido(pedido.txid);
    if (!consulta.ok || consulta.acao !== "tentar") {
      if (consulta.ok) aplicarSituacao(artigo, pedido, loja, consulta);
      else aviso(estado, consulta.mensagem || "Não consegui confirmar se esta cobrança já existe. Não gere outro Pix ainda.");
      return;
    }
    await gerarNoPedido(artigo, pedido, loja, estado, botao);
    return;
  }
  const resultado = await loja.retomarPedido(pedido.txid);
  if (!resultado.ok) {
    aviso(estado, resultado.mensagem || "Não consegui consultar este pedido.");
    if (botao) botao.disabled = false;
    return;
  }
  aplicarSituacao(artigo, pedido, loja, resultado);
  const atual = artigo.querySelector("button.botao");
  if (atual) atual.disabled = false;
}

async function gerarNoPedido(artigo, pedido, loja, estado, botao) {
  const gerada = await loja.criarCobranca(idsDoPedido(pedido), crypto.randomUUID(), "");
  const recusada = /não aceitou este valor/i.test(gerada.mensagem || "");
  aviso(estado, gerada.mensagem || (gerada.ok ? "O Pix foi gerado neste mesmo pedido." : "Não foi possível gerar o Pix."));
  if (gerada.ok) mostrarPix(artigo, gerada);
  if (botao) botao.disabled = recusada;
}

function aplicarSituacao(artigo, pedido, loja, resultado) {
  const visual = apresentacao(resultado.acao);
  const marca = artigo.querySelector(".situacao");
  if (marca) {
    marca.className = `situacao situacao-${visual.tipo}`;
    marca.textContent = visual.titulo;
  }
  const estado = artigo.querySelector(".aviso-conta");
  if (estado) {
    estado.hidden = false;
    if (resultado.mensagem) aviso(estado, resultado.mensagem, resultado.liberado === true);
  }
  if (resultado.copiaCola || resultado.imagem) mostrarPix(artigo, resultado);
  const antigo = artigo.querySelector("button.botao");
  if (resultado.liberado) {
    artigo.querySelectorAll("button.botao").forEach((botao) => {
      if (!botao.closest("[data-downloads]") && !botao.closest("[data-secundario]")) botao.remove();
    });
    mostrarDownloads(artigo, pedido, loja, estado);
    return;
  }
  if (!visual.botao) {
    antigo?.remove();
    botoesSecundarios(artigo, pedido, loja, resultado);
    return;
  }
  const botao = antigo || botaoDaConta(pedido, resultado.acao);
  botao.dataset.acao = resultado.acao;
  botao.textContent = visual.botao;
  botao.disabled = false;
  if (!antigo) artigo.insertBefore(botao, estado);
  ligarBotao(artigo, pedido, loja, botao);
  botoesSecundarios(artigo, pedido, loja, resultado);
  artigo.dataset.ordem = String(prioridadeDaAcao(resultado.acao));
  ordenarLista(artigo.parentElement);
}

function ligarBotao(artigo, pedido, loja, botao) {
  if (!botao || botao.dataset.ligado) return;
  botao.dataset.ligado = "sim";
  botao.addEventListener("click", () => agirNoPedido(artigo, pedido, loja));
}

function botaoSecundario(texto, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "botao botao-secundario";
  botao.textContent = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

function ordenarLista(lista) {
  if (!lista) return;
  const cartoes = [...lista.querySelectorAll(".item-conta")];
  cartoes.sort((a, b) => Number(a.dataset.ordem || 3) - Number(b.dataset.ordem || 3));
  cartoes.forEach((cartao) => lista.append(cartao));
}

function botoesSecundarios(artigo, pedido, loja, resultado) {
  const ajuda = artigo.querySelector("a.botao") || contato(pedido, "Preciso de ajuda com este pedido.");
  artigo.querySelector("[data-secundario]")?.remove();
  const caixa = document.createElement("div");
  caixa.className = "acoes acoes-alinhadas";
  caixa.dataset.secundario = "sim";
  caixa.append(ajuda);
  if (resultado.cancelavel) caixa.append(botaoSecundario("Cancelar pedido", () => confirmarCancelamento(artigo, pedido, loja)));
  if (resultado.ocultavel && !pedido.oculto) caixa.append(botaoSecundario("Ocultar pedido", () => confirmarExclusao(artigo, pedido, loja, resultado)));
  if (caixa.childElementCount) artigo.append(caixa);
}

function confirmarExclusao(artigo, pedido, loja, resultado) {
  const caixa = artigo.querySelector("[data-secundario]");
  if (!caixa || caixa.dataset.excluindo === "1") return;
  caixa.replaceChildren();
  const texto = document.createElement("p");
  texto.textContent = "O pedido sai da sua lista. Ele continua registrado e não é apagado.";
  const confirmar = botaoSecundario("Confirmar ocultação", async () => {
    if (caixa.dataset.excluindo === "1") return;
    caixa.dataset.excluindo = "1";
    confirmar.disabled = true;
    await alterarVisibilidade(artigo, pedido, loja, true);
    if (!pedido.oculto) {
      delete caixa.dataset.excluindo;
      confirmar.disabled = false;
    }
  });
  caixa.append(
    texto,
    confirmar,
    botaoSecundario("Cancelar", () => botoesSecundarios(artigo, pedido, loja, resultado)),
  );
}

function confirmarCancelamento(artigo, pedido, loja) {
  const caixa = artigo.querySelector("[data-secundario]");
  if (!caixa) return;
  caixa.replaceChildren();
  const texto = document.createElement("p");
  texto.textContent = "Cancelar esta tentativa? Nenhum Pix foi gerado e os registros continuam guardados. Uma cobrança do Asaas não será cancelada por aqui.";
  const confirmar = botaoSecundario("Confirmar cancelamento", async () => {
    confirmar.disabled = true;
    const resultado = await loja.cancelarTentativa(pedido.txid);
    const estado = artigo.querySelector(".aviso-conta");
    if (!resultado?.ok) {
      aviso(estado, resultado?.mensagem || "O pedido não foi cancelado.");
      botoesSecundarios(artigo, pedido, loja, { cancelavel: true, ocultavel: true });
      return;
    }
    pedido.status = "cancelado";
    aplicarSituacao(artigo, pedido, loja, { ...resultado, acao: "tentativa", cancelavel: false, ocultavel: true });
  });
  caixa.append(texto, confirmar, botaoSecundario("Voltar", () => botoesSecundarios(artigo, pedido, loja, { cancelavel: true, ocultavel: true })));
}

async function alterarVisibilidade(artigo, pedido, loja, ocultar) {
  const resultado = await loja.definirVisibilidade(pedido.txid, ocultar);
  const estado = artigo.querySelector(".aviso-conta");
  if (!resultado?.ok) {
    aviso(estado, resultado?.mensagem || "A visualização não mudou.");
    return;
  }
  pedido.oculto = ocultar;
  artigo.dispatchEvent(new CustomEvent("visibilidade-pedido", { bubbles: true }));
  if (ocultar && artigo.parentElement?.dataset.ocultos !== "sim") artigo.remove();
  else botoesSecundarios(artigo, pedido, loja, { cancelavel: false, ocultavel: !ocultar });
}

function acompanharPedido(artigo, pedido, loja, acaoInicial) {
  if (!loja.consultarPedido) return;
  let acao = acaoInicial;
  let timer = 0;
  let encerrado = false;
  const parar = () => {
    encerrado = true;
    if (timer) clearInterval(timer);
    timer = 0;
  };
  const agendar = () => {
    if (timer) clearInterval(timer);
    timer = 0;
    if (encerrado || document.hidden || !intervaloDaTela(acao, false)) return;
    timer = setInterval(consultar, 15000);
  };
  const consultar = async () => {
    if (encerrado || document.hidden) return;
    const resultado = await loja.consultarPedido(pedido.txid);
    if (encerrado) return;
    if (!resultado?.ok) {
      const marca = artigo.querySelector(".situacao");
      const estado = artigo.querySelector(".aviso-conta");
      const semPagamento = /cobrança automática ainda não está configurada|compras ainda não estão abertas/i.test(resultado?.mensagem || "");
      if (semPagamento) {
        if (marca) {
          marca.className = "situacao situacao-problema";
          marca.textContent = "Compras em preparação";
        }
        if (estado) aviso(estado, MENSAGEM_COMPRA_INDISPONIVEL);
        const link = artigo.querySelector("a.botao");
        if (link) {
          link.textContent = "Falar com o suporte";
          link.href = rota("ajuda/");
        }
        return;
      }
      if (marca && acao !== "confirmar") {
        marca.className = "situacao situacao-problema";
        marca.textContent = "Não consegui consultar";
      }
      if (estado) aviso(estado, resultado?.mensagem || "Não consegui consultar este pedido. Nenhum pagamento novo foi gerado.");
      if (acao === "confirmar") mostrarDownloads(artigo, pedido, loja, estado);
      return;
    }
    acao = resultado.acao || acao;
    aplicarSituacao(artigo, pedido, loja, resultado);
    agendar();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (timer) clearInterval(timer);
      timer = 0;
      return;
    }
    consultar();
  });
  window.addEventListener("pagehide", parar, { once: true });
  consultar();
}

function ligarSaida(loja) {
  document.querySelectorAll("[data-sair-conta]").forEach((botao) => {
    botao.addEventListener("click", () => {
      acionarSaida(botao, () => loja.sair());
    });
  });
}

function secaoDoHash(gestao) {
  const hash = location.hash;
  if (hash === "#materiais" || hash === "#biblioteca") return "biblioteca";
  if (hash === "#pedidos") return "pedidos";
  if (hash === "#perfil") return "perfil";
  if (hash === "#ajuda") return "ajuda";
  return gestao ? "perfil" : "biblioteca";
}

function hashDaSecao(nome) {
  return nome === "biblioteca" ? "#materiais" : `#${nome}`;
}

function abrirMateriaisPedidos() {
  if (location.hash !== "#materiais") return;
  mostrarSecao("biblioteca");
  document.querySelector("#materiais")?.scrollIntoView({ block: "start" });
}

function linkDaEntrada() {
  if (location.hash !== "#materiais") return rota("entrar/");
  try { sessionStorage.setItem("depois", "minha-conta/#materiais"); } catch { /* o parâmetro da URL preserva o retorno */ }
  return `${rota("entrar/")}?depois=${encodeURIComponent("minha-conta/#materiais")}`;
}

function escrever(elemento, texto, href, rotulo) {
  elemento.replaceChildren(document.createTextNode(texto));
  if (!href) return;
  elemento.append(" ");
  const link = document.createElement("a");
  link.href = href;
  link.textContent = rotulo;
  elemento.append(link);
}

function indicador(item) {
  const artigo = document.createElement("article");
  artigo.className = "indicador";
  if (item.icone) {
    const icone = document.createElement("span");
    icone.className = `indicador-icone ${item.iconeClasse || "icone-azul"}`;
    icone.setAttribute("aria-hidden", "true");
    icone.innerHTML = item.icone;
    artigo.append(icone);
  }
  const texto = document.createElement("div");
  texto.className = "indicador-texto";
  const nome = document.createElement("span");
  nome.textContent = item.rotulo;
  const forte = document.createElement("strong");
  forte.textContent = item.dinheiro ? moeda.format(item.valor) : item.valor;
  const nota = document.createElement("small");
  nota.textContent = item.nota;
  texto.append(nome, forte, nota);
  artigo.append(texto);
  return artigo;
}

function mostrarSecao(nome) {
  const mapa = {
    biblioteca: "#area-biblioteca",
    pedidos: "#area-compras",
    perfil: "#area-perfil",
    ajuda: "#ajuda-conta",
  };
  Object.entries(mapa).forEach(([chave, seletor]) => {
    const secao = document.querySelector(seletor);
    if (secao) secao.hidden = chave !== nome;
  });
  document.querySelectorAll("#nav-conta button").forEach((botao) => {
    botao.toggleAttribute("aria-current", botao.dataset.secao === nome);
    if (botao.dataset.secao === nome) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });
  const ajuda = document.querySelector("#abrir-ajuda");
  if (ajuda) ajuda.hidden = true;
}

function montarNavegacao(gestao) {
  const nav = document.querySelector("#nav-conta");
  if (!nav) return;
  const itens = gestao
    ? [
      ["biblioteca", "Meus materiais"],
      ["pedidos", "Minhas compras"],
      ["perfil", "Meu perfil"],
      ["ajuda", "Central de ajuda"],
    ]
    : [
      ["biblioteca", "Minha biblioteca"],
      ["pedidos", "Meus pedidos"],
      ["perfil", "Meu perfil"],
      ["ajuda", "Central de ajuda"],
    ];
  nav.replaceChildren();
  itens.forEach(([id, texto]) => {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.dataset.secao = id;
    botao.textContent = texto;
    botao.addEventListener("click", () => {
      const destino = hashDaSecao(id);
      if (location.hash === destino) mostrarSecao(id);
      else location.hash = destino;
    });
    nav.append(botao);
  });
  nav.hidden = false;
}

function cartaoBiblioteca(material, loja) {
  const artigo = document.createElement("article");
  artigo.className = "card-biblioteca";
  const capa = document.createElement("div");
  capa.className = "capa-material";
  if (material.capa) {
    const imagem = document.createElement("img");
    imagem.src = enderecoDeMidia(material.capa);
    imagem.alt = `Capa de ${material.titulo}`;
    capa.append(imagem);
  } else {
    const vazia = document.createElement("div");
    vazia.className = "capa-vazia";
    vazia.textContent = "Sem capa cadastrada";
    capa.append(vazia);
  }
  artigo.append(capa);
  const corpo = document.createElement("div");
  corpo.className = "card-biblioteca-corpo";
  if (material.categoria) {
    const categoria = document.createElement("p");
    categoria.className = "categoria-material";
    categoria.textContent = material.categoria;
    corpo.append(categoria);
  }
  const titulo = document.createElement("h3");
  titulo.textContent = material.titulo;
  corpo.append(titulo);
  const detalhe = detalheFormatoPaginas(material);
  if (detalhe) {
    const meta = document.createElement("p");
    meta.className = "meta-material";
    meta.textContent = detalhe;
    corpo.append(meta);
  }
  const estado = document.createElement("p");
  estado.className = "aviso-conta";
  estado.setAttribute("role", "status");
  if (material.download) {
    const disponivel = document.createElement("p");
    disponivel.className = "disponivel-material";
    disponivel.textContent = "Disponível";
    corpo.append(disponivel);
  }
  corpo.append(estado);
  if (material.download) corpo.append(botaoDownload({ txid: material.txid }, loja, material));
  else estado.textContent = "Download indisponível.";
  artigo.append(corpo);
  return artigo;
}

function pintarBiblioteca(loja, biblioteca) {
  const lista = document.querySelector("#lista-biblioteca");
  const vazio = document.querySelector("#biblioteca-vazia");
  const busca = document.querySelector("#busca-biblioteca")?.value || "";
  const categoria = document.querySelector("#filtro-categoria")?.value || "";
  const ordem = document.querySelector("#ordem-biblioteca")?.value || "nome";
  const visiveis = ordenarBiblioteca(filtrarBiblioteca(biblioteca, { termo: busca, categoria }), ordem);
  lista.replaceChildren();
  const filtros = document.querySelector("#filtros-biblioteca");
  if (filtros) filtros.hidden = !biblioteca.length;
  if (!biblioteca.length) {
    vazio.hidden = false;
    escrever(vazio, "Você ainda não tem materiais nesta conta.", rota("atividades/"), "Explorar materiais");
    return;
  }
  if (!visiveis.length) {
    vazio.hidden = false;
    vazio.textContent = "Nenhum material encontrado com essa busca.";
    return;
  }
  vazio.hidden = true;
  visiveis.forEach((material) => lista.append(cartaoBiblioteca(material, loja)));
}

function preencherCategorias(biblioteca) {
  const select = document.querySelector("#filtro-categoria");
  if (!select) return;
  const atual = select.value;
  select.replaceChildren(new Option("Todas", ""));
  categoriasDaBiblioteca(biblioteca).forEach((categoria) => select.append(new Option(categoria, categoria)));
  select.value = atual;
}

function mostrarAdministracao(dados) {
  const bloco = document.querySelector("#conta-admin");
  bloco.classList.add("liberado");
  bloco.hidden = false;
  document.querySelector("#topo-cliente").hidden = true;
  document.querySelector("#conta-cargo").textContent = rotuloPapel(dados?.papel);
  document.querySelector("#saudacao-admin").textContent = saudacaoDaConta(dados?.nome);
  document.querySelector("#conta-admin-texto").textContent = "Esta é a sua central de perfil e acesso. Os números da loja ficam no painel administrativo.";
  document.querySelector("#avatar-admin").textContent = inicialDoNome(dados?.nome);
  const painel = document.querySelector("#abrir-painel");
  painel.hidden = !podeAbrirPainel(dados);
  painel.href = rota("gerenciar/");
  document.querySelector("#sair-admin").hidden = false;
}

function mostrarCliente(dados) {
  document.querySelector("#conta-admin").hidden = true;
  document.querySelector("#topo-cliente").hidden = false;
  document.querySelector("#saudacao").textContent = saudacaoDaConta(dados?.nome);
  document.querySelector("#avatar-cliente").textContent = inicialDoNome(dados?.nome);
  document.querySelector("#cargo-cliente").textContent = rotuloPapel(dados?.papel);
  document.querySelector("#sair").hidden = false;
}

function preencherPerfil(dados) {
  document.querySelector("#perfil-nome").textContent = dados?.nome || "Nome não informado";
  document.querySelector("#perfil-email").textContent = dados?.email || "E-mail não informado";
  document.querySelector("#perfil-papel").textContent = rotuloPapel(dados?.papel);
}

function ligarSenha(loja, dados) {
  document.querySelector("#form-senha")?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const atual = String(campos.get("atual") || "");
    const nova = String(campos.get("nova") || "");
    const confirma = String(campos.get("confirma") || "");
    const estado = document.querySelector("#senha-aviso");
    if (nova.length < 8) {
      aviso(estado, "A nova senha precisa ter 8 caracteres ou mais.");
      return;
    }
    if (nova !== confirma) {
      aviso(estado, "A confirmação não confere com a nova senha.");
      return;
    }
    const sessao = await loja.sessao();
    if (!sessao) {
      aviso(estado, "Esta sessão não está mais ativa. Entre de novo.");
      return;
    }
    const conferida = await loja.entrar({ email: dados?.email, senha: atual });
    if (!conferida.ok) {
      aviso(estado, "A senha atual não confere.");
      return;
    }
    const gravada = await loja.definirNovaSenha(nova);
    aviso(estado, gravada.ok ? "Senha alterada." : gravada.mensagem, Boolean(gravada.ok));
    if (gravada.ok) formulario.reset();
  });
}

function rotuloStatus(status) {
  if (status === "atendimento") return "Em atendimento";
  if (status === "resolvido") return "Resolvido";
  return "Aberto";
}


function preencherPedidosAjuda(pedidos) {
  const campo = document.querySelector("#ajuda-pedido");
  if (!campo) return;
  const atual = campo.value;
  const grupos = agruparPorCodigo(pedidos).filter((pedido) => pedido.txid);
  campo.replaceChildren();
  const vazio = document.createElement("option");
  vazio.value = "";
  vazio.textContent = "Nenhum pedido";
  campo.append(vazio);
  grupos.forEach((pedido) => {
    const opcao = document.createElement("option");
    opcao.value = pedido.txid;
    opcao.textContent = `Pedido ${pedido.txid}`;
    campo.append(opcao);
  });
  if ([...campo.options].some((opcao) => opcao.value === atual)) campo.value = atual;
}

async function mostrarSolicitacoes(loja) {
  const destino = document.querySelector("#minhas-solicitacoes");
  if (!destino || !loja.listarSolicitacoes) return;
  const resultado = await loja.listarSolicitacoes();
  destino.replaceChildren();
  if (!resultado.ok) {
    if (!resultado.ausente) {
      const avisoLista = document.createElement("p");
      avisoLista.textContent = resultado.mensagem || "Não foi possível ler seus pedidos de ajuda.";
      destino.append(avisoLista);
    }
    return;
  }
  if (!resultado.solicitacoes.length) {
    const vazio = document.createElement("div");
    vazio.className = "ajuda-vazio";
    const titulo = document.createElement("p");
    titulo.textContent = "Nenhuma solicitação ainda";
    const texto = document.createElement("p");
    texto.textContent = "Quando você enviar uma mensagem, o protocolo, o status e a resposta da equipe aparecem aqui.";
    vazio.append(titulo, texto);
    destino.append(vazio);
    return;
  }
  for (const item of resultado.solicitacoes) {
    const artigo = document.createElement("article");
    artigo.className = "chamado-conta";
    const topo = document.createElement("div");
    topo.className = "chamado-conta-topo";
    const titulo = document.createElement("h3");
    titulo.textContent = rotuloAssunto(item.assunto);
    const marcas = document.createElement("div");
    marcas.className = "chamado-conta-marcas";
    const situacao = document.createElement("span");
    const tipo = tipoDaSituacao(item.status);
    situacao.className = `situacao situacao-${tipo === "neutro" ? "neutro" : tipo}`;
    situacao.textContent = rotuloSolicitacao(item.status);
    marcas.append(situacao);
    const protocolo = protocoloVisivel(item);
    if (protocolo) {
      const codigo = document.createElement("span");
      codigo.className = "chamado-protocolo";
      codigo.textContent = protocolo;
      marcas.append(codigo);
    }
    topo.append(titulo, marcas);
    artigo.append(topo);
    if (item.txid) {
      const pedido = document.createElement("p");
      pedido.className = "chamado-pedido";
      pedido.textContent = `Pedido ${item.txid}`;
      artigo.append(pedido);
    }
    const historico = document.createElement("div");
    historico.className = "chamado-historico";
    const mensagens = mensagensEmOrdem({ mensagens: item.mensagens || [] });
    if (!mensagens.length) {
      const vazio = document.createElement("p");
      vazio.className = "chamado-vazio";
      vazio.textContent = "Ainda não há mensagens neste protocolo.";
      historico.append(vazio);
    }
    mensagens.forEach((mensagem) => {
      const bloco = document.createElement("article");
      const daEquipe = mensagem.autor_id && mensagem.autor_id !== item.usuario_id;
      bloco.className = daEquipe ? "mensagem-suporte mensagem-equipe" : "mensagem-suporte mensagem-cliente";
      const meta = document.createElement("p");
      meta.className = "mensagem-suporte-meta";
      const autor = daEquipe ? "Equipe" : "Você";
      const data = mensagem.criado_em ? quando.format(new Date(mensagem.criado_em)) : "";
      meta.textContent = data ? `${autor} · ${data}` : autor;
      const texto = document.createElement("p");
      texto.textContent = String(mensagem.texto || "");
      bloco.append(meta, texto);
      historico.append(bloco);
    });
    artigo.append(historico);
    if (item.status === "resolvido") {
      const nota = document.createElement("p");
      nota.className = "chamado-resolvido";
      nota.textContent = "Esta solicitação está resolvida. Você ainda pode enviar uma mensagem. O status permanece Resolvido até a equipe atualizar o atendimento.";
      artigo.append(nota);
    }
    const resposta = document.createElement("form");
    resposta.className = "chamado-resposta";
    const campo = document.createElement("textarea");
    campo.rows = 3;
    campo.required = true;
    campo.placeholder = "Escreva uma nova mensagem";
    const enviar = document.createElement("button");
    enviar.className = "botao botao-secundario";
    enviar.type = "submit";
    enviar.textContent = "Enviar resposta";
    resposta.append(campo, enviar);
    resposta.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (resposta.dataset.enviando === "1") return;
      const texto = campo.value.trim();
      if (texto.length < 2 || !loja.responderSolicitacao) return;
      resposta.dataset.enviando = "1";
      enviar.disabled = true;
      const gravado = await loja.responderSolicitacao(item.id, texto);
      delete resposta.dataset.enviando;
      enviar.disabled = false;
      aviso(document.querySelector("#ajuda-aviso"), gravado.ok ? "Resposta enviada." : gravado.mensagem, Boolean(gravado.ok));
      if (gravado.ok) mostrarSolicitacoes(loja);
    });
    artigo.append(resposta);
    destino.append(artigo);
  }
}

export async function iniciarMinhas(loja) {
  const lista = document.querySelector("#lista-pedidos");
  const vazio = document.querySelector("#conta-vazia");
  ligarSaida(loja);

  const esconderHub = () => {
    ["#conta-admin", "#topo-cliente", "#indicadores-cliente", "#nav-conta", "#area-biblioteca", "#area-compras", "#area-perfil", "#ajuda-conta", "#abrir-ajuda"].forEach((seletor) => {
      const bloco = document.querySelector(seletor);
      if (bloco) bloco.hidden = true;
    });
  };
  if (!loja.configurada) {
    esconderHub();
    vazio.hidden = false;
    vazio.textContent = "A conta ainda não está ligada ao banco. O próximo passo é criar o projeto no Supabase.";
    return;
  }
  const sessao = await loja.sessao();
  if (!sessao) {
    esconderHub();
    vazio.hidden = false;
    escrever(vazio, "Entre para ver os materiais que você comprou.", linkDaEntrada(), "Entrar");
    abrirMateriaisPedidos();
    return;
  }
  const ajuda = document.querySelector("#abrir-ajuda");
  const painelAjuda = document.querySelector("#ajuda-conta");
  ajuda.hidden = false;
  ajuda.addEventListener("click", () => {
    mostrarSecao("ajuda");
    mostrarSolicitacoes(loja);
  });
  document.querySelector("#form-ajuda")?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campos = new FormData(formulario);
    const assunto = String(campos.get("assunto") || "outro");
    const pedido = String(campos.get("pedido") || "").trim();
    const texto = String(campos.get("texto") || "").trim();
    const estado = document.querySelector("#ajuda-aviso");
    const botao = formulario.querySelector("button[type=submit]");
    if (formulario.dataset.enviando === "1") return;
    formulario.dataset.enviando = "1";
    if (botao) botao.disabled = true;
    const liberar = () => {
      delete formulario.dataset.enviando;
      if (botao) botao.disabled = false;
    };
    if (texto.length < 8) {
      liberar();
      aviso(estado, "Escreva a mensagem com um pouco mais de detalhe.");
      return;
    }
    const relato = pedido ? `Pedido informado: ${pedido}\n${texto}` : texto;
    const resultado = loja.abrirSolicitacao
      ? await loja.abrirSolicitacao({ assunto, txid: pedido, texto: relato })
      : { ok: false, ausente: true };
    if (resultado.ok) {
      aviso(estado, `Pedido de ajuda registrado. Protocolo ${protocoloVisivel(resultado)}. A Letícia responde por aqui.`, true);
      formulario.reset();
      preencherPedidosAjuda(await loja.meusPedidos());
      liberar();
      await mostrarSolicitacoes(loja);
      return;
    }
    liberar();
    if (resultado.ausente) {
      const link = document.createElement("a");
      link.href = linkAjuda({ txid: pedido, motivo: texto });
      link.textContent = "Abrir e-mail para a Letícia";
      estado.replaceChildren(document.createTextNode("A central ainda não está instalada no banco. "), link);
      return;
    }
    aviso(estado, resultado.mensagem || "Não foi possível registrar agora.");
  });
  const dados = await loja.perfil();
  if (!dados) {
    esconderHub();
    vazio.hidden = false;
    escrever(vazio, "Esta sessão não está mais ativa. Entre de novo.", linkDaEntrada(), "Entrar");
    return;
  }
  const gestao = administra(dados?.papel);
  if (gestao) {
    document.querySelectorAll(".so-admin").forEach((link) => link.classList.add("visivel"));
    mostrarAdministracao(dados);
  } else {
    mostrarCliente(dados);
  }
  preencherPerfil(dados);
  ligarSenha(loja, dados);
  montarNavegacao(gestao);

  let atividades = [];
  try {
    atividades = typeof loja.materiaisAdquiridos === "function"
      ? await loja.materiaisAdquiridos()
      : await loja.atividades();
  } catch {
    try {
      atividades = await loja.atividades();
    } catch {
      atividades = [];
    }
  }
  const pedidos = await loja.meusPedidos();
  preencherPedidosAjuda(pedidos);
  const biblioteca = materiaisDaBiblioteca(pedidos, atividades);
  if (!gestao) {
    const numeros = indicadoresCliente(pedidos);
    const caixa = document.querySelector("#indicadores-cliente");
    caixa.hidden = false;
    caixa.replaceChildren(
      indicador({
        rotulo: "Materiais",
        valor: String(numeros.materiais),
        nota: "Disponíveis para download",
        iconeClasse: "icone-verde",
        icone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h7.2L19 8.3V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 20V5A1.5 1.5 0 0 1 7.5 3.5Z"/><path d="M14 3.5V8h4.8"/></svg>`,
      }),
      indicador({
        rotulo: "Pedidos",
        valor: String(numeros.pedidos),
        nota: "Cada código conta uma vez",
        iconeClasse: "icone-azul",
        icone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 12.5h8M8 16h5"/></svg>`,
      }),
      indicador({
        rotulo: "Compras confirmadas",
        valor: numeros.totalConfirmado,
        nota: "Soma dos pagamentos confirmados",
        dinheiro: true,
        iconeClasse: "icone-coral",
        icone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.8v8.4M9.4 9.6c.6-.8 1.5-1.2 2.6-1.2 1.6 0 2.6.8 2.6 2s-1 1.8-2.6 2.2-2.6.9-2.6 2.1 1.1 2 2.7 2c1.1 0 2-.4 2.6-1.2"/></svg>`,
      }),
    );
  }
  preencherCategorias(biblioteca);
  pintarBiblioteca(loja, biblioteca);
  ["#busca-biblioteca", "#filtro-categoria", "#ordem-biblioteca"].forEach((seletor) => {
    document.querySelector(seletor)?.addEventListener("input", () => pintarBiblioteca(loja, biblioteca));
    document.querySelector(seletor)?.addEventListener("change", () => pintarBiblioteca(loja, biblioteca));
  });

  const grupos = agruparPorCodigo(pedidos).filter((pedido) => !pedido.oculto);
  const pintar = () => {
    const visiveis = grupos.filter((pedido) => !pedido.oculto);
    lista.replaceChildren();
    const vazioPedidos = document.querySelector("#conta-vazia");
    if (!visiveis.length) {
      vazioPedidos.hidden = false;
      if (gestao) vazioPedidos.textContent = "Nenhuma compra nesta conta.";
      else escrever(vazioPedidos, "Você ainda não comprou materiais.", rota("atividades/"), "Explorar materiais");
      return;
    }
    vazioPedidos.hidden = true;
    visiveis.forEach((pedido) => lista.append(cartaoPedido(pedido, loja)));
  };
  lista.addEventListener("visibilidade-pedido", pintar);
  pintar();
  document.querySelector("#nav-conta")?.addEventListener("click", (evento) => {
    if (evento.target?.dataset?.secao === "ajuda") mostrarSolicitacoes(loja);
  });
  const aplicarHash = () => {
    const secao = secaoDoHash(gestao);
    mostrarSecao(secao);
    if (secao === "ajuda") mostrarSolicitacoes(loja);
    abrirMateriaisPedidos();
  };
  window.addEventListener("hashchange", aplicarHash);
  aplicarHash();
}
