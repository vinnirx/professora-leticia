import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detalheFormatoPaginas, materiaisDaBiblioteca } from "../js/conta/biblioteca.js";

const html = readFileSync(new URL("../minha-conta/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/conta.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../js/conta/minhas.js", import.meta.url), "utf8");
const painel = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");
const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
const versao = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));

assert.equal(versao.versao, "3.2.1");
assert.match(changelog, /3\.2\.1/);
assert.match(changelog, /versão oficial publicada continua sendo a `3\.2\.0`|produção permanece na `3\.2\.0`|A versão oficial publicada continua/);

assert.match(html, /botao-sair/);
assert.match(html, /id="sair"/);
assert.doesNotMatch(html, /id="sair"[^>]*>Sair<\/button>/);
assert.match(css, /\.botao-sair/);
assert.match(css, /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
assert.match(css, /@media \(min-width: 1600px\)/);
assert.match(css, /@media \(min-width: 1024px\)/);
assert.match(css, /@media \(min-width: 768px\)/);
assert.match(css, /object-fit: contain/);
assert.match(js, /disponivel-material/);
assert.match(js, /Baixar PDF/);
assert.match(js, /detalheFormatoPaginas/);
assert.doesNotMatch(js, /Arquivado/);
assert.match(js, /mensagem-equipe/);
assert.match(js, /permanece Resolvido/);
assert.match(html, /Falar com a Letícia/);
assert.match(html, /leticiapimenteldemacedo@/);
assert.doesNotMatch(painel, /botao-sair/);
assert.match(js, /#pedidos/);
assert.match(js, /#perfil/);
assert.match(js, /#ajuda/);
assert.match(js, /hashchange/);

assert.equal(detalheFormatoPaginas({ formato: "PDF", paginas: "2 páginas" }), "PDF · 2 páginas");
assert.equal(detalheFormatoPaginas({ formato: "PDF", paginas: "" }), "PDF");
assert.equal(detalheFormatoPaginas({ formato: "", paginas: "" }), "");

const biblioteca = materiaisDaBiblioteca(
  [{ atividade_id: "celulas", titulo: "Células", status: "pago", txid: "PED-1", criado_em: "2026-12-01T10:00:00Z" }],
  [{ id: "celulas", titulo: "Células", arquivo: "celulas.pdf", arquivada_em: "2026-11-01T00:00:00Z", informacoes: [] }],
);
assert.equal(biblioteca[0].arquivado, true);
assert.equal(biblioteca[0].download, true);

console.log("ok refinamento da área do cliente 3.2.1");
