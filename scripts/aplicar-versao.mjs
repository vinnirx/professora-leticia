import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const versao = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
const buildId = String(versao.buildId || versao.versao || "").trim();
if (!/^[0-9A-Za-z.+-]+$/.test(buildId)) {
  throw new Error("buildId inválido em version.json");
}

writeFileSync(new URL("../js/versao-build.js", import.meta.url), `window.INCLUSAO_BUILD = ${JSON.stringify({
  versao: versao.versao,
  buildId,
  commit: versao.commit,
  ambiente: versao.ambiente,
}, null, 2)};\n`);

function arquivos(dir, extensoes) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    if (nome === ".git" || nome === "node_modules" || nome === "dist") continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho, extensoes));
    else if (extensoes.some((ext) => nome.endsWith(ext))) saida.push(caminho);
  }
  return saida;
}

function comBuild(url) {
  if (!url || url.startsWith("http") || url.startsWith("data:") || url.startsWith("mailto:")) return url;
  const [caminho, consulta = ""] = url.split("?");
  if (!/\.(css|js)$/.test(caminho)) return url;
  const partes = consulta.split("&").filter((parte) => parte && !parte.startsWith("b="));
  partes.push(`b=${buildId}`);
  return `${caminho}?${partes.join("&")}`;
}

const raizPath = new URL("..", import.meta.url).pathname;
for (const arquivo of arquivos(raizPath, [".html"])) {
  if (arquivo.includes(`${join("supabase", "modelo-email")}`)) continue;
  if (arquivo.split("/").pop().startsWith("previa-")) continue;
  const original = readFileSync(arquivo, "utf8");
  const atualizado = original.replace(/(\s(?:href|src)=")([^"]+)(")/g, (_, a, url, c) => `${a}${comBuild(url)}${c}`);
  if (atualizado !== original) writeFileSync(arquivo, atualizado);
  console.log(relative(raizPath, arquivo));
}

for (const arquivo of arquivos(join(raizPath, "js"), [".js"])) {
  if (arquivo.includes(`${join("js", "vendor")}`)) continue;
  if (arquivo.split("/").pop().startsWith("previa-")) continue;
  const original = readFileSync(arquivo, "utf8");
  const atualizado = original.replace(/(from\s+["'])([^"']+\.js(?:\?[^"']*)?)(["'])/g, (_, a, url, c) => `${a}${comBuild(url)}${c}`);
  if (atualizado !== original) writeFileSync(arquivo, atualizado);
}

console.log(`versão aplicada: ${versao.versao} (${buildId})`);
