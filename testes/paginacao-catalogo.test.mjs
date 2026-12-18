import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filtrarCatalogo, ordenarPorTitulo, paginaDoCatalogo } from "../js/vitrine.js";

const ler = (caminho) => readFileSync(new URL(caminho, import.meta.url), "utf8");
const html = ler("../atividades/index.html");
const catalogo = ler("../js/catalogo.js");
const css = ler("../css/styles.css");
const inicio = ler("../index.html");

const item = (id, titulo, extra = {}) => ({ id, titulo, area: "Matemática", temas: ["Números"], ...extra });

function catalogoDe(quantidade) {
  return Array.from({ length: quantidade }, (_, indice) => item(
    String(indice + 1),
    String.fromCharCode(90 - (indice % 26)) + String(indice).padStart(2, "0"),
  ));
}

function paginasDe(lista) {
  const ordenada = ordenarPorTitulo(filtrarCatalogo(lista));
  const primeira = paginaDoCatalogo(ordenada, 1);
  const juntas = [];
  for (let numero = 1; numero <= primeira.paginas; numero += 1) {
    juntas.push(...paginaDoCatalogo(ordenada, numero).itens.map((entrada) => entrada.id));
  }
  return { ordenada, primeira, juntas };
}

for (const quantidade of [0, 1, 4, 5, 8, 9, 10, 18]) {
  const { ordenada, primeira, juntas } = paginasDe(catalogoDe(quantidade));
  const esperadas = quantidade === 0 ? 1 : Math.ceil(quantidade / 9);
  assert.equal(primeira.paginas, esperadas);
  assert.equal(primeira.itens.length, Math.min(9, quantidade));
  assert.equal(primeira.pagina, 1);
  assert.deepEqual(juntas, ordenada.map((entrada) => entrada.id));
  assert.equal(new Set(juntas).size, quantidade);
  if (quantidade <= 9) assert.equal(paginaDoCatalogo(ordenada, 2).pagina, 1);
  else assert.equal(paginaDoCatalogo(ordenada, 2).itens.length, Math.min(9, quantidade - 9));
}

const acentos = [
  item("acao", "ação"),
  item("abelha", "Abelha"),
  item("agua", "Água"),
  item("banana", "banana"),
  item("arquivo", "Arquivada", { arquivadaEm: "2026-11-01T00:00:00Z" }),
];
assert.deepEqual(ordenarPorTitulo(filtrarCatalogo(acentos)).map((entrada) => entrada.titulo), [
  "Abelha",
  "ação",
  "Água",
  "banana",
]);
assert.equal(filtrarCatalogo(acentos).some((entrada) => entrada.id === "arquivo"), false);

const combinados = [
  item("soma", "Soma visual", { area: "Matemática", temas: ["Adição"], resumo: "problemas do cotidiano" }),
  item("silaba", "Separação de sílabas", { area: "Português", temas: ["Sílabas"], resumo: "leitura" }),
  item("celula", "Células", { area: "Ciências", temas: ["Células"], resumo: "infográfico" }),
  item("fora", "Fora da loja", { arquivada_em: "2026-11-01T00:00:00Z", area: "Matemática", temas: ["Adição"] }),
];
assert.deepEqual(
  ordenarPorTitulo(filtrarCatalogo(combinados, { termo: "silaba", area: "Português", tema: "Sílabas" })).map((entrada) => entrada.id),
  ["silaba"],
);
assert.deepEqual(
  ordenarPorTitulo(filtrarCatalogo(combinados, { termo: "cotidiano", area: "Português" })).map((entrada) => entrada.id),
  [],
);
assert.equal(paginaDoCatalogo(ordenarPorTitulo(filtrarCatalogo(combinados)), "abc").pagina, 1);
assert.equal(paginaDoCatalogo(ordenarPorTitulo(filtrarCatalogo(combinados)), "0").pagina, 1);
assert.equal(paginaDoCatalogo(ordenarPorTitulo(filtrarCatalogo(combinados)), "99").pagina, 1);

assert.match(html, /<a class="voltar-inicio" href="https:\/\/inclusaonocotidiano\.com\.br\/">Voltar à página inicial<\/a>/);
assert.match(html, /id="paginacao"/);
assert.match(html, /styles\.css\?v=129/);
assert.match(html, /inicio\.js\?v=30/);
assert.doesNotMatch(html, /history\.back/);
assert.match(catalogo, /escolherNovidades\(encontradas\)/);
assert.match(catalogo, /destaque !== false/);
assert.match(catalogo, /ordenarPorTitulo\(filtrarCatalogo/);
assert.match(catalogo, /paginaDoCatalogo/);
assert.doesNotMatch(catalogo, /catalogo = locais/);
assert.match(catalogo, /montarVitrine\(\[\], vindas/);

assert.match(catalogo, /Anterior/);
assert.match(catalogo, /Próxima/);
assert.match(inicio, /<h2 id="titulo-atividades">Novidades<\/h2>/);
assert.doesNotMatch(inicio, /id="paginacao"/);
assert.doesNotMatch(inicio, /voltar-inicio/);
assert.match(css, /\.voltar-inicio::before \{\s*content:\s*"←"/);
assert.match(css, /\.paginacao button\[aria-current="page"\]/);
assert.match(css, /repeat\(auto-fill, minmax\(min\(100%, 15\.5rem\), 1fr\)\)/);


const vitrine = ler("../js/vitrine.js");
assert.match(vitrine, /paginaDoCatalogo\(itens, pagina, tamanho = 9\)/);
assert.match(vitrine, /tamanho > 0 \? tamanho : 9/);
assert.match(catalogo, /vitrine\.js\?v=6/);
console.log("ok paginação do catálogo");
