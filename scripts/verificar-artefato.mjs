import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const raiz = join(new URL("..", import.meta.url).pathname, "dist");
if (!existsSync(raiz)) {
  throw new Error("dist ausente");
}

const proibidos = [
  "testes",
  "scripts",
  "supabase",
  ".github",
  "node_modules",
  "package.json",
  "package-lock.json",
  "playwright.config.js",
  "CHANGELOG.md",
  "PUBLICACAO.md",
  "previa-painel.html",
  "previa-painel-30.html",
  "previa-painel-30-rc1.html",
  "previa-painel-30-rc2.html",
  "js/supabase-config.exemplo.js",
];

const padroes = [
  /service_role/i,
  /ASAAS_API_KEY/,
  /ASAAS_PRODUCAO_LIBERADA/,
  /CONCILIACAO_TOKEN/,
  /BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY/,
  /\$aact_/,
];

function arquivos(dir) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
    else saida.push(caminho);
  }
  return saida;
}

for (const nome of proibidos) {
  if (existsSync(join(raiz, nome))) {
    throw new Error(`artefato contém item excluído: ${nome}`);
  }
}

const lista = arquivos(raiz);
if (!lista.some((caminho) => relative(raiz, caminho) === "index.html")) {
  throw new Error("artefato sem a loja");
}
if (!lista.some((caminho) => relative(raiz, caminho) === "gerenciar/index.html")) {
  throw new Error("artefato sem o painel");
}
if (!lista.some((caminho) => relative(raiz, caminho) === "version.json")) {
  throw new Error("artefato sem version.json");
}

for (const caminho of lista) {
  const rel = relative(raiz, caminho);
  if (rel.split("/").some((parte) => parte.startsWith("previa-"))) {
    throw new Error(`artefato contém prévia: ${rel}`);
  }
  if (/\.(png|jpg|jpeg|webp|gif|ico|woff2?|pdf)$/i.test(rel)) continue;
  const texto = readFileSync(caminho, "utf8");
  for (const padrao of padroes) {
    if (padrao.test(texto)) {
      throw new Error(`artefato contém padrão sensível em ${rel}`);
    }
  }
  if (/img-src[^;]*127\.0\.0\.1/.test(texto) || /img-src[^;]*localhost:54321/.test(texto)) {
    throw new Error(`artefato contém política de imagens da homologação em ${rel}`);
  }
}

console.log(`artefato verificado: ${lista.length} arquivos`);
