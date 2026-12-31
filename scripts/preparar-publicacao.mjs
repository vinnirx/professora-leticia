import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const arquivo = new URL("../version.json", import.meta.url);
const versao = JSON.parse(readFileSync(arquivo, "utf8"));
if (!/^\d+\.\d+\.\d+(?:-rc\.\d+)?$/.test(String(versao.versao || ""))) {
  throw new Error("versao inválida em version.json");
}

// PUBLICACAO_* tem precedência para simulações determinísticas.
// Em produção o workflow não define essas variáveis, então valem GITHUB_SHA,
// GITHUB_RUN_ID e GITHUB_RUN_ATTEMPT.
const commitInformado = String(process.env.PUBLICACAO_COMMIT || process.env.GITHUB_SHA || "").trim();
let commit = commitInformado;
if (!commit) {
  try {
    commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    commit = String(versao.commit || "").trim();
  }
}
if (!/^[0-9a-f]{7,40}$/i.test(commit)) {
  throw new Error("commit da publicação inválido");
}

const ambiente = String(process.env.PUBLICACAO_AMBIENTE || versao.ambiente || "preview").trim();
if (!["preview", "producao"].includes(ambiente)) {
  throw new Error("ambiente de publicação inválido");
}

if (ambiente === "producao" && /-rc\.\d+$/.test(versao.versao)) {
  throw new Error("versão RC não pode ser publicada como release oficial");
}

versao.commit = commit;
versao.ambiente = ambiente;
versao.plataforma = "GitHub Pages";
versao.publicadoEm = ambiente === "producao" ? new Date().toISOString() : null;

if (ambiente === "producao") {
  const execucao = String(process.env.PUBLICACAO_RUN || process.env.GITHUB_RUN_ID || Date.now()).trim();
  const tentativa = String(process.env.PUBLICACAO_ATTEMPT || process.env.GITHUB_RUN_ATTEMPT || "1").trim();
  if (!/^[0-9A-Za-z-]+$/.test(execucao)) {
    throw new Error("identificador da publicação inválido");
  }
  if (!/^[0-9A-Za-z-]+$/.test(tentativa)) {
    throw new Error("tentativa da publicação inválida");
  }
  // A tentativa entra no buildId para reexecuções do mesmo run continuarem únicas.
  versao.buildId = `${versao.versao}-${commit.slice(0, 12)}-${execucao}-${tentativa}`;
} else {
  versao.buildId = versao.versao;
}

if (!/^[0-9A-Za-z.-]+$/.test(versao.buildId)) {
  throw new Error("buildId inválido");
}

writeFileSync(arquivo, `${JSON.stringify(versao, null, 2)}\n`);
execFileSync(process.execPath, [new URL("./aplicar-versao.mjs", import.meta.url).pathname], {
  stdio: "inherit",
});
console.log(`publicação preparada: ${versao.versao} ${versao.buildId} ${versao.ambiente} ${versao.commit}`);
