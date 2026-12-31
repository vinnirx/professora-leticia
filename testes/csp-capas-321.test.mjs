import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const raiz = new URL("..", import.meta.url).pathname;
const paginas = [
  "index.html",
  "atividade.html",
  "atividades/index.html",
  "minha-conta/index.html",
  "gerenciar/index.html",
];

for (const pagina of paginas) {
  const html = readFileSync(join(raiz, pagina), "utf8");
  const img = html.match(/img-src ([^;]+)/)?.[1] || "";
  assert.match(img, /https:\/\/\*\.supabase\.co/);
  assert.doesNotMatch(img, /127\.0\.0\.1/);
  assert.doesNotMatch(img, /localhost/);
  assert.doesNotMatch(img, /http:/);
}

const verificar = readFileSync(join(raiz, "scripts", "verificar-artefato.mjs"), "utf8");
const montar = readFileSync(join(raiz, "scripts", "montar-artefato.mjs"), "utf8");
const ambiente = readFileSync(join(raiz, "scripts", "homologacao-ambiente.mjs"), "utf8");
assert.match(verificar, /política de imagens da homologação/);
assert.match(montar, /previa-/);
assert.match(ambiente, /--somente-site/);
assert.match(ambiente, /img-src \$\{limpa\} http:\/\/127\.0\.0\.1:54321/);
assert.doesNotMatch(ambiente, /img-src \$\{lista\} http:\/\/127\.0\.0\.1:54321 http:\/\/localhost:54321/);

const homolog = "/Users/viniciusrodriguesalves/Documents/Projetos/homologacao-inclusao/site";
if (existsSync(join(homolog, "index.html"))) {
  for (const pagina of paginas) {
    const html = readFileSync(join(homolog, pagina), "utf8");
    const img = html.match(/img-src ([^;]+)/)?.[1] || "";
    assert.match(img, /http:\/\/127\.0\.0\.1:54321/);
    assert.doesNotMatch(img, /https:\/\/\*\.supabase\.co/);
    assert.doesNotMatch(img, /\*/);
  }
  const config = readFileSync(join(homolog, "js", "supabase-config.js"), "utf8");
  assert.match(config, /127\.0\.0\.1:54321/);
  assert.doesNotMatch(config, /cjuiineqxulejxzlljjm/);
}

console.log("ok capas e CSP 3.2.1");
