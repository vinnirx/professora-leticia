import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const arquivo = (nome) => readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");
const inicio = arquivo("index.html");
const atividades = arquivo("atividades/index.html");
const css = arquivo("css/styles.css");
const js = arquivo("js/subcategorias.js");
const areas = arquivo("js/areas.js");
const toque = arquivo("js/toque.js");
const versao = JSON.parse(arquivo("version.json"));
const changelog = arquivo("CHANGELOG.md");
const indice = arquivo("previa-3-2-2-indice.html");

assert.equal(versao.versao, "3.2.2");
assert.match(changelog, /3\.2\.2 — 2027-01-02/);
assert.match(changelog, /versão oficial publicada é a `3\.2\.2`/);
assert.match(changelog, /v3\.2\.2/);

const faixa = inicio.slice(inicio.indexOf('class="categorias"'), inicio.indexOf('class="hero"'));
assert.match(faixa, /img\/icones\/atividades\.png/);
assert.match(faixa, /abre-subatividades/);
assert.match(faixa, /aria-controls="subcategorias-atividades"/);
assert.match(faixa, /class="areas" id="subcategorias-atividades"/);
assert.match(faixa, /class="lista-areas"/);
assert.match(faixa, /href="atividades\/\?area=Atividades&amp;tema=Coordena%C3%A7%C3%A3o%20Motora"/);
assert.match(faixa, /href="atividades\/\?area=Atividades&amp;tema=Colagem"/);
assert.match(faixa, /href="atividades\/\?area=Atividades&amp;tema=Cores"/);
assert.doesNotMatch(faixa, /Escolha uma subcategoria/);
assert.doesNotMatch(faixa, /subcategoria-card/);
assert.doesNotMatch(faixa, /coordenacao-motora\.svg|colagem\.svg|cores\.svg/);
const listaAtividades = faixa.slice(faixa.indexOf('aria-label="Subcategorias de atividades"'));
assert.doesNotMatch(listaAtividades, /aria-haspopup="true"/);
assert.doesNotMatch(listaAtividades, /aria-expanded=/);

const materiais = faixa.slice(faixa.indexOf("categoria-atividades"), faixa.indexOf("categoria-subatividades"));
assert.match(materiais, /data-area="Alfabetização"/);
assert.match(materiais, /data-area="Ciências"/);
assert.match(materiais, /aria-haspopup="true"/);
assert.match(materiais, /id="subareas-coluna"/);

assert.match(atividades, /class="areas areas-pagina"/);
assert.match(atividades, /data-tema="Coordenação Motora"/);
assert.match(atividades, /data-tema="Colagem"/);
assert.match(atividades, /data-tema="Cores"/);
assert.doesNotMatch(atividades, /subcategoria-card/);
assert.doesNotMatch(atividades, /Escolha uma subcategoria/);

assert.match(css, /\.categoria-atividades,\s*\.categoria-subatividades \{[^}]*position:\s*relative/s);
assert.match(css, /\.areas \{[^}]*background:\s*white/s);
assert.match(css, /\.areas \{[^}]*box-shadow:\s*var\(--sombra\)/s);
assert.match(css, /\.areas a \{|\.areas button:not\(\.subareas-mais\),\s*\.areas a \{/);
assert.match(css, /\.areas button:not\(\.subareas-mais\),\s*\.areas a \{[^}]*flex-direction:\s*row/s);
assert.match(css, /\.lista-areas button\[aria-haspopup="true"\]::after/);
assert.doesNotMatch(css, /\.lista-areas a::after/);
assert.match(css, /@media \(max-width: 720px\)[\s\S]*\.areas \{[^}]*position:\s*static/s);
assert.match(css, /overflow-x:\s*hidden|max-width:\s*100%/);

assert.match(js, /fecharMateriais/);
assert.match(js, /Escape/);
assert.match(js, /definirFiltro\(areaAtividades, tema\)/);
assert.match(areas, /fecharSubcategorias/);
assert.match(toque, /\.abre-subatividades/);
assert.match(toque, /\.areas a/);

assert.match(indice, /Prévia local 3\.2\.2/);
assert.match(indice, /href="\.\/"/);
assert.match(indice, /tema=Colagem/);

console.log("ok menu de atividades 3.2.2");
