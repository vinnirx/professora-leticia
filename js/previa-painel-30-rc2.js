const ROTULOS = {
  visao: "Visão geral", atividades: "Atividades", arquivos: "Arquivos PDF", pedidos: "Pedidos",
  financeiro: "Financeiro", clientes: "Clientes", relatorios: "Relatórios", suporte: "Suporte",
  equipe: "Equipe e permissões", configuracoes: "Configurações",
};

const ICONES = {
  "Receita bruta": '<path d="M4 18.5V5.5M4 18.5h16"/><path d="m7 14 3.2-4 3 2.2 4.3-6"/>',
  "Receita líquida": '<path d="M12 4.5v15"/><path d="M8.2 8.2c.6-1.4 2-2.2 3.8-2.2 2.2 0 3.8 1.2 3.8 3 0 4-7.6 2.2-7.6 6.2 0 1.8 1.7 3 3.9 3 1.8 0 3.2-.8 3.8-2.2"/>',
  "Valores recebidos": '<path d="M4.5 8.5h15v9h-15z"/><path d="M8 8.5V7a4 4 0 0 1 8 0v1.5"/>',
  "Pedidos pagos": '<path d="M5 12.5 9.2 16.5 19 7.5"/>',
  "Aguardando pagamento": '<path d="M12 7v5.2l3.2 2"/><path d="M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"/>',
  "Aguardando": '<path d="M12 7v5.2l3.2 2"/><path d="M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"/>',
  "Ticket médio": '<path d="M5 7.5h14v9H5z"/><path d="M8 12h8"/>',
  "Pedidos cancelados": '<path d="M7 7l10 10M17 7 7 17"/>',
  "Clientes de exemplo": '<path d="M9 8.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2"/><path d="M4.2 18.8c.5-2.5 2.4-3.9 4.8-3.9s4.3 1.4 4.8 3.9"/>',
  "Chamados pendentes": '<path d="M5 6.5h14v8.2H8.2L5 17.8V6.5Z"/>',
  "Chamados abertos": '<path d="M5 6.5h14v8.2H8.2L5 17.8V6.5Z"/>',
  "Em atendimento": '<path d="M12 7v5.2l3.2 2"/><path d="M12 20.2a8.2 8.2 0 1 0 0-16.4 8.2 8.2 0 0 0 0 16.4"/>',
  "Resolvidos": '<path d="M5 12.5 9.2 16.5 19 7.5"/>',
  "Taxas": '<path d="M6 8h12M6 12h12M6 16h8"/>',
  "Materiais pagos": '<path d="M7 3.5h7l4 4V20.5H7Z"/><path d="M14 3.5V7.5h4"/>',
};

const CHAMADOS = [
  { id: "EXEMPLO-SUP-01", cliente: "Cliente de exemplo", assunto: "Dúvida fictícia", pedido: "EXEMPLO-01", status: "aberto", rotulo: "Aberto" },
  { id: "EXEMPLO-SUP-02", cliente: "Cliente fictício", assunto: "Acesso de exemplo", pedido: "EXEMPLO-02", status: "atendimento", rotulo: "Em atendimento" },
];

function indicador(rotulo, valor) {
  const icone = ICONES[rotulo] || '<path d="M5 12h14"/>';
  return `<article class="indicador"><span class="indicador-marca" aria-hidden="true"><svg viewBox="0 0 24 24">${icone}</svg></span><span>${rotulo}</span><strong>${valor}</strong></article>`;
}

function tabela(colunas, linhas) {
  const cabeca = colunas.map((c) => `<th>${c}</th>`).join("");
  const corpo = linhas.map((linha) => `<tr>${linha.map((celula, i) => `<td data-rotulo="${colunas[i]}">${celula}</td>`).join("")}</tr>`).join("");
  return `<table class="tabela-admin tabela-pedidos"><thead><tr>${cabeca}</tr></thead><tbody>${corpo}</tbody></table>`;
}

function barras(destino, pontos, formato = (v) => String(v)) {
  const maior = Math.max(...pontos.map((p) => p[1]), 1);
  destino.innerHTML = `<div class="grafico-situacao-lista">${pontos.map(([r, v]) => `
    <div class="grafico-situacao-linha"><span>${r}</span><span class="grafico-situacao-trilho"><span class="grafico-situacao-barra" style="width:${Math.round((v / maior) * 100)}%"></span></span><strong>${formato(v)}</strong></div>`).join("")}</div>`;
}

function linha(destino, pontos, cor, unidade, formato = (v) => String(v)) {
  const w = 360, h = 168, esq = 46, dir = 12, topo = 12, base = 30;
  const maior = Math.max(...pontos.map((item) => item[1]), 1);
  const areaL = w - esq - dir;
  const areaA = h - topo - base;
  const coords = pontos.map((item, i) => {
    const x = esq + (i * areaL) / Math.max(pontos.length - 1, 1);
    const y = topo + areaA - (item[1] / maior) * areaA;
    return [x, y, item];
  });
  const refs = [0, maior / 2, maior].map((valor) => {
    const y = topo + areaA - (valor / maior) * areaA;
    return `<path class="grafico-linha-ref" d="M${esq} ${y} H${w - dir}"></path><text class="grafico-linha-rotulo" x="4" y="${y + 3}">${formato(valor)}</text>`;
  }).join("");
  const marcas = coords.map(([x, y, item], i) => {
    const valor = formato(item[1]);
    const unidadeTexto = Number(item[1]) === 1 && unidade.endsWith("s") ? unidade.slice(0, -1) : unidade;
    const texto = `${item[0]}: ${valor} ${unidadeTexto}`;
    const data = (i === 0 || i === coords.length - 1 || i === Math.floor((coords.length - 1) / 2))
      ? `<text class="grafico-linha-rotulo" x="${x}" y="${h - 8}" text-anchor="${i === 0 ? "start" : i === coords.length - 1 ? "end" : "middle"}">${item[0]}</text>`
      : "";
    return `<circle class="grafico-linha-ponto" cx="${x}" cy="${y}" r="4" fill="#B85A48" tabindex="0"><title>${texto}</title></circle>${data}`;
  }).join("");
  destino.innerHTML = `<div class="grafico-linha"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico fictício em ${unidade}"><path class="grafico-linha-eixo" d="M${esq} ${topo} V${topo + areaA} H${w - dir}"></path>${refs}<polyline fill="none" stroke="${cor}" stroke-width="2.5" points="${coords.map(([x, y]) => `${x},${y}`).join(" ")}"></polyline>${marcas}</svg><p class="grafico-linha-unidade">Unidade: ${unidade}</p><p class="grafico-linha-dica">Passe o cursor ou toque em um ponto para ver a data e o valor.</p></div>`;
  destino.querySelectorAll(".grafico-linha-ponto").forEach((ponto) => {
    const mostrarDica = () => {
      const dica = destino.querySelector(".grafico-linha-dica");
      if (dica) dica.textContent = ponto.querySelector("title")?.textContent || "";
    };
    ponto.addEventListener("mouseenter", mostrarDica);
    ponto.addEventListener("focus", mostrarDica);
  });
}

function rosca(destino, itens) {
  const total = itens.reduce((s, i) => s + i[1], 0) || 1;
  let acumulado = 0;
  const circulos = itens.map(([rotulo, qtd, cor]) => {
    const perc = (qtd / total) * 100;
    const el = `<circle cx="21" cy="21" r="15.5" fill="none" stroke="${cor}" stroke-width="6" stroke-dasharray="${perc} ${100 - perc}" stroke-dashoffset="${25 - acumulado}"></circle>`;
    acumulado += perc;
    return el;
  }).join("");
  destino.innerHTML = `<div class="grafico-rosca"><svg viewBox="0 0 42 42" role="img" aria-label="Distribuição fictícia"><circle cx="21" cy="21" r="15.5" fill="none" stroke="#EEF2F5" stroke-width="6"></circle>${circulos}</svg><ul class="grafico-legenda">${itens.map(([r, q, c]) => `<li><span><i class="grafico-ponto" style="background:${c}"></i>${r}</span><strong>${q}</strong></li>`).join("")}</ul></div>`;
}

function mostrar(nome) {
  document.querySelectorAll("[data-painel]").forEach((secao) => { secao.hidden = secao.dataset.painel !== nome; });
  document.querySelectorAll("[data-secao]").forEach((botao) => {
    if (botao.dataset.secao === nome) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });
  document.querySelector("#topbar-secao").textContent = ROTULOS[nome] || "Visão geral";
  document.body.classList.remove("menu-aberto");
}

function pintarSuporte() {
  const busca = document.querySelector("#busca-suporte-previa")?.value.trim().toLowerCase() || "";
  const situacao = document.querySelector("#filtro-suporte-previa")?.value || "";
  const visiveis = CHAMADOS.filter((item) => {
    const texto = `${item.id} ${item.cliente} ${item.assunto} ${item.pedido} ${item.rotulo}`.toLowerCase();
    if (busca && !texto.includes(busca)) return false;
    if (situacao && item.status !== situacao) return false;
    return true;
  });
  const lista = document.querySelector("#lista-suporte-previa");
  const vazio = document.querySelector("#vazio-suporte-previa");
  if (!visiveis.length) {
    lista.replaceChildren();
    vazio.hidden = false;
    return;
  }
  vazio.hidden = true;
  lista.innerHTML = visiveis.map((item) => `
    <article class="cartao-suporte">
      <div class="cartao-suporte-topo"><strong>${item.id}</strong><span class="etiqueta etiqueta-espera">${item.rotulo}</span></div>
      <dl class="cartao-suporte-dados"><div><dt>Cliente</dt><dd>${item.cliente}</dd></div><div><dt>Assunto</dt><dd>${item.assunto}</dd></div><div><dt>Pedido</dt><dd>${item.pedido}</dd></div></dl>
      <div class="acoes"><button class="botao botao-secundario" type="button">Ver conversa</button><button class="botao" type="button">Responder</button></div>
    </article>`).join("");
}

document.querySelector("#indicadores-previa").innerHTML = [
  indicador("Receita bruta", "R$ 128,40"),
  indicador("Pedidos pagos", "12"),
  indicador("Aguardando pagamento", "3"),
  indicador("Ticket médio", "R$ 10,70"),
].join("");
document.querySelector("#indicadores-previa-apoio").innerHTML = [
  indicador("Receita líquida", "Não disponível"),
  indicador("Pedidos cancelados", "2"),
  indicador("Clientes de exemplo", "8"),
  indicador("Chamados pendentes", "1"),
].join("");

linha(document.querySelector("#grafico-faturamento-previa"), [["01/12", 12], ["08/12", 18], ["15/12", 9], ["22/12", 24], ["29/12", 16]], "#E58D78", "reais", (v) => `R$ ${v}`);
linha(document.querySelector("#grafico-vendas-previa"), [["01/12", 2], ["08/12", 3], ["15/12", 1], ["22/12", 4], ["29/12", 2]], "#789CB8", "vendas");
rosca(document.querySelector("#grafico-rosca-previa"), [["Pagos", 12, "#85A567"], ["Aguardando", 3, "#E3BB64"], ["Cancelados", 2, "#789CB8"]]);
barras(document.querySelector("#grafico-ranking-previa"), [["Material A de exemplo", 5], ["Material B de exemplo", 4], ["Material C de exemplo", 3]]);
linha(document.querySelector("#grafico-clientes-previa"), [["01/12", 1], ["08/12", 0], ["15/12", 2], ["22/12", 1], ["29/12", 1]], "#85A567", "cadastros");

document.querySelector("#tabela-recentes-previa").innerHTML = tabela(
  ["Data", "Código", "Cliente", "Valor", "Situação"],
  [
    ["30/12/2026", "EXEMPLO-01", "Cliente de exemplo", "R$ 0,00", "<span class='etiqueta etiqueta-ok'>Pago</span>"],
    ["29/12/2026", "EXEMPLO-02", "Cliente fictício", "R$ 0,00", "<span class='etiqueta etiqueta-espera'>Aguardando</span>"],
  ],
);

document.querySelector("#lista-atividades-previa").innerHTML = [1, 2].map((n) => `
  <article class="cartao-atividade">
    <div class="miniatura-capa">Capa</div>
    <div class="dados-atividade"><h3>Atividade de exemplo ${n}</h3><p>Categoria de exemplo · R$ 0,00</p><p class="detalhe-atividade">1 venda paga · publicação 30/12/2026</p><span class="selo-publicacao etiqueta-ok">Publicada</span></div>
    <div class="acoes-atividade"><button class="botao botao-secundario" type="button">Editar</button><button class="botao-icone botao botao-secundario" type="button" aria-label="Mais ações">···</button></div>
  </article>`).join("");

document.querySelector("#lista-pdfs-previa").innerHTML = `
  <article class="cartao-pdf">
    <div class="icone-pdf">PDF</div>
    <div class="cartao-pdf-dados"><h3>Atividade de exemplo 1</h3><p class="cartao-pdf-arquivo">arquivo-exemplo.pdf</p><p class="cartao-pdf-meta">Tamanho Não disponível · páginas Não disponível · Versão atual</p></div>
    <div class="acoes-pdf"><button class="botao botao-secundario" type="button">Visualizar</button><button class="botao botao-secundario" type="button">Baixar</button><button class="botao botao-secundario" type="button">Substituir PDF</button></div>
  </article>`;

document.querySelector("#tabela-pedidos-previa").innerHTML = tabela(
  ["Data", "Pedido", "Cliente", "Valor", "Status", "Ações"],
  [
    ["30/12/2026", "EXEMPLO-01", "Cliente de exemplo<br><span class='email-quebra' title='cliente.exemplo@email.invalido'>cliente.exemplo@email.invalido</span>", "R$ 0,00", "<span class='etiqueta etiqueta-ok'>Pago</span>", "<button class='botao botao-secundario' type='button'>Ver</button>"],
    ["29/12/2026", "EXEMPLO-02", "Cliente fictício<br><span class='email-quebra' title='outro.exemplo@email.invalido'>outro.exemplo@email.invalido</span>", "R$ 0,00", "<span class='etiqueta etiqueta-espera'>Aguardando</span>", "<button class='botao botao-secundario' type='button'>Ver</button>"],
  ],
);

document.querySelector("#indicadores-financeiro-previa").innerHTML = [
  indicador("Receita bruta", "R$ 128,40"),
  indicador("Receita líquida", "Não disponível"),
  indicador("Valores recebidos", "R$ 128,40"),
  indicador("Taxas", "Não disponível"),
].join("");
linha(document.querySelector("#grafico-financeiro-previa"), [["01/12", 12], ["08/12", 18], ["15/12", 9], ["22/12", 24]], "#E58D78", "reais", (v) => `R$ ${v}`);

document.querySelector("#tabela-clientes-previa").innerHTML = tabela(
  ["Nome", "E-mail", "Cadastro", "Confirmação", "Pedidos", "Total gasto"],
  [["Cliente de exemplo", "<span class='email-quebra' title='cliente.exemplo@email.invalido'>cliente.exemplo@email.invalido</span>", "Não disponível", "<span class='etiqueta etiqueta-ok'>Confirmado</span>", "1", "R$ 0,00"]],
);

document.querySelector("#indicadores-relatorio-previa").innerHTML = [
  indicador("Pedidos pagos", "12"),
  indicador("Materiais pagos", "15"),
  indicador("Ticket médio", "R$ 10,70"),
  indicador("Aguardando", "3"),
].join("");
rosca(document.querySelector("#grafico-relatorio-previa"), [["Pagos", 12, "#85A567"], ["Aguardando", 3, "#E3BB64"], ["Cancelados", 2, "#789CB8"]]);
barras(document.querySelector("#grafico-categoria-previa"), [["Categoria A", 7], ["Categoria B", 5], ["Sem categoria", 3]]);

document.querySelector("#indicadores-suporte").innerHTML = [
  indicador("Chamados abertos", "1"),
  indicador("Em atendimento", "1"),
  indicador("Resolvidos", "4"),
].join("");
pintarSuporte();
document.querySelector("#busca-suporte-previa")?.addEventListener("input", pintarSuporte);
document.querySelector("#filtro-suporte-previa")?.addEventListener("change", pintarSuporte);

document.querySelector("#matriz-previa").innerHTML = tabela(
  ["Área", "Admin", "Financeiro", "Suporte"],
  [["Pedidos", "Sim", "Não", "Não"], ["Financeiro", "Sim", "Sim", "Não"], ["Suporte", "Sim", "Não", "Sim"]],
);
document.querySelector("#lista-equipe-previa").innerHTML = `
  <article class="item-equipe"><h3>Administradora de exemplo</h3><p>admin.exemplo@email.invalido</p><span class="etiqueta etiqueta-admin">Admin</span></article>
  <article class="item-equipe"><h3>Apoio de exemplo</h3><p>apoio.exemplo@email.invalido</p><span class="etiqueta etiqueta-neutro">Suporte</span></article>`;

document.querySelectorAll("[data-secao]").forEach((botao) => botao.addEventListener("click", () => mostrar(botao.dataset.secao)));
document.querySelectorAll("[data-ir]").forEach((botao) => botao.addEventListener("click", () => mostrar(botao.dataset.ir)));
document.querySelector("#abrir-menu")?.addEventListener("click", () => {
  const aberto = document.body.classList.toggle("menu-aberto");
  document.querySelector("#abrir-menu").setAttribute("aria-expanded", String(aberto));
});
document.querySelector("#recolher-menu")?.addEventListener("click", (evento) => {
  const botao = evento.currentTarget;
  const recolhido = document.body.classList.toggle("menu-recolhido");
  const rotulo = recolhido ? "Expandir menu" : "Recolher menu";
  botao.setAttribute("aria-pressed", String(recolhido));
  botao.setAttribute("aria-label", rotulo);
  botao.title = rotulo;
  const caminho = botao.querySelector("path");
  if (caminho) caminho.setAttribute("d", recolhido ? "M9 6.5 15 12 9 17.5" : "M15 6.5 9 12l6 5.5");
});
