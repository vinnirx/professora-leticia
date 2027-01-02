import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { areas, areaAtividades, subcategoriasAtividades, temasPorArea } from "../js/temas.js";
import { filtrarCatalogo } from "../js/vitrine.js";

const arquivo = (nome) => readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");
const inicio = arquivo("index.html");
const atividades = arquivo("atividades/index.html");
const catalogo = arquivo("js/catalogo.js");
const cadastro = arquivo("js/conta/cadastro.js");
const css = arquivo("css/styles.css");
const esquema = arquivo("supabase/esquema.sql");
const indice = arquivo("previa-3-2-1-indice.html");

assert.deepEqual(areas.slice(0, 6), [
  "Alfabetização",
  "Português",
  "Matemática",
  "História",
  "Geografia",
  "Ciências",
]);
assert.equal(areas.includes("Atividades"), true);
assert.equal(areaAtividades, "Atividades");
assert.deepEqual(temasPorArea.Atividades, ["Coordenação Motora", "Colagem", "Cores"]);
assert.deepEqual(subcategoriasAtividades.map((item) => item.nome), ["Coordenação Motora", "Colagem", "Cores"]);
assert.equal(temasPorArea.Alfabetização.includes("Vogais"), true);
assert.equal(temasPorArea.Matemática.includes("Adição"), true);

assert.match(inicio, /abre-subatividades/);
assert.match(inicio, /data-area="Alfabetização"/);
assert.match(inicio, /data-area="Ciências"/);
assert.doesNotMatch(inicio, /data-area="Atividades"/);
assert.match(atividades, /id="grade-subcategorias"/);
assert.match(catalogo, /Em breve, novos materiais nesta categoria!/);
assert.match(catalogo, /params.get\("tema"\)/);
assert.match(cadastro, /temasPorArea/);
assert.match(css, /--fundo:\s*#FFF9F0/);
assert.match(inicio, /class="areas" id="subcategorias-atividades"/);
assert.match(inicio, /Coordenação Motora/);
assert.match(inicio, /Colagem/);
assert.match(inicio, /Cores/);
assert.doesNotMatch(inicio, /Escolha uma subcategoria/);
assert.doesNotMatch(inicio, /subcategoria-card/);
assert.doesNotMatch(atividades, /Escolha uma subcategoria/);
assert.doesNotMatch(atividades, /subcategoria-card/);
assert.doesNotMatch(esquema, /create table if not exists public\.categorias/);
assert.match(indice, /href="\.\/"/);
assert.match(indice, /href="atividades\/"/);
assert.match(indice, /tema=Coordena%C3%A7%C3%A3o%20Motora/);
assert.match(indice, /tema=Colagem/);
assert.match(indice, /tema=Cores/);
assert.match(indice, /minha-conta\/#materiais/);
assert.match(indice, /minha-conta\/#pedidos/);
assert.match(indice, /minha-conta\/#perfil/);
assert.match(indice, /minha-conta\/#ajuda/);
assert.match(indice, /gerenciar\/#cadastro/);
assert.match(indice, /gerenciar\/#edicao/);
assert.match(indice, /img\/icones\/coordenacao-motora\.svg/);
assert.match(indice, /img\/icones\/colagem\.svg/);
assert.match(indice, /img\/icones\/cores\.svg/);

const vitrine = [
  { id: "coord", titulo: "Traçado", area: "Atividades", temas: ["Coordenação Motora"], resumo: "coordenacao" },
  { id: "cola", titulo: "Papel", area: "Atividades", temas: ["Colagem"], resumo: "colagem" },
  { id: "arquivo", titulo: "Arquivada", area: "Atividades", temas: ["Cores"], arquivadaEm: "2026-12-01", resumo: "cores" },
  { id: "mat", titulo: "Adição", area: "Matemática", temas: ["Adição"], resumo: "soma" },
];
assert.deepEqual(filtrarCatalogo(vitrine, { area: "Atividades", tema: "Coordenação Motora" }).map((item) => item.id), ["coord"]);
assert.deepEqual(filtrarCatalogo(vitrine, { area: "Atividades", tema: "Cores" }).map((item) => item.id), []);
assert.deepEqual(filtrarCatalogo(vitrine, { termo: "papel", area: "Atividades", tema: "Colagem" }).map((item) => item.id), ["cola"]);
assert.equal(filtrarCatalogo(vitrine, { area: "Matemática" }).length, 1);

console.log("ok subcategorias 3.2.1");
