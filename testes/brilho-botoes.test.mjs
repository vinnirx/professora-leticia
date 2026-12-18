import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const inicio = css.indexOf("@keyframes reflexo-botao");
assert.ok(inicio > 0, "o reflexo precisa estar no CSS compartilhado");
const trecho = css.slice(inicio);

assert.match(trecho, /animation: reflexo-botao 640ms ease/);
assert.match(trecho, /@media \(hover: hover\) and \(pointer: fine\)/);
assert.match(trecho, /:not\(:disabled\):hover::before/);
assert.match(trecho, /prefers-reduced-motion: reduce/);
assert.match(trecho, /\.grade > \.card:hover/);
assert.match(trecho, /\.categorias > ul > li > a:hover/);
assert.match(trecho, /#jogos:hover/);
assert.match(trecho, /#dicas:hover/);
assert.match(trecho, /#gratuitos:hover/);
assert.doesNotMatch(trecho, /scale\(/);
assert.doesNotMatch(trecho, /translateY\(/);
assert.equal(css.includes("transform: translateX(-130%)"), true);
