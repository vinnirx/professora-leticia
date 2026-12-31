const ROTULOS = {
  visao: "Visão geral", atividades: "Atividades", arquivos: "Arquivos PDF", pedidos: "Pedidos",
  financeiro: "Financeiro", clientes: "Clientes", relatorios: "Relatórios", suporte: "Suporte",
  equipe: "Equipe e permissões", configuracoes: "Configurações",
};

function indicador(rotulo, valor) {
  return `<article class="indicador"><span class="indicador-marca" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 18.5V5.5M4 18.5h16"/><path d="m7 14 3.2-4 3 2.2 4.3-6"/></svg></span><span>${rotulo}</span><strong>${valor}</strong></article>`;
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

function linha(destino, pontos, cor) {
  const w = 320, h = 140, p = 16;
  const maior = Math.max(...pontos.map((item) => item[1]), 1);
  const coords = pontos.map((item, i) => {
    const x = p + (i * (w - p * 2)) / Math.max(pontos.length - 1, 1);
    const y = h - p - (item[1] / maior) * (h - p * 2);
    return `${x},${y}`;
  }).join(" ");
  destino.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico de exemplo"><polyline fill="none" stroke="${cor}" stroke-width="3" points="${coords}"></polyline></svg>`;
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

linha(document.querySelector("#grafico-faturamento-previa"), [["01/12", 12], ["08/12", 18], ["15/12", 9], ["22/12", 24], ["29/12", 16]], "#E58D78");
linha(document.querySelector("#grafico-vendas-previa"), [["01/12", 2], ["08/12", 3], ["15/12", 1], ["22/12", 4], ["29/12", 2]], "#789CB8");
rosca(document.querySelector("#grafico-rosca-previa"), [["Pagos", 12, "#85A567"], ["Aguardando", 3, "#E3BB64"], ["Cancelados", 2, "#789CB8"]]);
barras(document.querySelector("#grafico-ranking-previa"), [["Material A de exemplo", 5], ["Material B de exemplo", 4], ["Material C de exemplo", 3]]);
linha(document.querySelector("#grafico-clientes-previa"), [["01/12", 1], ["08/12", 0], ["15/12", 2], ["22/12", 1], ["29/12", 1]], "#85A567");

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
linha(document.querySelector("#grafico-financeiro-previa"), [["01/12", 12], ["08/12", 18], ["15/12", 9], ["22/12", 24]], "#E58D78");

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
document.querySelector("#lista-suporte-previa").innerHTML = `
  <article class="cartao-suporte">
    <div class="cartao-suporte-topo"><strong>EXEMPLO-SUP-01</strong><span class="etiqueta etiqueta-espera">Aberto</span></div>
    <dl class="cartao-suporte-dados"><div><dt>Cliente</dt><dd>Cliente de exemplo</dd></div><div><dt>Assunto</dt><dd>Dúvida fictícia</dd></div><div><dt>Pedido</dt><dd>EXEMPLO-01</dd></div></dl>
    <div class="acoes"><button class="botao botao-secundario" type="button">Ver conversa</button><button class="botao" type="button">Responder</button></div>
  </article>`;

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
  const recolhido = document.body.classList.toggle("menu-recolhido");
  evento.currentTarget.setAttribute("aria-pressed", String(recolhido));
  evento.currentTarget.textContent = recolhido ? "Expandir menu" : "Recolher menu";
});
