import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const raiz = new URL("..", import.meta.url).pathname;
const pasta = join(raiz, "testes");
const ignorar = new Set([
  "homologacao-http.mjs",
  "homologacao-sandbox.mjs",
  "homologacao-acervo-320.mjs",
  "responsivo-conta-321.mjs",
  "refinamento-conta-321.test.mjs",
  "subcategorias-321.test.mjs",
  "asaas-local.mjs",
  "extrair-chaves.mjs",
  "proxy-funcoes.mjs",
  "loja.spec.js",
  "servir-funcao.ts",
]);

const arquivos = readdirSync(pasta)
  .filter((nome) => nome.endsWith(".mjs") && !ignorar.has(nome))
  .sort();

const falhas = [];
for (const nome of arquivos) {
  const resultado = spawnSync(process.execPath, [join(pasta, nome)], {
    cwd: raiz,
    stdio: "inherit",
  });
  if (resultado.status !== 0) falhas.push(nome);
}

if (falhas.length) {
  console.error(`testes obrigatórios falharam: ${falhas.join(", ")}`);
  process.exit(1);
}

console.log(`testes obrigatórios ok: ${arquivos.length}`);
