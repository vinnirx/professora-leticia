import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const indice = readFileSync(new URL("../previa-3-2-0-indice.html", import.meta.url), "utf8");
const painel = readFileSync(new URL("../previa-acervo-320.html", import.meta.url), "utf8");
const biblioteca = readFileSync(new URL("../previa-biblioteca-320.html", import.meta.url), "utf8");
const estilos = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");

assert.match(indice, /Atividades publicadas · desktop/);
assert.match(indice, /Atividades arquivadas · celular/);
assert.match(indice, /Confirmação de arquivamento · desktop/);
assert.match(indice, /Republicação · celular/);
assert.match(indice, /Arquivo indisponível · desktop/);
assert.match(painel, /Arquivar atividade/);
assert.match(painel, /Republicar atividade/);
assert.match(painel, /vista-celular/);
assert.match(painel, /sai da loja, da busca, das categorias e das novidades/);
assert.match(biblioteca, /Disponível para download/);
assert.match(biblioteca, /Download indisponível/);
assert.match(biblioteca, /img\/capa-celulas\.jpg/);
assert.doesNotMatch(biblioteca, /Arquivado, já adquirido/);
assert.match(estilos, /--fundo:\s*#FFF9F0;/);

console.log("ok prévia 3.2.0");
