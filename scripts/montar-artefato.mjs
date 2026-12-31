import { cpSync, mkdirSync, rmSync, existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

const raiz = new URL("..", import.meta.url).pathname;
const destino = join(raiz, "dist");

const incluir = [
  ".nojekyll",
  "CNAME",
  "version.json",
  "index.html",
  "atividade.html",
  "admin.html",
  "entrar.html",
  "minhas.html",
  "css",
  "js",
  "img",
  "ajuda",
  "atividades",
  "criar-conta",
  "diagnostico-sessao",
  "entrar",
  "gerenciar",
  "manual",
  "minha-conta",
  "privacidade",
  "recuperar-senha",
  "reembolso",
  "termos",
];

function copiar(origem, alvo) {
  const info = statSync(origem);
  if (info.isDirectory()) {
    mkdirSync(alvo, { recursive: true });
    for (const nome of readdirSync(origem)) {
      if (nome.startsWith("previa-") || nome.endsWith(".exemplo.js") || nome === ".DS_Store") continue;
      copiar(join(origem, nome), join(alvo, nome));
    }
    return;
  }
  cpSync(origem, alvo);
}

rmSync(destino, { recursive: true, force: true });
mkdirSync(destino, { recursive: true });

for (const nome of incluir) {
  const origem = join(raiz, nome);
  if (!existsSync(origem)) {
    throw new Error(`arquivo público ausente: ${nome}`);
  }
  copiar(origem, join(destino, nome));
}

if (!statSync(join(destino, "index.html")).isFile()) {
  throw new Error("artefato sem index.html");
}

console.log("artefato público montado em dist");
