import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indicadoresGerenciais, intervaloDoPeriodo, pedidosDoPeriodo, seriePorDia } from "../js/conta/visao.js";

const pedidos = [
  { txid: "um", usuario_id: "a", valor: 4.9, status: "pago", criado_em: "2026-12-30T15:00:00Z", titulo: "Sílabas" },
  { txid: "um", usuario_id: "a", valor: 4.9, status: "pago", criado_em: "2026-12-30T15:00:00Z", titulo: "Células" },
  { txid: "dois", usuario_id: "b", valor: 9.9, status: "aguardando", criado_em: "2026-12-29T15:00:00Z", titulo: "Adição" },
  { txid: "tres", usuario_id: "c", valor: 5.9, status: "cancelado", criado_em: "2026-11-01T15:00:00Z", titulo: "Vogais" },
];

const indicadores = indicadoresGerenciais(pedidos);
assert.equal(indicadores.pagos, 1);
assert.equal(indicadores.unidades, 2);
assert.equal(indicadores.bruto, 9.8);
assert.equal(indicadores.ticket, 9.8);
assert.equal(indicadores.aguardando, 1);
assert.equal(indicadores.cancelados, 1);
assert.equal(indicadoresGerenciais([]).ticket, null);

const hoje = intervaloDoPeriodo("hoje", new Date("2026-12-30T18:00:00-03:00"));
assert.deepEqual(hoje, { inicio: "2026-12-30", fim: "2026-12-30" });
assert.equal(pedidosDoPeriodo(pedidos, hoje.inicio, hoje.fim).length, 2);
assert.deepEqual(seriePorDia(pedidos, "vendas"), [["2026-12-30", 1]]);

const pagina = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");
const admin = readFileSync(new URL("../js/conta/admin.js", import.meta.url), "utf8");
assert.match(pagina, /menu-grupo">Gerenciamento/);
assert.match(pagina, /data-secao="relatorios"/);
assert.match(pagina, /id="limpar-filtros-pedido"/);
assert.match(pagina, /data-ano-atual/);
assert.match(admin, /tabela-pedidos/);
assert.match(admin, /"Origem"/);
assert.match(admin, /podeFinanceiro\(dados\)/);
assert.match(pagina, /data-periodo-financeiro="tudo"/);
assert.match(pagina, /id="matriz-permissoes"/);
assert.match(pagina, /Preferências do painel/);
assert.doesNotMatch(admin, /Voltar à visão geral/);
assert.doesNotMatch(pagina, /confirmação automática/);

console.log("ok evolução do painel");
