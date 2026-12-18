import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decidirFicha, idPedido, respostaAindaVale } from "../js/ficha-atividade.js";

const arquivo = (nome) => readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");
const html = arquivo("atividade.html");
const script = arquivo("js/atividade.js");

const ate20 = {
  id: "adicao",
  titulo: "Situações-Problema de Adição com Apoio Visual — Resultados até 20",
  preco: 9.9,
  resumo: "Até 20",
};
const ate50 = {
  id: "adicao-50",
  titulo: "Situações-Problema de Adição com Apoio Visual — Resultados até 50",
  preco: 9.9,
  resumo: "Até 50",
  explicacao: "Cálculos até 50.",
  capa: "capas/adicao-50.png",
};

assert.equal(idPedido("adicao-50"), "adicao-50");
assert.equal(idPedido("adicao"), "adicao");
assert.equal(idPedido(""), "");
assert.equal(idPedido(null), "");
assert.equal(idPedido("../adicao"), "");

assert.equal(respostaAindaVale(1, 1, "adicao-50", "adicao-50"), true);
assert.equal(respostaAindaVale(1, 2, "adicao-50", "adicao-50"), false);
assert.equal(respostaAindaVale(1, 1, "adicao-50", "adicao"), false);

const pronta = decidirFicha({ id: "adicao-50", remota: ate50, autoridade: true });
assert.equal(pronta.estado, "pronto");
assert.equal(pronta.atividade.id, "adicao-50");
assert.equal(pronta.atividade.titulo.includes("até 50"), true);
assert.equal(pronta.atividade.titulo.includes("até 20"), false);

const trocada = decidirFicha({ id: "adicao-50", remota: ate20, autoridade: true });
assert.equal(trocada.estado, "indisponivel");
assert.equal(trocada.atividade, undefined);

assert.equal(decidirFicha({ id: "adicao-50", remota: null, autoridade: true }).estado, "indisponivel");
assert.equal(decidirFicha({ id: "adicao-50", remota: { ...ate50, arquivada_em: "2026-12-01" }, autoridade: true }).estado, "indisponivel");
assert.equal(decidirFicha({ id: "adicao-50", remota: { ...ate50, arquivada_em: "2026-12-01" }, autoridade: false }).estado, "pronto");
assert.equal(decidirFicha({ id: "", remota: ate20, autoridade: true }).estado, "indisponivel");
assert.equal(decidirFicha({ id: "adicao-50", remota: ate50, autoridade: true, falhou: true }).estado, "erro");
assert.equal(decidirFicha({ id: "adicao-50", remota: ate20, autoridade: true, falhou: true }).estado, "erro");

assert.equal(html.includes("Resultados até 20"), false);
assert.equal(html.includes("capa-adicao.png"), false);
assert.equal(html.includes("R$ 10,00"), false);
assert.match(html, /id="ficha-corpo" hidden/);
assert.match(html, /id="ficha-espera"/);
assert.match(html, /Carregando a atividade/);
assert.match(html, /id="ficha-tentar"/);
assert.match(html, /Tentar de novo/);
assert.match(html, /id="ficha-fora"/);
assert.match(html, /Esta atividade não está à venda/);
assert.match(html, /Voltar às atividades/);
assert.match(html, /<h2 class="ficha-descricao" id="ficha-descricao-titulo">Descrição<\/h2>/);
assert.match(html, /id="comprar"[^>]*hidden/);
assert.match(html, /atividade\.js\?v=24/);
assert.match(html, /styles\.css\?v=129/);
assert.doesNotMatch(script, /fichaLocal/);
assert.doesNotMatch(script, /\|\| "adicao"/);
assert.match(script, /decidirFicha/);
assert.match(script, /respostaAindaVale/);
assert.match(script, /mostrarEstado\("espera"\)/);
assert.match(script, /atividade\.id !== idPedido/);

console.log("ok ficha da atividade");
