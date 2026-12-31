import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const estilos = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const conta = readFileSync(new URL("../css/conta.css", import.meta.url), "utf8");
const institucional = readFileSync(new URL("../css/institucional.css", import.meta.url), "utf8");
const painel = readFileSync(new URL("../css/painel.css", import.meta.url), "utf8");
const loja = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const gerenciar = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");

assert.match(estilos, /--fundo:\s*#FFF9F0;/);
assert.match(estilos, /body \{[\s\S]*background: var\(--fundo\);/);
assert.match(estilos, /\.cabecalho \{[\s\S]*background: var\(--fundo\);/);
assert.match(estilos, /\.rodape \{[\s\S]*background: var\(--fundo\);/);
assert.match(estilos, /\.card \{[\s\S]*background: var\(--folha\);/);
assert.match(estilos, /\.hero \{[\s\S]*background: #eafbff;/);
assert.match(conta, /\.card-biblioteca \{[\s\S]*background: var\(--folha\);/);
assert.match(institucional, /\.pagina-institucional \{[\s\S]*background: var\(--fundo\);/);
assert.match(painel, /--adm-fundo: #F7F8FA;/);
assert.match(painel, /body\[data-pagina="admin"\][\s\S]*background: var\(--adm-fundo\);/);
assert.match(loja, /img\/hero-banner\.webp/);
assert.match(loja, /img\/hero-banner-mobile\.webp/);
assert.match(loja, /img\/logo-inclusao\.png/);
assert.match(gerenciar, /data-pagina="admin"/);
assert.doesNotMatch(estilos, /#f7fbff/);
assert.doesNotMatch(institucional, /#f7fbff/);

const termos = readFileSync(new URL("../termos/index.html", import.meta.url), "utf8");
const privacidade = readFileSync(new URL("../privacidade/index.html", import.meta.url), "utf8");
const reembolso = readFileSync(new URL("../reembolso/index.html", import.meta.url), "utf8");
assert.match(institucional, /background: #fff;/);
assert.match(institucional, /#eef6ea/);
assert.match(institucional, /#eef5f8/);
assert.match(institucional, /#f4eefb/);
assert.match(institucional, /#fff1ec/);
for (const html of [termos, privacidade, reembolso]) {
  assert.doesNotMatch(html, /leitura-aviso/);
  assert.doesNotMatch(html, /revisão jurídica/);
  assert.match(html, /logo-inclusao\.png/);
}
assert.doesNotMatch(reembolso, /Identificação/);
assert.match(reembolso, /Código de Defesa do Consumidor/);

console.log("ok fundo 3.1.1");
