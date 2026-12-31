import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../reembolso/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/institucional.css", import.meta.url), "utf8");
const termos = readFileSync(new URL("../termos/index.html", import.meta.url), "utf8");
const privacidade = readFileSync(new URL("../privacidade/index.html", import.meta.url), "utf8");
const ajuda = readFileSync(new URL("../ajuda/index.html", import.meta.url), "utf8");
const indice = readFileSync(new URL("../previa-conta-31-indice.html", import.meta.url), "utf8");

assert.match(html, /Materiais digitais/);
assert.match(html, /Solicitações/);
assert.match(html, /Identificação/);
assert.match(html, /Os materiais comercializados são produtos digitais disponibilizados em PDF/);
assert.match(html, /direito de arrependimento/);
assert.match(html, /Central de Ajuda/);
assert.match(html, /href="\.\.\/ajuda\/"/);
assert.match(html, /Voltar à loja/);
assert.match(html, /leitura-aviso/);
assert.match(html, /Professora Letícia Pimentel de Macedo/);
assert.match(html, /serão incluídos quando a proprietária informar/);
assert.doesNotMatch(html, /prazo de 7 dias/);
assert.doesNotMatch(html, /artigo 49 do Código de Defesa do Consumidor/);
assert.match(css, /\.politica-grade/);
assert.match(css, /\.pagina-politica \.documento/);
assert.match(css, /@media \(max-width: 720px\)/);
assert.match(indice, /href="reembolso\/\?vista=desktop"/);
assert.match(indice, /href="reembolso\/\?vista=celular"/);

assert.match(termos, /leitura-aviso/);
assert.match(privacidade, /leitura-aviso/);
assert.match(ajuda, /Preciso de ajuda/);

console.log("ok reembolso 3.1");
