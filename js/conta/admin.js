import { formatarTamanho, validarPdf } from "../pdf-troca.js?b=3.1.1";
import { criarTrava } from "../trava.js?b=3.1.1";
import { abrirEdicao, prepararCadastro } from "./cadastro.js?v=11&b=3.1.1";
import { prepararEquipe } from "./equipe.js?v=3&b=3.1.1";
import { aviso, moeda, quando } from "./avisos.js?b=3.1.1";
import { administra, podeFinanceiro, rotuloPapel } from "./papeis.js?b=3.1.1";
import { agruparPedidos, resumirVendas } from "./grupos-pedido.js?b=3.1.1";
import { chamadosPendentes, indicadoresDaVisao, indicadoresGerenciais, intervaloDoPeriodo, pedidosDoPeriodo, pedidosRecentes, seriePorDia } from "./visao.js?v=2&b=3.1.1";
import { fecharCaixa, linhaExportada, origemFinanceira } from "./caixa.js?b=3.1.1";
import { celulaCsv } from "./csv.js?b=3.1.1";
import { avisoListaContas } from "./mfa.js?v=10&b=3.1.1";
import { leituraAdministrativa, textoDaLista, textoDasContas } from "./apresentacao.js?v=6&b=3.1.1";
import { acionarSaida } from "./saida.js?b=3.1.1";
import { enderecoDeMidia, paginaAtividade, rota } from "../rotas.js?b=3.1.1";
import { podeVoltarALoja, semVenda } from "../vitrine.js?b=3.1.1";
import { abrirDetalhePedido } from "./detalhe-pedido.js?v=1&b=3.1.1";
import { criarCartaoSuporte, preencherHistorico } from "./cartao-suporte.js?v=2&b=3.1.1";
import { aguardaResposta, protocoloVisivel, rotuloAssunto } from "../suporte.js?v=1&b=3.1.1";

const travaPdf = criarTrava();
const travaExclusao = criarTrava();

const SECOES = ["visao", "atividades", "arquivos", "pedidos", "financeiro", "clientes", "relatorios", "suporte", "equipe", "configuracoes"];

function rotuloStatus(status) {
  if (status === "pago") return ["Pago", "ok"];
  if (status === "estornado") return ["Estornado", "estorno"];
  if (status === "cancelado") return ["Cancelado", "cancelado"];
  return ["Aguardando", "espera"];
}

function secaoAtual() {
  const nome = location.hash.replace("#", "");
  if (!SECOES.includes(nome)) return "visao";
  const botao = document.querySelector(`[data-secao="${nome}"]`);
  if (botao?.hidden) return "visao";
  return nome;
}

const ROTULOS_SECAO = {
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

function mostrarSecao(nome) {
  document.querySelectorAll("[data-painel]").forEach((secao) => {
    secao.hidden = secao.dataset.painel !== nome;
  });
  document.querySelectorAll("[data-secao]").forEach((botao) => {
    if (botao.dataset.secao === nome) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });
  const topo = document.querySelector("#topbar-secao");
  if (topo) topo.textContent = ROTULOS_SECAO[nome] || "Visão geral";
  document.body.classList.remove("menu-aberto");
  document.querySelector("#abrir-menu")?.setAttribute("aria-expanded", "false");
  document.querySelector(`.menu-painel [data-secao="${nome}"]`)?.scrollIntoView({
    inline: "nearest",
    block: "nearest",
  });
}

function diaLocal(iso) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

function chavePeriodo(data, modo) {
  const fuso = { timeZone: "America/Sao_Paulo" };
  if (modo === "ano") return new Intl.DateTimeFormat("pt-BR", { ...fuso, year: "numeric" }).format(data);
  if (modo === "mes") return new Intl.DateTimeFormat("pt-BR", { ...fuso, month: "long", year: "numeric" }).format(data);
  return new Intl.DateTimeFormat("pt-BR", { ...fuso, day: "2-digit", month: "2-digit", year: "numeric" }).format(data);
}

function dentroDoIntervalo(iso, inicio, fim) {
  const dia = diaLocal(iso);
  if (inicio && dia < inicio) return false;
  if (fim && dia > fim) return false;
  return true;
}

function categoriaDe(atividade) {
  const pares = Array.isArray(atividade.informacoes) ? atividade.informacoes : [];
  const achado = pares.find((par) => Array.isArray(par) && par[0] === "Categoria");
  return achado ? String(achado[1] || "") : "";
}

function celula(rotulo, conteudo, classe) {
  const td = document.createElement("td");
  td.dataset.rotulo = rotulo;
  if (classe) td.className = classe;
  if (conteudo instanceof Node) td.append(conteudo);
  else td.textContent = conteudo ?? "";
  return td;
}

function montarTabela(colunas, linhas, larguras, extraClasse) {
  const tabela = document.createElement("table");
  tabela.className = extraClasse ? `tabela-admin ${extraClasse}` : "tabela-admin";
  if (larguras?.length) {
    const grupo = document.createElement("colgroup");
    larguras.forEach((largura) => {
      const col = document.createElement("col");
      if (largura) col.style.width = largura;
      grupo.append(col);
    });
    tabela.append(grupo);
  }
  const thead = document.createElement("thead");
  const cabecalho = document.createElement("tr");
  colunas.forEach((coluna, indice) => {
    const th = document.createElement("th");
    th.scope = "col";
    const partes = coluna.split(" ");
    if (partes.length > 1) {
      partes.forEach((parte, indiceParte) => {
        if (indiceParte) th.append(document.createElement("br"));
        th.append(parte);
      });
    } else {
      th.textContent = coluna;
    }
    if (["Preço", "Valor", "Valor histórico", "Valor bruto", "Pedidos pagos", "Materiais pagos", "Unidades", "Receita bruta"].includes(coluna)) th.className = "numero";
    if (coluna === "Destaque") th.className = "centro";
    cabecalho.append(th);
  });
  thead.append(cabecalho);
  const corpo = document.createElement("tbody");
  linhas.forEach((linha) => {
    linha.tr.append(...linha.celulas);
    corpo.append(linha.tr);
  });
  tabela.append(thead, corpo);
  return tabela;
}

function vazio(texto, detalhe) {
  const caixa = document.createElement("div");
  caixa.className = "estado-vazio";
  const titulo = document.createElement("p");
  titulo.className = "estado-vazio-titulo";
  titulo.textContent = texto;
  caixa.append(titulo);
  if (detalhe) {
    const extra = document.createElement("p");
    extra.textContent = detalhe;
    caixa.append(extra);
  }
  return caixa;
}

function selo(texto, tipo) {
  const marca = document.createElement("span");
  marca.className = `etiqueta etiqueta-${tipo}`;
  marca.textContent = texto;
  return marca;
}

function tituloDuas(texto, campo) {
  const nome = document.createElement("strong");
  nome.className = "titulo-duas";
  if (campo) nome.dataset.campo = campo;
  nome.textContent = texto;
  nome.title = texto;
  return nome;
}

function pessoa(nome, email) {
  const caixa = document.createElement("div");
  caixa.className = "pessoa";
  const forte = document.createElement("strong");
  forte.textContent = nome;
  caixa.append(forte);
  if (email) {
    const linha = document.createElement("span");
    linha.className = "email-quebra";
    linha.textContent = email;
    linha.title = email;
    caixa.append(linha);
  }
  return caixa;
}

function fecharMenus() {
  document.querySelectorAll(".menu-acoes-lista").forEach((lista) => {
    lista.hidden = true;
    lista.previousElementSibling?.setAttribute("aria-expanded", "false");
  });
}

function menuAcoes(itens) {
  const envoltorio = document.createElement("div");
  envoltorio.className = "menu-acoes";
  const gatilho = document.createElement("button");
  gatilho.type = "button";
  gatilho.className = "botao botao-secundario botao-icone";
  gatilho.setAttribute("aria-label", "Mais ações");
  gatilho.setAttribute("aria-expanded", "false");
  gatilho.textContent = "⋯";
  const lista = document.createElement("div");
  lista.className = "menu-acoes-lista";
  lista.hidden = true;
  itens.forEach((item) => {
    if (item.inativo) {
      const nota = document.createElement("p");
      nota.className = "menu-acoes-nota";
      nota.textContent = item.texto;
      lista.append(nota);
      return;
    }
    const controle = item.href ? document.createElement("a") : document.createElement("button");
    if (item.href) {
      controle.href = item.href;
    } else {
      controle.type = "button";
      controle.addEventListener("click", item.aoClicar);
    }
    controle.textContent = item.texto;
    lista.append(controle);
  });
  gatilho.addEventListener("click", (evento) => {
    evento.stopPropagation();
    const vaiAbrir = lista.hidden;
    fecharMenus();
    lista.hidden = !vaiAbrir;
    gatilho.setAttribute("aria-expanded", String(vaiAbrir));
  });
  envoltorio.append(gatilho, lista);
  return envoltorio;
}

function botaoAcao(texto, aoClicar, extra) {
  const botao = document.createElement("button");
  botao.className = extra === "principal" ? "botao" : `botao botao-secundario${extra ? ` ${extra}` : ""}`;
  botao.type = "button";
  botao.textContent = texto;
  botao.addEventListener("click", aoClicar);
  return botao;
}

function marca(caminhos) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  caminhos.forEach((d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  });
  return svg;
}

const ICONES_INDICADOR = {
  "Receita bruta": ["M4 18.5V5.5M4 18.5h16", "m7 14 3.2-4 3 2.2 4.3-6"],
  "Receita líquida": ["M12 4.5v15", "M8.2 8.2c.6-1.4 2-2.2 3.8-2.2 2.2 0 3.8 1.2 3.8 3 0 4-7.6 2.2-7.6 6.2 0 1.8 1.7 3 3.9 3 1.8 0 3.2-.8 3.8-2.2"],
  "Valores recebidos": ["M4.5 8.5h15v9h-15z", "M8 8.5V7a4 4 0 0 1 8 0v1.5"],
  "Pedidos pagos": ["M5 12.5 9.2 16.5 19 7.5"],
  "Aguardando pagamento": ["M12 7v5.2l3.2 2", "M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"],
  "Ticket médio": ["M5 7.5h14v9H5z", "M8 12h8"],
  "Pedidos cancelados": ["M7 7l10 10M17 7 7 17"],
  "Pedidos estornados": ["M8 8.5 5.5 12 8 15.5", "M5.5 12H16a3.5 3.5 0 1 0 0-7"],
  "Clientes cadastrados": ["M9 8.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2", "M4.2 18.8c.5-2.5 2.4-3.9 4.8-3.9s4.3 1.4 4.8 3.9"],
  "Atividades publicadas": ["M7 3.5h7.5L18 7v13.5H7Z", "M14.5 3.5V7H18"],
  "Chamados pendentes": ["M5 6.5h14v8.2H8.2L5 17.8V6.5Z"],
  "Chamados abertos": ["M5 6.5h14v8.2H8.2L5 17.8V6.5Z"],
  "Em atendimento": ["M12 7v5.2l3.2 2", "M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"],
  "Resolvidos": ["M5 12.5 9.2 16.5 19 7.5"],
  "Atividades vendidas": ["M6.5 8h11l-.8 11.5H7.3L6.5 8Z", "M9 8V6.2a3 3 0 0 1 6 0V8"],
  "Taxas Asaas": ["M6 8h12M6 12h12M6 16h8"],
  "Estornos": ["M8 8.5 5.5 12 8 15.5", "M5.5 12H16a3.5 3.5 0 1 0 0-7"],
  "Materiais pagos": ["M7 3.5h7l4 4V20.5H7Z", "M14 3.5V7.5h4"],
  "Novos clientes": ["M12 5v14M5 12h14"],
};

function indicador(rotulo, valor, nota, caminhos) {
  const artigo = document.createElement("article");
  artigo.className = "indicador";
  const icone = marca(caminhos || ICONES_INDICADOR[rotulo] || ["M5 12h14"]);
  icone.classList.add("indicador-marca");
  artigo.append(icone);
  const nome = document.createElement("span");
  nome.textContent = rotulo;
  const forte = document.createElement("strong");
  forte.textContent = valor;
  if (valor === "Não disponível" || valor === "Restrito") forte.classList.add("valor-ausente");
  artigo.append(nome, forte);
  const info = document.createElement("span");
  info.className = "indicador-info";
  if (nota) {
    info.tabIndex = 0;
    info.title = nota;
    info.setAttribute("aria-label", nota);
    info.textContent = "Saiba mais";
  } else {
    info.classList.add("indicador-info-vazio");
    info.setAttribute("aria-hidden", "true");
    info.textContent = "Saiba mais";
  }
  artigo.append(info);
  return artigo;
}

function quantidadeTexto(valor, singular, plural) {
  return `${valor} ${valor === 1 ? singular : plural}`;
}

function dataBrasileira(iso) {
  const partes = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : iso;
}

function indisponivel() {
  return "Não disponível";
}

function nomeCliente(grupo) {
  return grupo.perfis?.nome || "Sem nome";
}

function materiaisDe(grupo) {
  return grupo.itens.map((item) => item.titulo).join(", ");
}

function listaMateriais(grupo) {
  const lista = document.createElement("div");
  lista.className = "materiais-lista";
  grupo.itens.forEach((item) => {
    const linha = document.createElement("span");
    linha.textContent = item.titulo || "Atividade";
    lista.append(linha);
  });
  return lista;
}

function leituraFinanceira(grupo, memoria) {
  const encontradas = memoria.cobrancasDisponiveis
    ? memoria.cobrancas.filter((item) => item.txid === grupo.txid)
    : [];
  const cobranca = encontradas.find((item) => item.taxa != null && item.valor_liquido != null) || encontradas[0] || null;
  return origemFinanceira(grupo, cobranca, memoria.cobrancasDisponiveis);
}

function dinheiroOuAviso(valor) {
  return valor == null ? selo(indisponivel(), "neutro") : moeda.format(valor);
}

function filtrarGrupos(grupos, { inicio, fim, status, busca }) {
  const termo = (busca || "").trim().toLocaleLowerCase("pt-BR");
  return grupos.filter((grupo) => {
    if (status && grupo.status !== status) return false;
    if (!dentroDoIntervalo(grupo.criado_em, inicio, fim)) return false;
    if (!termo) return true;
    const texto = `${nomeCliente(grupo)} ${grupo.perfis?.email || ""} ${grupo.txid} ${materiaisDe(grupo)}`.toLocaleLowerCase("pt-BR");
    return texto.includes(termo);
  });
}

export async function iniciarAdmin(loja) {
  const bloqueio = document.querySelector("#admin-bloqueio");
  const status = document.querySelector("#admin-status");
  const app = document.querySelector("#painel-app");

  if (!loja?.configurada) {
    app.classList.add("liberado");
    app.hidden = false;
    document.querySelector("#lista-trabalho").hidden = true;
    document.querySelector("#cadastro-atividade").hidden = false;
    location.hash = "atividades";
    bloqueio.hidden = false;
    bloqueio.textContent = "Você pode preencher o cadastro e ver a prévia. A atividade só é salva na loja quando o banco de dados estiver ligado.";
    prepararCadastro(loja, new Set());
    return;
  }

  const sessao = await loja.sessao();
  if (!sessao?.user?.id) {
    location.href = `${rota("entrar/")}?depois=${encodeURIComponent("admin.html")}`;
    return;
  }
  const confirmada = await loja.usuarioConfirmado();
  if (!confirmada.ok || confirmada.id !== sessao.user.id) {
    app?.remove();
    bloqueio.hidden = false;
    bloqueio.textContent = confirmada.mensagem || "Esta sessão não está mais ativa. Entre de novo.";
    const volta = document.createElement("a");
    volta.className = "botao";
    volta.href = `${rota("entrar/")}?depois=${encodeURIComponent("admin.html")}`;
    volta.textContent = "Entrar de novo";
    bloqueio.insertAdjacentElement("afterend", volta);
    return;
  }
  const dados = await loja.perfil();
  if (!administra(dados?.papel)) {
    app?.remove();
    bloqueio.hidden = false;
    bloqueio.textContent = "Esta área é só de quem administra a loja.";
    const volta = document.createElement("a");
    volta.className = "botao";
    volta.href = rota("minha-conta/");
    volta.textContent = "Voltar à Minha conta";
    bloqueio.insertAdjacentElement("afterend", volta);
    return;
  }

  document.querySelectorAll("[data-secao]").forEach((botao) => {
    botao.addEventListener("click", () => {
      if (botao.dataset.secao === "atividades") document.dispatchEvent(new CustomEvent("mostrar-lista-atividades"));
      if (location.hash === `#${botao.dataset.secao}`) mostrarSecao(botao.dataset.secao);
      else location.hash = botao.dataset.secao;
    });
  });
  const aplicarSecao = () => mostrarSecao(secaoAtual());
  window.addEventListener("hashchange", aplicarSecao);
  aplicarSecao();

  app.classList.add("liberado");
  app.hidden = false;
  const cargo = document.querySelector("#painel-cargo");
  const saudacao = document.querySelector("#painel-saudacao");
  if (cargo) cargo.textContent = rotuloPapel(dados?.papel);
  if (saudacao) saudacao.textContent = dados?.nome ? `Olá, ${dados.nome}` : "Painel da loja";
  const sair = document.querySelector("#sair");
  sair.hidden = false;
  sair.addEventListener("click", () => {
    acionarSaida(sair, () => loja.sair());
  });
  let painel;
  let atividades = [];
  status.classList.add("aviso-carregando");
  aviso(status, "Carregando o painel.");
  try {
    [painel, atividades] = await Promise.all([loja.painel(), loja.atividades()]);
  } catch {
    aviso(status, "Não foi possível carregar o painel.");
    return;
  }

  const porId = new Map(atividades.map((item) => [item.id, item]));
  (window.loja?.atividades || []).forEach((local) => {
    const existente = porId.get(local.id);
    if (existente) {
      if (!String(existente.capa || "").trim() && local.capa) existente.capa = local.capa;
      if (!String(existente.area || "").trim() && local.area) existente.area = local.area;
      if (!String(existente.tema || "").trim() && local.temas?.[0]) existente.tema = local.temas[0];
      return;
    }
    porId.set(local.id, {
      id: local.id,
      titulo: local.titulo,
      preco: local.preco,
      resumo: local.resumo,
      explicacao: local.explicacao,
      habilidades: local.habilidades,
      inclui: local.inclui,
      area: local.area,
      tema: (local.temas || [])[0] || "",
      informacoes: local.informacoes,
      arquivo: local.download,
      capa: local.capa || "",
      destaque: local.destaque !== false,
      foraDoBanco: true,
    });
  });

  const memoria = {
    contas: painel.contas,
    pedidos: painel.pedidos,
    cobrancas: painel.cobrancas || [],
    cobrancasDisponiveis: painel.cobrancasDisponiveis === true,
    paginaClientes: 0,
    atividades: [...porId.values()].sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR")),
    periodo: "dia",
    periodoVisao: "30",
    periodoRelatorio: "30",
    periodoFinanceiro: "tudo",
  };
  let chamadosDaVisao = null;

  const idsBanco = memoria.atividades.filter((item) => !item.foraDoBanco).map((item) => ({
    id: item.id,
    arquivo: item.arquivo || "",
    arquivo_anterior: item.arquivo_anterior || "",
  }));
  if (loja.arquivosPdf) {
    loja.arquivosPdf(idsBanco).then((mapa) => {
      memoria.atividades.forEach((item) => {
        if (item.foraDoBanco || !Object.hasOwn(mapa, item.id)) return;
        item.pdfInfo = mapa[item.id];
        item.pdfAnterior = mapa[item.id].ok ? (mapa[item.id].anterior || "") : (item.arquivo_anterior || "");
      });
      pintarArquivos();
    }).catch(() => {
      aviso(document.querySelector("#arquivos-status"), "Não foi possível verificar os PDFs agora.");
    });
  }

  const areas = [...new Set(memoria.atividades.map((item) => item.area).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const categorias = [...new Set(memoria.atividades.map(categoriaDe).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const filtroArea = document.querySelector("#filtro-area-lista");
  const filtroCategoria = document.querySelector("#filtro-categoria-lista");
  if (filtroArea) {
    areas.forEach((nome) => {
      const opcao = document.createElement("option");
      opcao.value = nome;
      opcao.textContent = nome;
      filtroArea.append(opcao);
    });
  }
  if (filtroCategoria) {
    categorias.forEach((nome) => {
      const opcao = document.createElement("option");
      opcao.value = nome;
      opcao.textContent = nome;
      filtroCategoria.append(opcao);
    });
  }

  function grupos() {
    return agruparPedidos(memoria.pedidos);
  }

  function avisoDeSessao(leitura) {
    return vazio(
      leitura === "erro" ? "Não consegui consultar estes dados." : "Não consegui confirmar a sessão.",
      leitura === "erro"
        ? "Este aviso não significa que a loja está sem vendas. Tente de novo."
        : "Entre de novo. A tela não representa a loja vazia.",
    );
  }

  function secaoVisivel(nome) {
    const botao = document.querySelector(`[data-secao="${nome}"]`);
    return Boolean(botao && !botao.hidden);
  }

  function irParaSecao(secao) {
    if (location.hash === `#${secao}`) mostrarSecao(secao);
    else location.hash = secao;
  }

  function botaoAtalho(texto, caminhos, aoClicar) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao botao-secundario";
    botao.append(marca(caminhos), document.createTextNode(texto));
    botao.addEventListener("click", aoClicar);
    return botao;
  }


  function pintarGraficoSituacao(pedidos) {
    const caixa = document.querySelector("#grafico-situacao");
    const barras = document.querySelector("#grafico-situacao-barras");
    if (!caixa || !barras) return;
    const resumo = resumirVendas(pedidos);
    const itens = [
      ["Pagos", resumo.pedidosPagos, "#85A567"],
      ["Aguardando", resumo.aguardando, "#E3BB64"],
      ["Cancelados ou estornados", resumo.encerrados, "#789CB8"],
    ];
    const total = itens.reduce((soma, item) => soma + item[1], 0);
    if (!total) {
      barras.replaceChildren(vazio("Nenhum pedido para mostrar.", "O gráfico usa somente os pedidos já carregados."));
      caixa.hidden = false;
      return;
    }
    const caixaRosca = document.createElement("div");
    caixaRosca.className = "grafico-rosca";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 42 42");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Distribuição dos pedidos");
    const fundo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    fundo.setAttribute("cx", "21");
    fundo.setAttribute("cy", "21");
    fundo.setAttribute("r", "15.5");
    fundo.setAttribute("fill", "none");
    fundo.setAttribute("stroke", "#EEF2F5");
    fundo.setAttribute("stroke-width", "6");
    svg.append(fundo);
    let acumulado = 0;
    itens.forEach(([rotulo, quantidade, cor]) => {
      if (!quantidade) return;
      const fatia = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      const percentual = (quantidade / total) * 100;
      fatia.setAttribute("cx", "21");
      fatia.setAttribute("cy", "21");
      fatia.setAttribute("r", "15.5");
      fatia.setAttribute("fill", "none");
      fatia.setAttribute("stroke", cor);
      fatia.setAttribute("stroke-width", "6");
      fatia.setAttribute("stroke-dasharray", `${percentual} ${100 - percentual}`);
      fatia.setAttribute("stroke-dashoffset", String(25 - acumulado));
      fatia.setAttribute("aria-label", `${rotulo}: ${quantidade}`);
      svg.append(fatia);
      acumulado += percentual;
    });
    const legenda = document.createElement("ul");
    legenda.className = "grafico-legenda";
    itens.forEach(([rotulo, quantidade, cor]) => {
      const item = document.createElement("li");
      item.innerHTML = `<span><i class="grafico-ponto" style="background:${cor}"></i>${rotulo}</span><strong>${quantidade}</strong>`;
      legenda.append(item);
    });
    caixaRosca.append(svg, legenda);
    barras.replaceChildren(caixaRosca);
    caixa.hidden = false;
  }

  function periodoAtual(prefixo, modoPadrao) {
    const personalizado = document.querySelector(`#${prefixo}-inicio`)?.value || document.querySelector(`#${prefixo}-fim`)?.value;
    const modo = personalizado ? "personalizado" : (memoria[modoPadrao] || "30");
    return intervaloDoPeriodo(
      modo,
      new Date(),
      document.querySelector(`#${prefixo}-inicio`)?.value || "",
      document.querySelector(`#${prefixo}-fim`)?.value || "",
    );
  }


  function graficoLinha(destino, linhas, formatar, unidade) {
    if (!destino) return;
    if (!linhas.length) {
      destino.replaceChildren(vazio("Não há dados neste período."));
      return;
    }
    const largura = 360;
    const altura = 168;
    const esquerda = 46;
    const direita = 12;
    const topo = 12;
    const base = 30;
    const maior = Math.max(...linhas.map((item) => Number(item[1]) || 0), 1);
    const meio = maior / 2;
    const areaL = largura - esquerda - direita;
    const areaA = altura - topo - base;
    const ponto = (indice, valor) => {
      const x = esquerda + (linhas.length === 1 ? areaL / 2 : (indice * areaL) / (linhas.length - 1));
      const y = topo + areaA - ((Number(valor) || 0) / maior) * areaA;
      return [x, y];
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `Gráfico em ${unidade}. Maior valor ${formatar(maior)}.`);
    const eixoY = document.createElementNS("http://www.w3.org/2000/svg", "path");
    eixoY.setAttribute("class", "grafico-linha-eixo");
    eixoY.setAttribute("d", `M${esquerda} ${topo} V${topo + areaA} H${largura - direita}`);
    svg.append(eixoY);
    [0, meio, maior].forEach((valor) => {
      const y = topo + areaA - (valor / maior) * areaA;
      const ref = document.createElementNS("http://www.w3.org/2000/svg", "path");
      ref.setAttribute("class", "grafico-linha-ref");
      ref.setAttribute("d", `M${esquerda} ${y} H${largura - direita}`);
      const rotulo = document.createElementNS("http://www.w3.org/2000/svg", "text");
      rotulo.setAttribute("class", "grafico-linha-rotulo");
      rotulo.setAttribute("x", "4");
      rotulo.setAttribute("y", String(y + 3));
      rotulo.textContent = formatar(valor);
      svg.append(ref, rotulo);
    });
    const coords = linhas.map((item, indice) => ponto(indice, item[1]));
    const poli = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    poli.setAttribute("fill", "none");
    poli.setAttribute("stroke", "#3F627A");
    poli.setAttribute("stroke-width", "2.5");
    poli.setAttribute("points", coords.map(([x, y]) => `${x},${y}`).join(" "));
    svg.append(poli);
    const dica = document.createElement("p");
    dica.className = "grafico-linha-dica";
    dica.textContent = "Passe o cursor ou toque em um ponto para ver a data e o valor.";
    linhas.forEach((item, indice) => {
      const [x, y] = coords[indice];
      const data = dataBrasileira(item[0]);
      const texto = `${data}: ${formatar(item[1])} ${unidade}`.trim();
      const circulo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circulo.setAttribute("class", "grafico-linha-ponto");
      circulo.setAttribute("cx", String(x));
      circulo.setAttribute("cy", String(y));
      circulo.setAttribute("r", "4");
      circulo.setAttribute("fill", "#B85A48");
      circulo.setAttribute("tabindex", "0");
      const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
      title.textContent = texto;
      circulo.append(title);
      circulo.addEventListener("mouseenter", () => { dica.textContent = texto; });
      circulo.addEventListener("focus", () => { dica.textContent = texto; });
      svg.append(circulo);
      if (indice === 0 || indice === linhas.length - 1 || indice === Math.floor((linhas.length - 1) / 2)) {
        const rotulo = document.createElementNS("http://www.w3.org/2000/svg", "text");
        rotulo.setAttribute("class", "grafico-linha-rotulo");
        rotulo.setAttribute("x", String(x));
        rotulo.setAttribute("y", String(altura - 8));
        rotulo.setAttribute("text-anchor", indice === 0 ? "start" : indice === linhas.length - 1 ? "end" : "middle");
        rotulo.textContent = data;
        svg.append(rotulo);
      }
    });
    const caixa = document.createElement("div");
    caixa.className = "grafico-linha";
    const unidadeEl = document.createElement("p");
    unidadeEl.className = "grafico-linha-unidade";
    unidadeEl.textContent = `Unidade: ${unidade}`;
    caixa.append(svg, unidadeEl, dica);
    destino.replaceChildren(caixa);
  }

  function barrasSimples(destino, linhas, formatar) {
    if (!destino) return;
    if (!linhas.length) {
      destino.replaceChildren(vazio("Não há dados neste período."));
      return;
    }
    const maior = Math.max(...linhas.map((item) => item[1]), 1);
    const lista = document.createElement("div");
    lista.className = "grafico-situacao-lista";
    linhas.forEach(([rotulo, valor]) => {
      const linha = document.createElement("div");
      linha.className = "grafico-situacao-linha";
      const rotuloVisivel = dataBrasileira(rotulo);
      linha.setAttribute("aria-label", `${rotuloVisivel}: ${formatar(valor)}`);
      const nome = document.createElement("span");
      nome.textContent = rotuloVisivel;
      const trilho = document.createElement("span");
      trilho.className = "grafico-situacao-trilho";
      trilho.setAttribute("aria-hidden", "true");
      const barra = document.createElement("span");
      barra.className = "grafico-situacao-barra";
      barra.style.width = `${Math.round((valor / maior) * 100)}%`;
      trilho.append(barra);
      const forte = document.createElement("strong");
      forte.textContent = formatar(valor);
      linha.append(nome, trilho, forte);
      lista.append(linha);
    });
    destino.replaceChildren(lista);
  }

  function pintarVisao() {
    const leitura = leituraAdministrativa(memoria.nivel, dados?.papel);
    const caixa = document.querySelector("#indicadores-visao");
    const recentes = document.querySelector("#vendas-recentes");
    const blocoRecentes = document.querySelector("#bloco-recentes");
    const atalhos = document.querySelector("#atalhos-visao");
    atalhos.replaceChildren();
    const cadastro = document.querySelector("#abrir-cadastro");
    if (cadastro && !cadastro.hidden && secaoVisivel("atividades")) {
      atalhos.append(botaoAtalho("Nova atividade", ["M12 5v14M5 12h14"], () => cadastro.click()));
    }
    if (secaoVisivel("pedidos")) {
      atalhos.append(botaoAtalho("Ver pedidos", ["M6.5 8h11l-.8 11.5H7.3L6.5 8Z", "M9 8V6.2a3 3 0 0 1 6 0V8"], () => irParaSecao("pedidos")));
    }
    if (secaoVisivel("suporte")) {
      atalhos.append(botaoAtalho("Suporte", ["M5 6.5h14v8.2H8.2L5 17.8V6.5Z"], () => irParaSecao("suporte")));
    }
    const grafico = document.querySelector("#grafico-situacao");
    const graficos = ["#grafico-vendas", "#grafico-faturamento", "#grafico-mais-vendidas", "#grafico-clientes"].map((seletor) => document.querySelector(seletor));
    if (leitura !== "ok") {
      caixa.replaceChildren(avisoDeSessao(leitura));
      if (grafico) grafico.hidden = true;
      graficos.forEach((item) => { if (item) item.hidden = true; });
      if (blocoRecentes) blocoRecentes.hidden = true;
      recentes?.replaceChildren();
      return;
    }
    if (blocoRecentes) blocoRecentes.hidden = false;
    const intervalo = periodoAtual("visao", "periodoVisao");
    const pedidosPeriodo = pedidosDoPeriodo(memoria.pedidos, intervalo.inicio, intervalo.fim);
    const indicadores = indicadoresGerenciais(pedidosPeriodo);
    const base = indicadoresDaVisao(pedidosPeriodo);
    const chamados = chamadosDaVisao === null ? "Não disponível" : String(chamadosDaVisao);
    const financeiro = podeFinanceiro(dados);
    const gruposPagos = agruparPedidos(pedidosPeriodo.filter((pedido) => pedido.status === "pago"));
    const caixaPeriodo = financeiro ? fecharCaixa(gruposPagos, memoria.cobrancas, memoria.cobrancasDisponiveis) : null;
    const publicadas = memoria.atividades.filter((item) => !item.arquivada_em && !item.foraDoBanco).length;
    caixa.replaceChildren(
      indicador("Receita bruta", financeiro ? moeda.format(base.bruto) : "Restrito", "Soma dos pedidos pagos no período.", ["M4 18.5V5.5M4 18.5h16", "m7 14 3.2-4 3 2.2 4.3-6"]),
      indicador("Pedidos pagos", String(base.pagos), "Um código com várias atividades conta um pedido.", ["M5 12.5 9.2 16.5 19 7.5"]),
      indicador("Aguardando pagamento", String(base.aguardando), "", ["M12 7v5.2l3.2 2", "M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"]),
      indicador("Ticket médio", !financeiro ? "Restrito" : (indicadores.ticket == null ? indisponivel() : moeda.format(indicadores.ticket)), "Receita bruta dividida pelos pedidos pagos."),
    );
    const apoio = document.querySelector("#indicadores-visao-apoio");
    if (apoio) {
      apoio.replaceChildren(
        indicador("Receita líquida", !financeiro ? "Restrito" : (caixaPeriodo?.liquido == null ? indisponivel() : moeda.format(caixaPeriodo.liquido)), caixaPeriodo?.motivo || "A receita líquida só aparece com as taxas gravadas.", ["M4 18.5V5.5M4 18.5h16"]),
        indicador("Pedidos cancelados", String(indicadores.cancelados), "Não entram na receita."),
        indicador("Pedidos estornados", String(indicadores.estornados), "Não entram na receita."),
        indicador("Clientes cadastrados", String(memoria.contas.length), "Contas já carregadas no painel."),
        indicador("Atividades publicadas", String(publicadas), "Atividades no banco que não estão arquivadas."),
        indicador("Chamados pendentes", chamados, "", ["M5 6.5h14v8.2H8.2L5 17.8V6.5Z"]),
      );
    }
    pintarGraficoSituacao(pedidosPeriodo);
    const vendas = document.querySelector("#grafico-vendas");
    const faturamento = document.querySelector("#grafico-faturamento");
    const mais = document.querySelector("#grafico-mais-vendidas");
    const clientes = document.querySelector("#grafico-clientes");
    if (vendas) {
      vendas.hidden = false;
      graficoLinha(document.querySelector("#grafico-vendas-barras"), seriePorDia(pedidosPeriodo, "vendas"), (valor) => String(valor), "vendas");
    }
    if (faturamento) {
      faturamento.hidden = false;
      if (!financeiro) document.querySelector("#grafico-faturamento-barras").replaceChildren(vazio("Restrito", "O faturamento só aparece com permissão financeira."));
      else graficoLinha(document.querySelector("#grafico-faturamento-barras"), seriePorDia(pedidosPeriodo, "valor"), (valor) => moeda.format(valor), "reais");
    }
    if (mais) {
      mais.hidden = false;
      const ranking = new Map();
      pedidosPeriodo.filter((pedido) => pedido.status === "pago").forEach((pedido) => {
        ranking.set(pedido.titulo, (ranking.get(pedido.titulo) || 0) + 1);
      });
      barrasSimples(
        document.querySelector("#grafico-mais-vendidas-barras"),
        [...ranking.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
        (valor) => String(valor),
      );
    }
    if (clientes) {
      clientes.hidden = false;
      const destinoClientes = document.querySelector("#grafico-clientes-barras");
      const comData = [...(memoria.contasExtra?.values() || [])].filter((conta) => conta.criado_em);
      if (!comData.length) destinoClientes.replaceChildren(vazio("Não disponível", "A data de cadastro não veio na consulta atual."));
      else {
        const mapa = new Map();
        comData.filter((conta) => noPeriodoConta(conta.criado_em, intervalo)).forEach((conta) => {
          const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(conta.criado_em));
          mapa.set(dia, (mapa.get(dia) || 0) + 1);
        });
        barrasSimples(destinoClientes, [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0])), (valor) => String(valor));
      }
    }
    const lista = pedidosRecentes(pedidosPeriodo);
    if (!lista.length) recentes.replaceChildren(vazio("Nenhum pedido cadastrado.", "Quando alguém comprar, o pedido aparece aqui."));
    else {
      recentes.replaceChildren(montarTabela(
        ["Data", "Código", "Cliente", "Valor histórico", "Situação"],
        lista.map((grupo) => ({
          tr: document.createElement("tr"),
          celulas: [
            celula("Data", quando.format(new Date(grupo.criado_em)), "sem-quebra"),
            celula("Código", grupo.txid, "sem-quebra"),
            celula("Cliente", nomeCliente(grupo)),
            celula("Valor histórico", financeiro ? moeda.format(grupo.valor) : "Restrito", "numero"),
            celula("Situação", selo(...rotuloStatus(grupo.status))),
          ],
        })),
        null,
        "tabela-pedidos",
      ));
    }
  }

  function noPeriodoConta(iso, intervalo) {
    if (!iso) return false;
    const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
    if (intervalo.inicio && dia < intervalo.inicio) return false;
    if (intervalo.fim && dia > intervalo.fim) return false;
    return true;
  }

  let situacaoAtividade = "publicadas";

  function pedirConfirmacao({ titulo, alerta, texto, confirmar, perigo }) {
    return new Promise((resolve) => {
      const dialogo = document.createElement("dialog");
      dialogo.className = "dialogo-admin";
      const cabeca = document.createElement("h3");
      cabeca.textContent = titulo;
      const corpo = document.createElement("p");
      corpo.textContent = texto;
      const acoes = document.createElement("div");
      acoes.className = "acoes";
      const cancelar = document.createElement("button");
      cancelar.type = "button";
      cancelar.className = "botao botao-secundario";
      cancelar.textContent = "Cancelar";
      const aceitar = document.createElement("button");
      aceitar.type = "button";
      aceitar.className = perigo ? "botao botao-perigo" : "botao";
      aceitar.textContent = confirmar;
      let encerrado = false;
      const fechar = (valor) => {
        if (encerrado) return;
        encerrado = true;
        cancelar.disabled = true;
        aceitar.disabled = true;
        dialogo.close();
        dialogo.remove();
        resolve(valor);
      };
      cancelar.addEventListener("click", () => fechar(false));
      aceitar.addEventListener("click", () => fechar(true));
      dialogo.addEventListener("cancel", (evento) => {
        evento.preventDefault();
        fechar(false);
      });
      acoes.append(cancelar, aceitar);
      dialogo.append(cabeca);
      if (alerta) {
        const avisoIrreversivel = document.createElement("p");
        avisoIrreversivel.className = "alerta-exclusao";
        avisoIrreversivel.textContent = alerta;
        dialogo.append(avisoIrreversivel);
      }
      dialogo.append(corpo, acoes);
      document.body.append(dialogo);
      dialogo.showModal();
      cancelar.focus();
    });
  }

  async function executarArquivamento(atividade) {
    const resultado = await loja.arquivarAtividade(atividade.id);
    const status = document.querySelector("#atividades-status");
    if (!resultado.ok) {
      aviso(status, resultado.mensagem);
      return false;
    }
    atividade.arquivada_em = new Date().toISOString();
    aviso(status, `${atividade.titulo} saiu da vitrine. Pedidos, pagamentos e os PDFs de quem comprou permanecem.`, true);
    pintarAtividades();
    return true;
  }

  async function retirarAtividade(atividade) {
    const confirmou = await pedirConfirmacao({
      titulo: "Retirar da loja",
      texto: `${atividade.titulo} sai da vitrine. Pedidos, pagamentos e os PDFs de quem já comprou permanecem.`,
      confirmar: "Retirar da loja",
      perigo: false,
    });
    if (!confirmou) return;
    await executarArquivamento(atividade);
  }

  async function reporAtividade(atividade) {
    const impedimento = podeVoltarALoja(atividade);
    if (impedimento) {
      aviso(document.querySelector("#atividades-status"), impedimento);
      return;
    }
    const confirmou = await pedirConfirmacao({
      titulo: "Voltar a vender",
      texto: `${atividade.titulo} volta ao catálogo com o preço e o PDF atuais.`,
      confirmar: "Restaurar",
      perigo: false,
    });
    if (!confirmou) return;
    const resultado = await loja.restaurarAtividade(atividade.id);
    aviso(document.querySelector("#atividades-status"), resultado.mensagem, resultado.ok);
    if (!resultado.ok) return;
    atividade.arquivada_em = null;
    atividade.exclusao = null;
    pintarAtividades();
  }

  function explicacaoExclusao(atividade) {
    if (atividade.foraDoBanco) return "Essa atividade ainda não foi publicada. Não há cadastro no banco para excluir.";
    if (dados?.papel !== "owner") return "Só a proprietária pode excluir uma atividade.";
    return "";
  }

  async function apagarCadastro(atividade) {
    if (!travaExclusao.entrar()) return;
    const status = document.querySelector("#atividades-status");
    try {
      const impedimento = explicacaoExclusao(atividade);
      if (impedimento) {
        await pedirConfirmacao({
          titulo: "Esta atividade não pode ser excluída",
          texto: impedimento,
          confirmar: "Entendi",
          perigo: false,
        });
        return;
      }
      if (!semVenda(memoria.pedidos, atividade.id)) {
        if (atividade.arquivada_em) {
          await pedirConfirmacao({
            titulo: "Esta atividade não pode ser excluída",
            texto: `${atividade.titulo} não pode ser apagada porque existem compras associadas. Ela já está fora da vitrine e os PDFs dos compradores permanecem.`,
            confirmar: "Entendi",
            perigo: false,
          });
          return;
        }
        const retirar = await pedirConfirmacao({
          titulo: "Esta atividade não pode ser excluída",
          alerta: "Retirar da loja apenas remove o material da vitrine e preserva os PDFs dos compradores.",
          texto: `${atividade.titulo} não pode ser apagada porque existem compras associadas. Pedidos e pagamentos permanecem.`,
          confirmar: "Retirar da loja",
          perigo: false,
        });
        if (!retirar) return;
        await executarArquivamento(atividade);
        return;
      }
      const confirmou = await pedirConfirmacao({
        titulo: `Excluir ${atividade.titulo}`,
        alerta: "A exclusão é definitiva. O cadastro não volta para a loja.",
        texto: `${atividade.titulo} será removida do catálogo. A capa e o PDF não são apagados agora.`,
        confirmar: "Excluir definitivamente",
        perigo: true,
      });
      if (!confirmou) return;
      const resultado = await loja.apagarAtividadeSemVenda(atividade.id);
      if (!resultado.ok) {
        if (/venda|cobrança|download/i.test(resultado.mensagem || "") && !atividade.arquivada_em) {
          const retirar = await pedirConfirmacao({
            titulo: "Esta atividade não pode ser excluída",
            alerta: "Retirar da loja apenas remove o material da vitrine e preserva os PDFs dos compradores.",
            texto: resultado.mensagem,
            confirmar: "Retirar da loja",
            perigo: false,
          });
          if (retirar) await executarArquivamento(atividade);
          return;
        }
        aviso(status, resultado.mensagem || "A exclusão foi recusada. Nada foi alterado.");
        return;
      }
      memoria.atividades = memoria.atividades.filter((item) => item.id !== atividade.id);
      aviso(status, resultado.mensagem || "A atividade foi excluída.", true);
      pintarAtividades();
    } finally {
      travaExclusao.sair();
    }
  }

  function vendasDaAtividade(atividade) {
    return memoria.pedidos.filter((pedido) => pedido.atividade_id === atividade.id && pedido.status === "pago").length;
  }

  function atividadesFiltradas() {
    const termo = document.querySelector("#busca-atividade").value.trim().toLocaleLowerCase("pt-BR");
    const categoria = document.querySelector("#filtro-categoria-lista")?.value || "";
    const ordem = document.querySelector("#ordem-atividade")?.value || "titulo";
    const lista = memoria.atividades.filter((item) => {
      if (situacaoAtividade === "publicadas" && (item.arquivada_em || item.foraDoBanco)) return false;
      if (situacaoAtividade === "arquivadas" && !item.arquivada_em) return false;
      if (situacaoAtividade === "rascunhos" && !item.foraDoBanco) return false;
      if (categoria && categoriaDe(item) !== categoria && item.area !== categoria) return false;
      if (termo && !item.titulo.toLocaleLowerCase("pt-BR").includes(termo)) return false;
      return true;
    });
    return lista.sort((a, b) => {
      if (ordem === "preco") return (Number(a.preco) || 0) - (Number(b.preco) || 0);
      if (ordem === "vendas") return vendasDaAtividade(b) - vendasDaAtividade(a);
      if (ordem === "publicacao") return String(b.publicada_em || "").localeCompare(String(a.publicada_em || ""));
      return a.titulo.localeCompare(b.titulo, "pt-BR");
    });
  }

  function situacaoAtividadeTexto(atividade) {
    if (atividade.arquivada_em) return "Arquivada";
    if (atividade.foraDoBanco) return "Rascunho";
    return "Publicada";
  }

  function areaVisivel(atividade) {
    return categoriaDe(atividade) || String(atividade.area || "").trim();
  }

  function miniaturaCapa(atividade) {
    const figura = document.createElement("div");
    figura.className = "miniatura-capa";
    const endereco = enderecoDeMidia(atividade.capa);
    if (!endereco) {
      figura.textContent = "Sem capa";
      return figura;
    }
    const imagem = document.createElement("img");
    imagem.src = endereco;
    imagem.alt = "";
    imagem.addEventListener("error", () => {
      imagem.remove();
      figura.textContent = "Sem capa";
    });
    figura.append(imagem);
    return figura;
  }

  function pintarAtividades() {
    const lista = document.querySelector("#lista-atividades");
    const visiveis = atividadesFiltradas();
    const resumoLista = document.querySelector("#atividades-resumo");
    if (resumoLista) {
      resumoLista.textContent = "Busque, filtre e ordene. A exclusão continua pedindo confirmação.";
    }
    const contagem = document.querySelector("#atividades-contagem");
    if (contagem) {
      const publicadas = memoria.atividades.filter((item) => !item.arquivada_em && !item.foraDoBanco).length;
      const rascunhos = memoria.atividades.filter((item) => item.foraDoBanco).length;
      contagem.textContent = `${quantidadeTexto(publicadas, "publicada", "publicadas")} · ${quantidadeTexto(rascunhos, "rascunho", "rascunhos")}`;
    }
    if (!visiveis.length) {
      const vazioDe = situacaoAtividade === "rascunhos"
        ? "Nenhum rascunho. A atividade só aparece nesta lista depois de publicada."
        : (memoria.atividades.length ? "Nenhuma atividade com esse filtro." : "Nenhuma atividade no site ainda.");
      lista.replaceChildren(vazio(vazioDe));
      return;
    }
    const grade = document.createElement("div");
    grade.className = "lista-atividades-simples";
    visiveis.forEach((atividade) => {
      const artigo = document.createElement("article");
      artigo.className = "cartao-atividade";
      artigo.dataset.atividade = atividade.id;
      const info = document.createElement("div");
      info.className = "dados-atividade";
      const titulo = document.createElement("h3");
      titulo.textContent = atividade.titulo;
      titulo.title = atividade.titulo;
      const meta = document.createElement("p");
      const partes = [areaVisivel(atividade), moeda.format(Number(atividade.preco) || 0)].filter(Boolean);
      meta.textContent = partes.join(" · ");
      const detalhes = document.createElement("p");
      detalhes.className = "detalhe-atividade";
      const publicada = atividade.publicada_em ? quando.format(new Date(atividade.publicada_em)) : indisponivel();
      detalhes.textContent = `${quantidadeTexto(vendasDaAtividade(atividade), "venda paga", "vendas pagas")} · publicação ${publicada}`;
      const publicacao = document.createElement("span");
      publicacao.className = "selo-publicacao";
      publicacao.textContent = situacaoAtividadeTexto(atividade);
      artigo.dataset.publicacao = atividade.arquivada_em ? "arquivada" : (atividade.foraDoBanco ? "rascunho" : "publicada");
      info.append(titulo, meta, detalhes, publicacao);
      const acoes = document.createElement("div");
      acoes.className = "acoes-atividade";
      acoes.append(botaoAcao("Editar", () => abrirEdicao(atividade)));
      acoes.append(menuAcoes([
        { texto: "Excluir", aoClicar: () => apagarCadastro(atividade) },
      ]));
      artigo.append(miniaturaCapa(atividade), info, acoes);
      grade.append(artigo);
    });
    lista.replaceChildren(grade);
  }

  function textoPdf(atividade) {
    if (atividade.foraDoBanco) return { arquivo: "—", quando: "—", situacao: "Ainda não está no banco" };
    if (!Object.hasOwn(atividade, "pdfInfo")) return { arquivo: "Verificando…", quando: "Verificando…", situacao: "Verificando" };
    if (!atividade.pdfInfo?.ok) return { arquivo: indisponivel(), quando: indisponivel(), situacao: "Não foi possível verificar" };
    if (!atividade.pdfInfo.pdf && !atividade.arquivo) return { arquivo: "Nenhum", quando: "—", situacao: "Sem PDF" };
    const atualizado = atividade.pdfInfo.pdf?.atualizado ? quando.format(new Date(atividade.pdfInfo.pdf.atualizado)) : indisponivel();
    const tamanho = Number(atividade.pdfInfo.pdf?.tamanho);
    return {
      arquivo: atividade.arquivo || atividade.pdfInfo.pdf?.nome || "Nenhum",
      quando: atualizado,
      situacao: "PDF no espaço privado",
      tamanho: Number.isFinite(tamanho) && tamanho > 0 ? formatarTamanho(tamanho) : indisponivel(),
      paginas: indisponivel(),
      versao: atividade.pdfAnterior || atividade.arquivo_anterior ? "Há versão anterior guardada" : "Versão atual",
    };
  }

  let pdfAlvo = null;

  function abrirPdf(atividade) {
    pdfAlvo = atividade;
    const dialogo = document.querySelector("#pdf-troca");
    const nomeAtual = atividade.arquivo || atividade.pdfInfo?.pdf?.nome || "";
    const temArquivo = Boolean(nomeAtual);
    document.querySelector("#pdf-troca-titulo").textContent = temArquivo ? "Substituir PDF" : "Enviar PDF";
    document.querySelector("#pdf-troca-atividade").textContent = atividade.titulo;
    document.querySelector("#pdf-troca-atual").textContent = nomeAtual
      ? `Arquivo atual: ${nomeAtual}`
      : "Esta atividade ainda não tem PDF.";
    const avisoTroca = document.querySelector("#pdf-troca-aviso");
    if (avisoTroca) {
      avisoTroca.hidden = !temArquivo;
      avisoTroca.textContent = "O PDF atual permanece guardado. Quem já pagou passa a baixar o arquivo novo somente depois da confirmação.";
    }
    const entrada = document.querySelector("#pdf-troca-arquivo");
    entrada.disabled = false;
    entrada.value = "";
    document.querySelector("#pdf-troca-nome").textContent = "Nenhum arquivo escolhido.";
    const confirmar = document.querySelector("#pdf-troca-confirmar");
    confirmar.disabled = true;
    confirmar.textContent = temArquivo ? "Substituir" : "Enviar";
    confirmar.className = temArquivo ? "botao botao-perigo" : "botao";
    dialogo.showModal();
  }

  function pintarArquivos() {
    const lista = document.querySelector("#lista-pdfs");
    if (!memoria.atividades.length) {
      lista.replaceChildren(vazio("Nenhuma atividade cadastrada."));
      return;
    }
    const grade = document.createElement("div");
    grade.className = "lista-pdfs";
    memoria.atividades.forEach((atividade) => {
      const info = textoPdf(atividade);
      const artigo = document.createElement("article");
      artigo.className = "cartao-pdf";
      artigo.dataset.atividade = atividade.id;
      artigo.dataset.pdf = info.situacao === "PDF no espaço privado" ? "privado" : "outro";
      const icone = document.createElement("div");
      icone.className = "icone-pdf";
      icone.setAttribute("aria-hidden", "true");
      icone.textContent = "PDF";
      const dados = document.createElement("div");
      dados.className = "cartao-pdf-dados";
      const titulo = document.createElement("h3");
      titulo.textContent = atividade.titulo;
      titulo.title = atividade.titulo;
      const arquivo = document.createElement("p");
      arquivo.className = "cartao-pdf-arquivo";
      arquivo.textContent = info.arquivo;
      arquivo.title = info.arquivo;
      const meta = document.createElement("p");
      meta.className = "cartao-pdf-meta";
      const quandoPdf = document.createElement("span");
      quandoPdf.textContent = info.quando;
      const situacaoPdf = selo(info.situacao === "PDF no espaço privado" ? "Privado" : info.situacao, info.situacao === "PDF no espaço privado" ? "ok" : "neutro");
      situacaoPdf.title = info.situacao;
      meta.append(quandoPdf, situacaoPdf);
      const extra = document.createElement("p");
      extra.className = "cartao-pdf-meta";
      extra.textContent = `Tamanho ${info.tamanho || indisponivel()} · páginas ${info.paginas || indisponivel()} · ${info.versao || "Versão atual"}`;
      dados.append(titulo, arquivo, meta, extra);
      const acoes = document.createElement("div");
      acoes.className = "acoes-pdf";
      if (!atividade.foraDoBanco) {
        acoes.append(botaoAcao("Visualizar", () => {
          location.href = paginaAtividade(atividade.id);
        }));
        if (atividade.pdfInfo?.pdf || atividade.arquivo) {
          acoes.append(botaoAcao("Baixar", async () => {
            try {
              await loja.baixar(atividade.id);
            } catch (erro) {
              const mensagem = erro?.message === "entrar"
                ? "Entre de novo para baixar este material."
                : erro?.message === "negado"
                  ? "Este material ainda não está liberado."
                  : erro?.message === "tentar"
                    ? "O download não respondeu. Tente de novo."
                    : "Esse PDF ainda não está no espaço privado.";
              aviso(document.querySelector("#arquivos-status"), mensagem);
            }
          }));
        }
        acoes.append(botaoAcao(atividade.pdfInfo?.pdf || atividade.arquivo ? "Substituir PDF" : "Enviar PDF", () => abrirPdf(atividade), atividade.pdfInfo?.pdf || atividade.arquivo ? "botao-perigo" : ""));
        if (atividade.pdfAnterior && atividade.arquivo && atividade.pdfAnterior !== atividade.arquivo) {
          acoes.append(botaoAcao("Restaurar anterior", () => restaurarPdf(atividade)));
        }
      }
      artigo.append(icone, dados, acoes);
      grade.append(artigo);
    });
    lista.replaceChildren(grade);
  }

  function pintarPedidos() {
    const inicio = document.querySelector("#pedidos-inicio").value;
    const fim = document.querySelector("#pedidos-fim").value;
    const situacao = document.querySelector("#pedidos-status").value;
    const busca = document.querySelector("#busca-pedido").value;
    const lista = filtrarGrupos(grupos(), { inicio, fim, status: situacao, busca });
    const destino = document.querySelector("#lista-pedidos");
    const leituraPedidos = leituraAdministrativa(memoria.nivel, dados?.papel);
    const avisoLista = textoDaLista({
      area: "pedidos",
      total: grupos().length,
      visiveis: lista.length,
      leitura: leituraPedidos,
    });
    if (avisoLista) {
      const caixa = leituraPedidos === "ok"
        ? vazio(avisoLista.titulo, avisoLista.detalhe)
        : avisoDeSessao(leituraPedidos);
      destino.replaceChildren(caixa);
      return;
    }
    destino.replaceChildren(montarTabela(
      ["Data", "Pedido", "Cliente", "Materiais", "Valor", "Status", "Origem", "Asaas", "Ações"],
      lista.map((grupo) => {
        const acoes = document.createElement("div");
        acoes.className = "acoes";
        acoes.append(botaoAcao("Ver", () => mostrarPedido(grupo)));
        const leitura = leituraFinanceira(grupo, memoria);
        return {
          tr: document.createElement("tr"),
          celulas: [
            celula("Data", quando.format(new Date(grupo.criado_em)), "sem-quebra"),
            celula("Pedido", grupo.txid, "sem-quebra"),
            celula("Cliente", pessoa(nomeCliente(grupo), grupo.perfis?.email || "")),
            celula("Materiais", listaMateriais(grupo)),
            celula("Valor", moeda.format(grupo.valor), "numero"),
            celula("Status", selo(...rotuloStatus(grupo.status))),
            celula("Origem", leitura.origem === "asaas" ? "Asaas" : leitura.origem === "manual" ? "Pix manual" : indisponivel()),
            celula("Asaas", leitura.asaas === "Pix manual" || leitura.asaas === "Não disponível" ? selo(leitura.asaas, "neutro") : Object.assign(document.createElement("span"), { className: "texto-quebra", textContent: leitura.asaas })),
            celula("Ações", acoes, "celula-acoes"),
          ],
        };
      }),
      null,
      "tabela-pedidos",
    ));
  }

  function mostrarPedido(grupo) {
    try {
      abrirDetalhePedido(grupo, {
        cobrancas: memoria.cobrancasDisponiveis ? memoria.cobrancas : null,
        financeiro: leituraAdministrativa(memoria.nivel, dados?.papel, "financeiro") === "ok" && podeFinanceiro(dados),
      });
    } catch {
      aviso(document.querySelector("#pedidos-status-aviso"), "Não foi possível abrir este pedido. Tente de novo.");
    }
  }

  function intervalosFinanceiro() {
    return periodoAtual("financeiro", "periodoFinanceiro");
  }

  function pintarFinanceiro() {
    const apoio = document.querySelector("#indicadores-financeiro-apoio");
    const barraFinanceiro = document.querySelector("[data-painel='financeiro'] .filtros-painel");
    if (barraFinanceiro) barraFinanceiro.hidden = !podeFinanceiro(dados);
    const periodoFinanceiro = document.querySelector("#periodo-financeiro");
    if (periodoFinanceiro) periodoFinanceiro.hidden = !podeFinanceiro(dados);
    document.querySelectorAll("[data-painel='financeiro'] .bloco-financeiro, #financeiro-integracao").forEach((bloco) => {
      bloco.hidden = !podeFinanceiro(dados);
    });
    if (!podeFinanceiro(dados)) {
      document.querySelector("#indicadores-financeiro").replaceChildren(vazio("Financeiro não disponível nesta sessão.", "Esta conta não tem autorização para ver valores, exportações ou a conciliação."));
      if (apoio) apoio.replaceChildren();
      document.querySelector("#grafico-bruto").replaceChildren();
      document.querySelector("#lista-periodos").replaceChildren();
      document.querySelector("#ranking-vendas")?.replaceChildren();
      document.querySelector("#tabela-financeiro").replaceChildren();
      return;
    }
    const { inicio, fim } = intervalosFinanceiro();
    const noPeriodo = memoria.pedidos.filter((pedido) => dentroDoIntervalo(pedido.criado_em, inicio, fim));
    const leituraPainel = leituraAdministrativa(memoria.nivel, dados?.papel, "financeiro");
    const avisoLista = textoDaLista({
      area: "financeiro",
      total: memoria.pedidos.length,
      visiveis: noPeriodo.length,
      leitura: leituraPainel,
    });
    if (avisoLista && (leituraPainel !== "ok" || !noPeriodo.length)) {
      document.querySelector("#indicadores-financeiro").replaceChildren(vazio(avisoLista.titulo, avisoLista.detalhe));
      if (apoio) apoio.replaceChildren();
      document.querySelector("#grafico-bruto").replaceChildren();
      document.querySelector("#lista-periodos").replaceChildren();
      document.querySelector("#ranking-vendas")?.replaceChildren();
      document.querySelector("#tabela-financeiro").replaceChildren();
      document.querySelectorAll("[data-painel='financeiro'] .bloco-financeiro").forEach((bloco) => {
        bloco.hidden = true;
      });
      return;
    }
    document.querySelectorAll("[data-painel='financeiro'] .bloco-financeiro, #financeiro-integracao").forEach((bloco) => {
      bloco.hidden = false;
    });
    const resumo = resumirVendas(noPeriodo);
    const pagos = noPeriodo.filter((pedido) => pedido.status === "pago");
    const gruposPagos = agruparPedidos(pagos);
    const gruposPeriodo = agruparPedidos(noPeriodo);
    const aguardandoValor = gruposPeriodo
      .filter((grupo) => grupo.status === "aguardando")
      .reduce((soma, grupo) => soma + (Number(grupo.valor) || 0), 0);
    const ticket = gruposPagos.length ? Math.round((resumo.bruto / gruposPagos.length) * 100) / 100 : null;
    const notaReceita = !gruposPagos.length && memoria.pedidos.length
      ? "Nenhuma venda paga neste período. Amplie as datas para ver registros anteriores."
      : "Soma dos pedidos em que todos os materiais estão pagos. Pendente e cancelado não entram.";
    const caixaPeriodo = fecharCaixa(gruposPagos, memoria.cobrancas, memoria.cobrancasDisponiveis);
    const estornos = memoria.cobrancasDisponiveis
      ? memoria.cobrancas.filter((item) => item.status === "estornada" && dentroDoIntervalo(item.atualizado_em, inicio, fim))
      : null;
    document.querySelector("#indicadores-financeiro").replaceChildren(
      indicador("Receita bruta", moeda.format(resumo.bruto), notaReceita),
      indicador("Receita líquida", caixaPeriodo.liquido == null ? indisponivel() : moeda.format(caixaPeriodo.liquido), caixaPeriodo.motivo),
      indicador("Valores recebidos", moeda.format(resumo.bruto), "Soma dos pedidos pagos no período. Não é o saldo da conta Asaas."),
      indicador("Aguardando pagamento", moeda.format(aguardandoValor), "Pedidos ainda não confirmados. Não entram na receita."),
    );
    apoio.replaceChildren(
      indicador("Ticket médio", ticket == null ? indisponivel() : moeda.format(ticket), "Receita bruta dividida pelos pedidos pagos."),
      indicador("Atividades vendidas", String(resumo.unidadesPagas), "Cada material pago conta uma unidade."),
      indicador("Taxas Asaas", caixaPeriodo.taxa == null ? indisponivel() : moeda.format(caixaPeriodo.taxa), caixaPeriodo.taxa == null ? "Há venda sem tarifa gravada. Nenhuma taxa é presumida." : "Pix manual entra com taxa zero. Cobrança Asaas soma a tarifa gravada."),
      indicador("Estornos", estornos == null ? indisponivel() : moeda.format(estornos.reduce((soma, item) => soma + (Number(item.valor_bruto) || 0), 0)), estornos == null ? "O valor do estorno só aparece quando o Asaas gravar a cobrança." : "Soma do bruto das cobranças estornadas neste intervalo. Esses pedidos não entram na receita."),
    );
    const integracao = document.querySelector("#financeiro-integracao");
    if (integracao) {
      integracao.textContent = memoria.cobrancasDisponiveis
        ? "A consulta de cobranças respondeu. Teste e produção: Não disponível, porque essa distinção não vem na consulta atual."
        : "Situação da integração Asaas: Não disponível. A consulta das cobranças não retornou.";
    }
    const ranking = new Map();
    pagos.forEach((pedido) => {
      const atual = ranking.get(pedido.atividade_id) || { titulo: pedido.titulo, quantidade: 0, bruto: 0 };
      atual.quantidade += 1;
      atual.bruto += Number(pedido.valor) || 0;
      ranking.set(pedido.atividade_id, atual);
    });
    const destinoRanking = document.querySelector("#ranking-vendas");
    const linhasRanking = [...ranking.values()].sort((a, b) => b.quantidade - a.quantidade || b.bruto - a.bruto);
    if (destinoRanking) {
      destinoRanking.replaceChildren(linhasRanking.length
        ? montarTabela(
          ["Atividade", "Unidades", "Receita bruta"],
          linhasRanking.map((item) => ({
            tr: document.createElement("tr"),
            celulas: [
              celula("Atividade", tituloDuas(item.titulo)),
              celula("Unidades", String(item.quantidade), "numero"),
              celula("Receita bruta", moeda.format(item.bruto), "numero"),
            ],
          })),
          ["58%", "18%", "24%"],
        )
        : vazio("Nenhuma atividade vendida nesse intervalo."));
    }
    const mapa = new Map();
    pagos.forEach((pedido) => {
      const chave = chavePeriodo(new Date(pedido.criado_em), memoria.periodo);
      mapa.set(chave, (mapa.get(chave) || 0) + (Number(pedido.valor) || 0));
    });
    const grafico = document.querySelector("#grafico-bruto");
      const periodos = document.querySelector("#lista-periodos");
      if (!mapa.size) {
        grafico.replaceChildren(vazio("Nenhuma venda confirmada nesse intervalo."));
        periodos.replaceChildren();
      } else {
        const serie = [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        graficoLinha(grafico, serie, (valor) => moeda.format(valor), "reais");
        periodos.replaceChildren();
    }
    const tabela = document.querySelector("#tabela-financeiro");
    if (!gruposPagos.length) tabela.replaceChildren(vazio("Nenhuma venda paga nesse intervalo."));
    else {
      tabela.replaceChildren(montarTabela(
        ["Data", "Pedido", "Cliente", "Valor bruto", "Taxa Asaas", "Valor líquido", "Status"],
        gruposPagos.map((grupo) => {
          const leitura = caixaPeriodo.linhas.find((linha) => linha.grupo === grupo);
          return {
            tr: document.createElement("tr"),
            celulas: [
              celula("Data", quando.format(new Date(grupo.criado_em)), "sem-quebra"),
              celula("Pedido", grupo.txid, "sem-quebra"),
              celula("Cliente", pessoa(nomeCliente(grupo), grupo.perfis?.email || "")),
              celula("Valor bruto", moeda.format(grupo.valor), "numero"),
              celula("Taxa Asaas", dinheiroOuAviso(leitura?.taxa), leitura?.taxa == null ? "" : "numero"),
              celula("Valor líquido", dinheiroOuAviso(leitura?.liquido), leitura?.liquido == null ? "" : "numero"),
              celula("Status", selo("Pago", "ok")),
            ],
          };
        }),
        null,
        "tabela-pedidos",
      ));
    }
  }

  function comprasDaConta(conta) {
    return memoria.pedidos.filter((pedido) => pedido.usuario_id === conta.id);
  }

  function pintarClientes() {
    const destino = document.querySelector("#lista-clientes");
    const leitura = leituraAdministrativa(memoria.nivel, dados?.papel);
    const avisoContas = textoDasContas({
      leitura,
      total: memoria.contas.length,
      consulta: memoria.consultaContas,
    });
    if (avisoContas) {
      const caixa = vazio(avisoContas.titulo, avisoContas.detalhe);
      destino.replaceChildren(caixa);
      document.querySelector("#cliente-aberto")?.replaceChildren();
      return;
    }
    const termo = (document.querySelector("#busca-cliente")?.value || "").trim().toLocaleLowerCase("pt-BR");
    const filtro = document.querySelector("#filtro-cliente")?.value || "";
    const ordem = document.querySelector("#ordem-cliente")?.value || "nome";
    const contas = memoria.contas.filter((conta) => {
      const compras = comprasDaConta(conta);
      if (filtro === "compra" && !compras.some((pedido) => pedido.status === "pago")) return false;
      if (filtro === "sem" && compras.length) return false;
      if (!termo) return true;
      return `${conta.nome} ${conta.email}`.toLocaleLowerCase("pt-BR").includes(termo);
    }).sort((a, b) => {
      const pagosA = comprasDaConta(a).filter((pedido) => pedido.status === "pago");
      const pagosB = comprasDaConta(b).filter((pedido) => pedido.status === "pago");
      if (ordem === "gasto") return pagosB.reduce((soma, pedido) => soma + (Number(pedido.valor) || 0), 0) - pagosA.reduce((soma, pedido) => soma + (Number(pedido.valor) || 0), 0);
      if (ordem === "pedidos") return agruparPedidos(pagosB).length - agruparPedidos(pagosA).length;
      return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
    });
    if (!memoria.contas.length) {
      destino.replaceChildren(vazio("Nenhuma conta ainda.", "As pessoas aparecem aqui depois de criar uma conta."));
      return;
    }
    if (!contas.length) {
      destino.replaceChildren(vazio("Nenhuma conta com essa busca.", "Tente o nome ou o e-mail."));
      return;
    }
    const tamanho = 20;
    const paginas = Math.max(1, Math.ceil(contas.length / tamanho));
    memoria.paginaClientes = Math.min(memoria.paginaClientes, paginas - 1);
    const pagina = contas.slice(memoria.paginaClientes * tamanho, memoria.paginaClientes * tamanho + tamanho);
    const nota = document.createElement("p");
    nota.className = "texto-secao";
    nota.textContent = memoria.contasExtra
        ? `${contas.length} contas. A confirmação do e-mail e o último acesso vêm do cadastro protegido.`
        : `${contas.length} contas no cadastro da loja, inclusive quem ainda não comprou. A data de cadastro, a confirmação do e-mail e o último acesso dependem da migração de atendimento, que ainda não foi aplicada.`;
    destino.replaceChildren(nota);
    destino.append(montarTabela(
      ["Nome", "E-mail", "Cadastro", "E-mail confirmado", "Último acesso", "Pedidos pagos", "Materiais", "Total gasto", "Ações"],
      pagina.map((conta) => {
        const historico = comprasDaConta(conta);
        const compras = historico.filter((pedido) => pedido.status === "pago");
        const pedidosPagos = agruparPedidos(compras).length;
        const totalGasto = compras.reduce((soma, pedido) => soma + (Number(pedido.valor) || 0), 0);
        const extraLinha = memoria.contasExtra?.get(conta.id);
        const extra = memoria.contasExtra?.get(conta.id);
        const acoes = document.createElement("div");
        acoes.className = "acoes";
        acoes.append(botaoAcao("Ver detalhes", () => {
          const aberto = document.querySelector("#cliente-aberto");
          aberto.replaceChildren();
          const titulo = document.createElement("h3");
          titulo.textContent = conta.nome;
          const ficha = document.createElement("p");
          ficha.className = "texto-secao";
          const confirmacao = extra?.email_confirmado === true ? "E-mail confirmado." : extra?.email_confirmado === false ? "E-mail ainda não confirmado." : "Confirmação do e-mail: Não disponível.";
          const acesso = extra?.ultimo_acesso ? `Último acesso em ${quando.format(new Date(extra.ultimo_acesso))}.` : "Último acesso: Não disponível.";
          const cadastro = extra?.criado_em ? `Cadastro em ${quando.format(new Date(extra.criado_em))}.` : "Data de cadastro: Não disponível.";
          ficha.textContent = `${conta.email} · ${rotuloPapel(conta.papel)}. ${cadastro} ${confirmacao} ${acesso}`;
          aberto.append(titulo, ficha);
          if (!historico.length) {
            aberto.append(vazio("Nenhuma compra registrada para esta conta.", "A pessoa está cadastrada mesmo sem pedido."));
            return;
          }
          aberto.append(montarTabela(
            ["Data", "Pedido", "Material", "Valor", "Status"],
            historico.map((pedido) => ({
              tr: document.createElement("tr"),
              celulas: [
                celula("Data", quando.format(new Date(pedido.criado_em))),
                celula("Pedido", pedido.txid),
                celula("Material", pedido.titulo),
                celula("Valor", moeda.format(Number(pedido.valor) || 0), "numero"),
                celula("Status", selo(...rotuloStatus(pedido.status))),
              ],
            })),
          ));
        }));
        return {
          tr: document.createElement("tr"),
          celulas: [
            celula("Nome", tituloDuas(conta.nome || "Sem nome")),
            celula("E-mail", (() => {
              const email = document.createElement("span");
              email.className = "email-quebra";
              email.textContent = conta.email || "";
              email.title = conta.email || "";
              email.tabIndex = 0;
              return email;
            })()),
            celula("Cadastro", extraLinha?.criado_em ? quando.format(new Date(extraLinha.criado_em)) : indisponivel()),
            celula("E-mail confirmado", extraLinha?.email_confirmado === true ? selo("Confirmado", "ok") : extraLinha?.email_confirmado === false ? selo("Pendente", "espera") : indisponivel()),
            celula("Último acesso", extraLinha?.ultimo_acesso ? quando.format(new Date(extraLinha.ultimo_acesso)) : indisponivel()),
            celula("Pedidos pagos", String(pedidosPagos), "numero"),
            celula("Materiais", String(compras.length), "numero"),
            celula("Total gasto", podeFinanceiro(dados) ? moeda.format(totalGasto) : "Restrito", "numero"),
            celula("Ações", acoes, "celula-acoes"),
          ],
        };
      }),
      null,
      "tabela-pedidos",
    ));
    if (paginas > 1) {
      const navegacao = document.createElement("div");
      navegacao.className = "atalhos-painel";
      const anterior = botaoAcao("Página anterior", () => {
        memoria.paginaClientes -= 1;
        pintarClientes();
      });
      const proxima = botaoAcao("Próxima página", () => {
        memoria.paginaClientes += 1;
        pintarClientes();
      });
      anterior.disabled = memoria.paginaClientes === 0;
      proxima.disabled = memoria.paginaClientes >= paginas - 1;
      const posicao = document.createElement("p");
      posicao.className = "texto-secao";
      posicao.textContent = `Página ${memoria.paginaClientes + 1} de ${paginas}`;
      navegacao.append(anterior, proxima, posicao);
      destino.append(navegacao);
    }
  }

  const pintarEquipe = prepararEquipe(loja, memoria, dados, () => {
    pintarVisao();
    pintarFinanceiro();
    pintarClientes();
  });
  const botaoFinanceiro = document.querySelector("[data-secao='financeiro']");
  if (botaoFinanceiro) botaoFinanceiro.hidden = !podeFinanceiro(dados);
  const botaoConfig = document.querySelector("[data-secao='configuracoes']");
  if (botaoConfig) botaoConfig.hidden = !administra(dados?.papel);
  const botaoRelatorio = document.querySelector("[data-secao='relatorios']");
  if (botaoRelatorio) botaoRelatorio.hidden = !administra(dados?.papel);

  async function pintarConciliacao() {
    const bloco = document.querySelector("#conciliacao");
    const lista = document.querySelector("#lista-conciliacao");
    const status = document.querySelector("#conciliacao-aviso");
    if (!bloco || !lista || dados.papel !== "owner" || !loja.listarConciliacao) return;
    const resultado = await loja.listarConciliacao();
    if (!resultado.ok) {
      bloco.hidden = true;
      return;
    }
    bloco.hidden = false;
    lista.replaceChildren();
    if (!resultado.pedidos.length) {
      const vazio = document.createElement("p");
      vazio.textContent = "Não há compra antiga esperando conciliação.";
      lista.append(vazio);
      return;
    }
    resultado.pedidos.forEach((pedido) => {
      const linha = document.createElement("article");
      linha.className = "config-linha";
      const texto = document.createElement("p");
      texto.textContent = `${pedido.titulo} · ${pedido.email} · ${pedido.txid}`;
      const confirma = document.createElement("label");
      confirma.className = "marca-destaque";
      const caixa = document.createElement("input");
      caixa.type = "checkbox";
      confirma.append(caixa, document.createTextNode("Confirmo que esta compra antiga foi paga"));
      const botao = document.createElement("button");
      botao.className = "botao";
      botao.type = "button";
      botao.textContent = "Conciliar";
      botao.addEventListener("click", async () => {
        botao.disabled = true;
        const gravado = await loja.conciliarPedido(pedido.txid, caixa.checked);
        botao.disabled = false;
        aviso(status, gravado.mensagem || (gravado.ok ? "Compra antiga conciliada." : "Não foi possível conciliar."), Boolean(gravado.ok));
        if (gravado.ok) pintarConciliacao();
      });
      linha.append(texto, confirma, botao);
      lista.append(linha);
    });
  }

  document.querySelector("#encerrar-conciliacao")?.addEventListener("click", async () => {
    if (dados.papel !== "owner" || !loja.encerrarConciliacao) return;
    const status = document.querySelector("#conciliacao-aviso");
    const gravado = await loja.encerrarConciliacao();
    aviso(status, gravado.mensagem || (gravado.ok ? "Exceção encerrada." : "Não foi possível encerrar."), Boolean(gravado.ok));
  });


  function pintarRelatorio() {
    const caixa = document.querySelector("#indicadores-relatorio");
    const tabela = document.querySelector("#tabela-relatorio");
    const exportar = document.querySelector("#exportar-relatorio");
    if (!caixa || !tabela) return;
    const leitura = leituraAdministrativa(memoria.nivel, dados?.papel);
    if (leitura !== "ok") {
      caixa.replaceChildren(avisoDeSessao(leitura));
      tabela.replaceChildren();
      if (exportar) exportar.hidden = true;
      return;
    }
    const intervalo = periodoAtual("relatorio", "periodoRelatorio");
    const pedidosPeriodo = pedidosDoPeriodo(memoria.pedidos, intervalo.inicio, intervalo.fim);
    const indicadores = indicadoresGerenciais(pedidosPeriodo);
    const financeiro = podeFinanceiro(dados);
    const contasPeriodo = [...(memoria.contasExtra?.values() || [])].filter((conta) => conta.criado_em && noPeriodoConta(conta.criado_em, intervalo));
    caixa.replaceChildren(
      indicador("Pedidos pagos", String(indicadores.pagos), "Um código com várias atividades conta uma venda."),
      indicador("Materiais pagos", String(indicadores.unidades), "Cada material pago conta uma unidade."),
      indicador("Ticket médio", !financeiro ? "Restrito" : (indicadores.ticket == null ? indisponivel() : moeda.format(indicadores.ticket)), ""),
      indicador("Receita bruta", financeiro ? moeda.format(indicadores.bruto) : "Restrito", ""),
      indicador("Pedidos cancelados", String(indicadores.cancelados), ""),
      indicador("Pedidos estornados", String(indicadores.estornados), ""),
      indicador("Novos clientes", memoria.contasExtra ? String(contasPeriodo.length) : indisponivel(), "Só conta quando a data de cadastro vem na consulta autorizada."),
    );
    const situacao = document.querySelector("#relatorio-situacao");
    if (situacao) {
      barrasSimples(situacao, [
        ["Pagos", indicadores.pagos],
        ["Aguardando", indicadores.aguardando],
        ["Cancelados", indicadores.cancelados],
        ["Estornados", indicadores.estornados],
      ], (valor) => String(valor));
    }
    const categoria = document.querySelector("#relatorio-categoria");
    if (categoria) {
      const porCategoria = new Map();
      pedidosPeriodo.filter((pedido) => pedido.status === "pago").forEach((pedido) => {
        const atividade = memoria.atividades.find((item) => item.id === pedido.atividade_id);
        const nome = atividade ? (categoriaDe(atividade) || "Sem categoria") : "Sem categoria";
        porCategoria.set(nome, (porCategoria.get(nome) || 0) + 1);
      });
      if (![...porCategoria.keys()].some((nome) => nome !== "Sem categoria")) {
        categoria.replaceChildren(vazio("Não disponível", "A categoria só aparece quando a atividade traz essa informação."));
      } else {
        barrasSimples(categoria, [...porCategoria.entries()].sort((a, b) => b[1] - a[1]), (valor) => String(valor));
      }
    }
    const novos = document.querySelector("#relatorio-clientes");
    if (novos) {
      if (!memoria.contasExtra || ![...memoria.contasExtra.values()].some((conta) => conta.criado_em)) {
        novos.replaceChildren(vazio("Não disponível", "A data de cadastro não veio na consulta atual."));
      } else {
        const mapa = new Map();
        contasPeriodo.forEach((conta) => {
          const dia = diaLocal(conta.criado_em);
          mapa.set(dia, (mapa.get(dia) || 0) + 1);
        });
        barrasSimples(novos, [...mapa.entries()].sort((a, b) => a[0].localeCompare(b[0])), (valor) => String(valor));
      }
    }
    const ranking = new Map();
    pedidosPeriodo.filter((pedido) => pedido.status === "pago").forEach((pedido) => {
      const atual = ranking.get(pedido.titulo) || { titulo: pedido.titulo, quantidade: 0, bruto: 0 };
      atual.quantidade += 1;
      atual.bruto += Number(pedido.valor) || 0;
      ranking.set(pedido.titulo, atual);
    });
    const linhas = [...ranking.values()].sort((a, b) => b.quantidade - a.quantidade);
    tabela.replaceChildren(linhas.length
      ? montarTabela(
        ["Atividade", "Unidades", "Receita bruta"],
        linhas.map((item) => ({
          tr: document.createElement("tr"),
          celulas: [
            celula("Atividade", item.titulo),
            celula("Unidades", String(item.quantidade), "numero"),
            celula("Receita bruta", financeiro ? moeda.format(item.bruto) : "Restrito", "numero"),
          ],
        })),
      )
      : vazio("Nenhuma venda paga neste período."));
    if (exportar) exportar.hidden = !financeiro;
  }

  function pintarTudo() {
    pintarVisao();
    pintarAtividades();
    pintarArquivos();
    pintarPedidos();
    pintarFinanceiro();
    pintarClientes();
    pintarRelatorio();
    pintarEquipe();
    carregarSuporte();
    completarContas();
  }

  document.querySelectorAll("#abas-atividades [data-situacao]").forEach((botao) => {
    botao.addEventListener("click", () => {
      situacaoAtividade = botao.dataset.situacao || "publicadas";
      document.querySelectorAll("#abas-atividades [data-situacao]").forEach((item) => {
        const escolhido = item === botao;
        item.className = escolhido ? "botao" : "botao botao-secundario";
        item.setAttribute("aria-selected", String(escolhido));
      });
      pintarAtividades();
    });
  });

  document.querySelector("#filtro-categoria-lista")?.addEventListener("change", pintarAtividades);
  document.querySelector("#ordem-atividade")?.addEventListener("change", pintarAtividades);
  document.querySelector("#limpar-filtros-pedido")?.addEventListener("click", () => {
    ["#busca-pedido", "#pedidos-status", "#pedidos-inicio", "#pedidos-fim"].forEach((seletor) => {
      const campo = document.querySelector(seletor);
      if (campo) campo.value = "";
    });
    pintarPedidos();
  });
  function sincronizarAtalho(seletor, valor) {
    const campo = document.querySelector(seletor);
    if (campo && valor) campo.value = valor;
  }
  document.querySelector("#visao-atalho")?.addEventListener("change", (evento) => {
    const valor = evento.target.value;
    if (valor === "personalizado") {
      document.querySelector("#periodo-visao")?.classList.remove("periodo-aberto");
      document.querySelector("#visao-inicio")?.focus();
      return;
    }
    document.querySelector(`[data-periodo-visao="${valor}"]`)?.click();
  });
  document.querySelector("#relatorio-atalho")?.addEventListener("change", (evento) => {
    const valor = evento.target.value;
    if (valor === "personalizado") {
      document.querySelector("#relatorio-inicio")?.focus();
      return;
    }
    document.querySelector(`[data-periodo-relatorio="${valor}"]`)?.click();
  });
  document.querySelector("#financeiro-atalho")?.addEventListener("change", (evento) => {
    const valor = evento.target.value;
    if (valor === "personalizado") {
      document.querySelector("#financeiro-inicio")?.focus();
      return;
    }
    document.querySelector(`[data-periodo-financeiro="${valor}"]`)?.click();
  });
  document.querySelectorAll("[data-periodo-visao]").forEach((botao) => {
    botao.addEventListener("click", () => {
      memoria.periodoVisao = botao.dataset.periodoVisao;
      const inicio = document.querySelector("#visao-inicio");
      const fim = document.querySelector("#visao-fim");
      if (inicio) inicio.value = "";
      if (fim) fim.value = "";
      document.querySelectorAll("[data-periodo-visao]").forEach((item) => item.setAttribute("aria-pressed", String(item === botao)));
      sincronizarAtalho("#visao-atalho", botao.dataset.periodoVisao);
      const notaPeriodo = document.querySelector("#nota-periodo-visao");
      if (notaPeriodo) {
        notaPeriodo.hidden = botao.dataset.periodoVisao !== "tudo";
        notaPeriodo.textContent = "Todo o período não usa os campos de data como filtro.";
      }
      document.querySelector("#periodo-visao")?.classList.toggle("periodo-aberto", botao.dataset.periodoVisao === "tudo");
      pintarVisao();
    });
  });
  ["#visao-inicio", "#visao-fim"].forEach((seletor) => {
    document.querySelector(seletor)?.addEventListener("change", () => {
      const notaPeriodo = document.querySelector("#nota-periodo-visao");
      if (notaPeriodo) notaPeriodo.hidden = true;
      document.querySelector("#periodo-visao")?.classList.remove("periodo-aberto");
      pintarVisao();
    });
  });
  document.querySelectorAll("[data-periodo-relatorio]").forEach((botao) => {
    botao.addEventListener("click", () => {
      memoria.periodoRelatorio = botao.dataset.periodoRelatorio;
      const inicio = document.querySelector("#relatorio-inicio");
      const fim = document.querySelector("#relatorio-fim");
      if (inicio) inicio.value = "";
      if (fim) fim.value = "";
      document.querySelectorAll("[data-periodo-relatorio]").forEach((item) => item.setAttribute("aria-pressed", String(item === botao)));
      sincronizarAtalho("#relatorio-atalho", botao.dataset.periodoRelatorio);
      pintarRelatorio();
    });
  });
  ["#relatorio-inicio", "#relatorio-fim"].forEach((seletor) => {
    document.querySelector(seletor)?.addEventListener("change", pintarRelatorio);
  });
  document.querySelector("#exportar-relatorio")?.addEventListener("click", () => {
    if (!podeFinanceiro(dados)) return;
    const intervalo = periodoAtual("relatorio", "periodoRelatorio");
    const pagos = agruparPedidos(pedidosDoPeriodo(memoria.pedidos, intervalo.inicio, intervalo.fim).filter((pedido) => pedido.status === "pago"));
    const linhas = [["Data", "Pedido", "Valor bruto", "Status"]];
    pagos.forEach((grupo) => {
      linhas.push([quando.format(new Date(grupo.criado_em)), grupo.txid, moeda.format(grupo.valor), "Pago"]);
    });
    const texto = linhas.map((colunas) => colunas.map(celulaCsv).join(";")).join("\n");
    const blob = new Blob([`\uFEFF${texto}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "relatorio-inclusao.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    aviso(document.querySelector("#relatorio-aviso"), "Relatório exportado.", true);
  });

  document.querySelector("#busca-atividade")?.addEventListener("input", pintarAtividades);
  document.addEventListener("click", fecharMenus);
  document.querySelector("#busca-cliente")?.addEventListener("input", () => {
    memoria.paginaClientes = 0;
    pintarClientes();
  });
  document.querySelector("#filtro-cliente")?.addEventListener("change", () => {
    memoria.paginaClientes = 0;
    pintarClientes();
  });
  document.querySelector("#ordem-cliente")?.addEventListener("change", () => {
    memoria.paginaClientes = 0;
    pintarClientes();
  });
  document.querySelectorAll("[data-periodo-financeiro]").forEach((botao) => {
    botao.addEventListener("click", () => {
      memoria.periodoFinanceiro = botao.dataset.periodoFinanceiro;
      const inicio = document.querySelector("#financeiro-inicio");
      const fim = document.querySelector("#financeiro-fim");
      if (inicio) inicio.value = "";
      if (fim) fim.value = "";
      document.querySelectorAll("[data-periodo-financeiro]").forEach((item) => item.setAttribute("aria-pressed", String(item === botao)));
      sincronizarAtalho("#financeiro-atalho", botao.dataset.periodoFinanceiro);
      pintarFinanceiro();
    });
  });
  async function completarContas() {
    const nivel = loja.nivelAcesso ? await loja.nivelAcesso() : null;
    if (nivel?.ok && memoria.nivel?.atual !== nivel.atual) {
      memoria.nivel = nivel;
      pintarVisao();
      pintarPedidos();
      pintarFinanceiro();
    } else if (nivel?.ok) {
      memoria.nivel = nivel;
    }
    const leituraContas = leituraAdministrativa(memoria.nivel, dados?.papel);
    memoria.consultaContas = leituraContas === "permissao" ? "parcial" : leituraContas === "erro" ? "erro" : "ok";
    memoria.avisoContas = avisoListaContas(nivel || memoria.nivel);
    if (!loja.listarContas) {
      pintarClientes();
      return;
    }
    const resultado = await loja.listarContas();
    if (!resultado.ok) {
      if (leituraContas !== "ok") memoria.consultaContas = "parcial";
      else if (!memoria.contas.length) memoria.consultaContas = "erro";
      pintarClientes();
      return;
    }
    memoria.consultaContas = leituraContas === "ok" ? "ok" : "parcial";
    memoria.avisoContas = "";
    memoria.contasExtra = new Map(resultado.contas.map((conta) => [conta.id, conta]));
    if (resultado.contas.length > memoria.contas.length) {
      memoria.contas = resultado.contas.map((conta) => ({
        id: conta.id,
        nome: conta.nome,
        email: conta.email,
        papel: conta.papel,
        acesso_financeiro: conta.acesso_financeiro,
      }));
    }
    pintarClientes();
  }
  let suporteItens = [];
  let suporteAberto = "";

  function solicitacaoAberta() {
    return suporteItens.find((item) => item.id === suporteAberto) || null;
  }

  function valorDoChamado(item) {
    if (!item.txid) return "";
    const cobranca = memoria.cobrancas.find((registro) => registro.txid === item.txid);
    if (cobranca?.valor_bruto != null) return moeda.format(Number(cobranca.valor_bruto));
    const soma = memoria.pedidos
      .filter((pedido) => pedido.txid === item.txid)
      .reduce((total, pedido) => total + (Number(pedido.valor) || 0), 0);
    return soma ? moeda.format(soma) : "";
  }

  function mostrarResposta(item, modo) {
    const formulario = document.querySelector("#suporte-resposta");
    if (!formulario) return;
    suporteAberto = item?.id || "";
    formulario.hidden = !item;
    if (!item) return;
    const titulo = [protocoloVisivel(item), item.nome || item.email].filter(Boolean).join(" · ");
    document.querySelector("#suporte-resposta-titulo").textContent = titulo || "Chamado";
    const historico = document.querySelector("#suporte-historico");
    if (historico) preencherHistorico(historico, item);
    const campo = document.querySelector("#suporte-resposta-texto");
    if (modo !== "atualizar") campo.value = "";
    if (modo === "resposta") campo.focus();
    else if (modo !== "atualizar") formulario.scrollIntoView({ block: "nearest" });
  }

  function pintarSuporte() {
    const destino = document.querySelector("#lista-suporte");
    const indicadores = document.querySelector("#indicadores-suporte");
    if (indicadores) {
      if (!Array.isArray(suporteItens)) indicadores.replaceChildren();
      else {
        indicadores.replaceChildren(
          indicador("Chamados abertos", String(suporteItens.filter((item) => item.status === "aberto").length), ""),
          indicador("Em atendimento", String(suporteItens.filter((item) => item.status === "atendimento").length), ""),
          indicador("Resolvidos", String(suporteItens.filter((item) => item.status === "resolvido").length), ""),
        );
      }
    }
    if (!destino) return;
    const busca = document.querySelector("#busca-suporte")?.value.trim().toLowerCase() || "";
    const situacao = document.querySelector("#filtro-suporte")?.value || "";
    const visiveis = suporteItens.filter((item) => {
      const texto = [item.nome, item.email, rotuloAssunto(item.assunto), protocoloVisivel(item), item.txid, item.status]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (busca && !texto.includes(busca)) return false;
      if (situacao === "aguardando") return aguardaResposta(item);
      if (situacao) return item.status === situacao;
      return true;
    });
    if (!visiveis.length) {
      destino.replaceChildren(vazio(
        suporteItens.length ? "Nenhuma solicitação com esse filtro." : "Nenhuma solicitação aberta.",
        suporteItens.length ? "Limpe a busca para ver os outros chamados." : "Quando um cliente pedir ajuda, ela aparece aqui.",
      ));
      return;
    }
    const grade = document.createElement("div");
    grade.className = "lista-suporte";
    visiveis.forEach((item) => {
      grade.append(criarCartaoSuporte(item, {
        valor: valorDoChamado(item),
        criarBotao: botaoAcao,
        aoVer: (item) => mostrarResposta(item, "conversa"),
        aoResponder: (item) => mostrarResposta(item, "resposta"),
        aoSituacao: (item, status) => mudarSuporte(item, status),
      }));
    });
    destino.replaceChildren(grade);
  }

  async function mudarSuporte(item, status) {
    const gravado = await loja.atualizarSolicitacao(item.id, status, "");
    aviso(document.querySelector("#suporte-aviso"), gravado.ok ? "Situação atualizada. Nenhuma cobrança foi alterada." : gravado.mensagem, Boolean(gravado.ok));
    if (gravado.ok) carregarSuporte();
  }

  async function carregarSuporte() {
    const destino = document.querySelector("#lista-suporte");
    if (!destino) return;
    if (!loja.listarSolicitacoes) {
      chamadosDaVisao = null;
      destino.replaceChildren(vazio("A central de ajuda ainda não está ligada.", "As mensagens aparecem aqui quando a conta administrativa está autorizada."));
      pintarVisao();
      return;
    }
    const resultado = await loja.listarSolicitacoes();
    if (!resultado.ok) {
      suporteItens = [];
      chamadosDaVisao = null;
      destino.replaceChildren(vazio(
        resultado.ausente ? "A central de ajuda ainda não está instalada no banco." : "Não foi possível ler as solicitações.",
        resultado.ausente ? "Nenhuma mensagem foi gravada." : resultado.mensagem,
      ));
      pintarVisao();
      return;
    }
    suporteItens = resultado.solicitacoes;
    chamadosDaVisao = chamadosPendentes(suporteItens);
    const aberto = solicitacaoAberta();
    if (suporteAberto && !aberto) mostrarResposta(null);
    else if (aberto) mostrarResposta(aberto, "atualizar");
    pintarSuporte();
    pintarVisao();
  }
  document.querySelector("#busca-suporte")?.addEventListener("input", pintarSuporte);
  document.querySelector("#filtro-suporte")?.addEventListener("change", pintarSuporte);
  document.querySelector("#suporte-resposta-fechar")?.addEventListener("click", () => mostrarResposta(null));
  document.querySelector("#ver-todos-pedidos")?.addEventListener("click", () => irParaSecao("pedidos"));
  document.querySelector("#suporte-resposta")?.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const item = solicitacaoAberta();
    const formulario = evento.currentTarget;
    const texto = document.querySelector("#suporte-resposta-texto").value.trim();
    if (!item || formulario.dataset.enviando === "1") return;
    if (texto.length < 2) {
      aviso(document.querySelector("#suporte-aviso"), "Escreva a resposta para o cliente.");
      return;
    }
    formulario.dataset.enviando = "1";
    const status = item.status === "aberto" ? "atendimento" : item.status;
    const gravado = await loja.atualizarSolicitacao(item.id, status, texto);
    delete formulario.dataset.enviando;
    aviso(
      document.querySelector("#suporte-aviso"),
      gravado.ok ? "Resposta registrada. Nenhuma cobrança foi alterada." : gravado.mensagem,
      Boolean(gravado.ok),
    );
    if (gravado.ok) carregarSuporte();
  });
  async function restaurarPdf(atividade) {
    if (!loja.restaurarPdf || !atividade.pdfAnterior || atividade.pdfAnterior === atividade.arquivo) return;
    if (!window.confirm("Voltar ao PDF anterior? O arquivo novo permanece guardado, mas os downloads passam a usar o anterior.")) return;
    if (!travaPdf.entrar()) return;
    const status = document.querySelector("#arquivos-status");
    try {
      const resultado = await loja.restaurarPdf(atividade.id, atividade.arquivo, atividade.pdfAnterior);
      aviso(status, resultado.mensagem, Boolean(resultado.ok));
      if (!resultado.ok) return;
      const deixado = atividade.arquivo;
      atividade.arquivo = resultado.arquivo || atividade.pdfAnterior;
      atividade.arquivo_anterior = deixado;
      atividade.pdfAnterior = deixado;
      pintarArquivos();
    } finally {
      travaPdf.sair();
    }
  }

  const entradaPdf = document.querySelector("#pdf-troca-arquivo");
  entradaPdf?.addEventListener("change", async () => {
    const arquivo = entradaPdf.files?.[0];
    const nome = document.querySelector("#pdf-troca-nome");
    const confirmar = document.querySelector("#pdf-troca-confirmar");
    if (!arquivo) {
      nome.textContent = "Nenhum arquivo escolhido.";
      confirmar.disabled = true;
      return;
    }
    const bytes = new Uint8Array(await arquivo.slice(0, 5).arrayBuffer());
    const validacao = validarPdf({ nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, bytes });
    nome.textContent = validacao.ok
      ? `${arquivo.name} · ${formatarTamanho(arquivo.size)}`
      : validacao.mensagem;
    confirmar.disabled = !validacao.ok;
  });
  document.querySelector("#pdf-troca-cancelar")?.addEventListener("click", () => {
    pdfAlvo = null;
    document.querySelector("#pdf-troca").close();
  });
  document.querySelector("#pdf-troca-confirmar")?.addEventListener("click", async () => {
    const atividade = pdfAlvo;
    const arquivo = entradaPdf.files?.[0];
    if (!atividade || !arquivo || !loja.substituirPdf) return;
    if (!travaPdf.entrar()) return;
    const confirmar = document.querySelector("#pdf-troca-confirmar");
    confirmar.disabled = true;
    const nome = atividade.arquivo || "";
    try {
      const bytes = new Uint8Array(await arquivo.slice(0, 5).arrayBuffer());
      const validacao = validarPdf({ nome: arquivo.name, tipo: arquivo.type, tamanho: arquivo.size, bytes });
      if (!validacao.ok) {
        aviso(document.querySelector("#arquivos-status"), validacao.mensagem);
        confirmar.disabled = false;
        return;
      }
      const resultado = await loja.substituirPdf(atividade.id, arquivo, nome);
      if (!resultado.ok) {
        aviso(document.querySelector("#arquivos-status"), resultado.mensagem);
        confirmar.disabled = false;
        return;
      }
      if (resultado.anterior) {
        atividade.arquivo_anterior = resultado.anterior;
        atividade.pdfAnterior = resultado.anterior;
      }
      atividade.arquivo = resultado.arquivo || nome;
      atividade.pdfInfo = { ok: true, pdf: { nome: atividade.arquivo, atualizado: new Date().toISOString() } };
      pdfAlvo = null;
      document.querySelector("#pdf-troca").close();
      aviso(document.querySelector("#arquivos-status"), resultado.mensagem || "PDF substituído. O arquivo anterior continua guardado.", true);
      pintarArquivos();
    } finally {
      travaPdf.sair();
    }
  });
  ["#busca-pedido", "#pedidos-status", "#pedidos-inicio", "#pedidos-fim"].forEach((seletor) => {
    document.querySelector(seletor).addEventListener("input", pintarPedidos);
    document.querySelector(seletor).addEventListener("change", pintarPedidos);
  });
  ["#financeiro-inicio", "#financeiro-fim"].forEach((seletor) => {
    document.querySelector(seletor).addEventListener("input", pintarFinanceiro);
    document.querySelector(seletor).addEventListener("change", pintarFinanceiro);
  });
  document.querySelectorAll("[data-periodo]").forEach((botao) => {
    botao.addEventListener("click", () => {
      memoria.periodo = botao.dataset.periodo;
      document.querySelectorAll("[data-periodo]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === botao));
      });
      pintarFinanceiro();
    });
  });
  document.querySelector("#exportar-csv").addEventListener("click", () => {
    if (!podeFinanceiro(dados)) return;
    const { inicio, fim } = intervalosFinanceiro();
    const pagos = agruparPedidos(memoria.pedidos.filter((pedido) => pedido.status === "pago" && dentroDoIntervalo(pedido.criado_em, inicio, fim)));
    const caixaExportada = fecharCaixa(pagos, memoria.cobrancas, memoria.cobrancasDisponiveis);
    const linhas = [["Data", "Pedido", "Cliente", "E-mail", "Valor bruto", "Taxa Asaas", "Valor líquido", "Status", "Asaas"]];
    caixaExportada.linhas.forEach((linha) => {
      const [taxa, liquido] = linhaExportada(linha, (valor) => moeda.format(valor));
      linhas.push([
        quando.format(new Date(linha.grupo.criado_em)),
        linha.grupo.txid,
        nomeCliente(linha.grupo),
        linha.grupo.perfis?.email || "",
        moeda.format(linha.grupo.valor),
        taxa,
        liquido,
        "Pago",
        linha.asaas,
      ]);
    });
    const texto = linhas.map((colunas) => colunas.map(celulaCsv).join(";")).join("\n");
    const blob = new Blob([`\uFEFF${texto}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "financeiro-inclusao.csv";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  });

  document.addEventListener("atividade-salva", (evento) => {
    const salva = evento.detail;
    if (!salva?.id) {
      pintarAtividades();
      return;
    }
    const atual = porId.get(salva.id) || {};
    const junta = { ...atual, ...salva, foraDoBanco: false };
    porId.set(salva.id, junta);
    const indice = memoria.atividades.findIndex((item) => item.id === salva.id);
    if (indice >= 0) memoria.atividades[indice] = junta;
    else memoria.atividades.push(junta);
    memoria.atividades.sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
    pintarAtividades();
    pintarArquivos();
  });

  prepararCadastro(loja, new Set(memoria.atividades.map((item) => item.id)), (criada) => {
    document.dispatchEvent(new CustomEvent("atividade-salva", { detail: criada }));
  });
  memoria.nivel = loja.nivelAcesso ? await loja.nivelAcesso() : { ok: false };
  const leituraInicial = leituraAdministrativa(memoria.nivel, dados?.papel);
  memoria.consultaContas = leituraInicial === "ok" ? "ok" : leituraInicial === "erro" ? "erro" : "parcial";
  memoria.avisoContas = avisoListaContas(memoria.nivel);
  pintarTudo();
  status.classList.remove("aviso-carregando");
  if (status.textContent === "Carregando o painel.") aviso(status, "");
}
