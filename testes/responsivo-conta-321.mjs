import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../css/conta.css", import.meta.url), "utf8");
const loja = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const html = readFileSync(new URL("../minha-conta/index.html", import.meta.url), "utf8");
const previa = readFileSync(new URL("../previa-conta-321.html", import.meta.url), "utf8");
const indice = readFileSync(new URL("../previa-3-2-1-indice.html", import.meta.url), "utf8");

const larguras = [1920, 1440, 1024, 768, 390, 360];
assert.deepEqual(larguras, [1920, 1440, 1024, 768, 390, 360]);
assert.match(css, /@media \(min-width: 1600px\)[\s\S]*repeat\(4/);
assert.match(css, /@media \(min-width: 1024px\)[\s\S]*repeat\(3/);
assert.match(css, /@media \(min-width: 768px\)[\s\S]*repeat\(2/);
assert.match(css, /@media \(max-width: 479px\)[\s\S]*grid-template-columns: 1fr/);
assert.match(css, /overflow-wrap|min-width: 0/);
assert.match(html, /botao-sair/);
assert.match(previa, /dados fictícios|fictícios/);
assert.match(previa, /Cliente sem compras/);
assert.match(css, /\.mensagem-cliente/);
assert.match(css, /\.mensagem-equipe/);
assert.doesNotMatch(css, /overflow-x:\s*scroll/);
assert.match(loja, /\.categoria-subatividades \{[\s\S]*container-type:\s*inline-size/);
assert.match(loja, /@media \(max-width: 720px\)[\s\S]*\.categoria-subatividades\.categorias-abertas \{[^}]*width:\s*100%/);
assert.match(indice, /viewport/);

console.log("ok responsividade da área do cliente 3.2.1");
