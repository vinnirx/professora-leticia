import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const workflow = readFileSync(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
const preparar = readFileSync(new URL("../scripts/preparar-publicacao.mjs", import.meta.url), "utf8");
const aplicar = readFileSync(new URL("../scripts/aplicar-versao.mjs", import.meta.url), "utf8");
const montar = readFileSync(new URL("../scripts/montar-artefato.mjs", import.meta.url), "utf8");
const verificar = readFileSync(new URL("../scripts/verificar-artefato.mjs", import.meta.url), "utf8");
const obrigatorios = readFileSync(new URL("../scripts/testes-obrigatorios.mjs", import.meta.url), "utf8");
const versaoOriginal = readFileSync(new URL("../version.json", import.meta.url), "utf8");
const versao = JSON.parse(versaoOriginal);
const pacote = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const raiz = new URL("..", import.meta.url).pathname;

const variaveisDoRunner = [
  "GITHUB_SHA",
  "GITHUB_RUN_ID",
  "GITHUB_ACTIONS",
  "GITHUB_RUN_ATTEMPT",
  "PUBLICACAO_COMMIT",
  "PUBLICACAO_RUN",
  "PUBLICACAO_ATTEMPT",
  "PUBLICACAO_AMBIENTE",
];

function ambienteIsolado(extra = {}) {
  const env = { ...process.env };
  for (const nome of variaveisDoRunner) delete env[nome];
  return { ...env, ...extra };
}

function carimbar(extra) {
  return spawnSync(process.execPath, ["scripts/preparar-publicacao.mjs"], {
    cwd: raiz,
    env: ambienteIsolado(extra),
    encoding: "utf8",
  });
}

function restaurar() {
  writeFileSync(new URL("../version.json", import.meta.url), versaoOriginal);
  const resultado = spawnSync(process.execPath, ["scripts/aplicar-versao.mjs"], {
    cwd: raiz,
    env: ambienteIsolado(),
    encoding: "utf8",
  });
  assert.equal(resultado.status, 0, `${resultado.stderr}${resultado.stdout}`);
}

assert.equal(pacote.scripts["preparar-publicacao"], "node scripts/preparar-publicacao.mjs");
assert.equal(pacote.scripts["aplicar-versao"], "node scripts/aplicar-versao.mjs");
assert.equal(pacote.scripts["montar-artefato"], "node scripts/montar-artefato.mjs");
assert.equal(pacote.scripts["verificar-artefato"], "node scripts/verificar-artefato.mjs");
assert.equal(pacote.scripts["testes-obrigatorios"], "node scripts/testes-obrigatorios.mjs");
assert.match(workflow, /branches: \[main\]/);
assert.match(workflow, /workflow_dispatch/);
assert.match(workflow, /needs: testes/);
assert.match(workflow, /node scripts\/testes-obrigatorios\.mjs/);
assert.match(workflow, /node scripts\/preparar-publicacao\.mjs/);
assert.match(workflow, /PUBLICACAO_AMBIENTE: producao/);
assert.match(workflow, /versão RC não pode ser publicada como release oficial/);
assert.match(workflow, /path: dist/);
assert.match(workflow, /include-hidden-files: true/);
assert.match(workflow, /actions\/checkout@v7/);
assert.match(workflow, /actions\/setup-node@v7/);
assert.match(workflow, /actions\/configure-pages@v6/);
assert.match(workflow, /actions\/upload-pages-artifact@v5/);
assert.match(workflow, /actions\/deploy-pages@v5/);
assert.doesNotMatch(workflow, /actions\/checkout@v4|actions\/setup-node@v4|actions\/configure-pages@v5|actions\/upload-pages-artifact@v3|actions\/deploy-pages@v4/);
assert.doesNotMatch(workflow, /path: \./);
assert.doesNotMatch(workflow, /ASAAS_|CONCILIACAO_TOKEN|service_role/);
assert.match(preparar, /PUBLICACAO_COMMIT \|\| process\.env\.GITHUB_SHA/);
assert.match(preparar, /PUBLICACAO_RUN \|\| process\.env\.GITHUB_RUN_ID/);
assert.match(preparar, /PUBLICACAO_ATTEMPT \|\| process\.env\.GITHUB_RUN_ATTEMPT/);
assert.match(preparar, /versão RC não pode ser publicada como release oficial/);
assert.match(preparar, /publicadoEm = ambiente === "producao"/);
assert.match(preparar, /aplicar-versao\.mjs/);
assert.match(aplicar, /b=\$\{buildId\}/);
assert.match(aplicar, /previa-/);
assert.match(montar, /previa-/);
assert.match(montar, /\.exemplo\.js/);
assert.match(montar, /\.nojekyll/);
assert.match(verificar, /service_role/);
assert.match(obrigatorios, /process\.exit\(1\)/);
assert.equal(versao.plataforma, "GitHub Pages");
assert.equal(versao.versao, "3.2.2");
assert.equal(versao.buildId, versao.versao);
assert.equal(versao.ambiente, "preview");
assert.doesNotMatch(JSON.stringify(versao), /ASAAS_|service_role|api[_-]?key/i);

try {
  writeFileSync(new URL("../version.json", import.meta.url), `${JSON.stringify({
    ...versao,
    versao: "3.1.0-rc.2",
    buildId: "3.1.0-rc.2",
  }, null, 2)}\n`);
  const recusaCandidata = carimbar({
    PUBLICACAO_AMBIENTE: "producao",
    PUBLICACAO_COMMIT: versao.commit,
    PUBLICACAO_RUN: "1001",
    PUBLICACAO_ATTEMPT: "1",
  });
  assert.notEqual(recusaCandidata.status, 0);
  assert.match(`${recusaCandidata.stderr}${recusaCandidata.stdout}`, /versão RC não pode ser publicada como release oficial/);
  restaurar();

  const oficial = carimbar({
    PUBLICACAO_AMBIENTE: "producao",
    PUBLICACAO_COMMIT: versao.commit,
    PUBLICACAO_RUN: "1001",
    PUBLICACAO_ATTEMPT: "1",
    GITHUB_ACTIONS: "true",
    GITHUB_SHA: "8599d55d26f611bafc09a9a93923a223626f2462",
    GITHUB_RUN_ID: "52873888096",
    GITHUB_RUN_ATTEMPT: "1",
  });
  assert.equal(oficial.status, 0, `${oficial.stderr}${oficial.stdout}`);
  assert.match(`${oficial.stderr}${oficial.stdout}`, /publicação preparada: 3\.2\.2/);

  const publicado = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
  assert.equal(publicado.ambiente, "producao");
  assert.equal(publicado.versao, "3.2.2");
  assert.notEqual(publicado.buildId, publicado.versao);
  assert.match(publicado.buildId, /^3\.2\.2-[0-9a-f]{12}-1001-1$/);
  assert.equal(publicado.commit, versao.commit);
  assert.ok(publicado.publicadoEm);

  restaurar();
  writeFileSync(new URL("../version.json", import.meta.url), `${JSON.stringify({
    ...versao,
    versao: "3.2.2",
    buildId: "3.2.2",
  }, null, 2)}\n`);

  const primeira = carimbar({
    PUBLICACAO_AMBIENTE: "producao",
    GITHUB_SHA: "8599d55d26f611bafc09a9a93923a223626f2462",
    GITHUB_RUN_ID: "52873888096",
    GITHUB_RUN_ATTEMPT: "1",
  });
  assert.equal(primeira.status, 0, `${primeira.stderr}${primeira.stdout}`);
  const carimbo1 = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
  assert.equal(carimbo1.versao, "3.2.2");
  assert.equal(carimbo1.buildId, "3.2.2-8599d55d26f6-52873888096-1");
  restaurar();
  writeFileSync(new URL("../version.json", import.meta.url), `${JSON.stringify({
    ...versao,
    versao: "3.2.2",
    buildId: "3.2.2",
  }, null, 2)}\n`);

  const segunda = carimbar({
    PUBLICACAO_AMBIENTE: "producao",
    GITHUB_SHA: "8599d55d26f611bafc09a9a93923a223626f2462",
    GITHUB_RUN_ID: "52873888096",
    GITHUB_RUN_ATTEMPT: "2",
  });
  assert.equal(segunda.status, 0, `${segunda.stderr}${segunda.stdout}`);
  const carimbo2 = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
  assert.equal(carimbo2.buildId, "3.2.2-8599d55d26f6-52873888096-2");
  assert.notEqual(carimbo1.buildId, carimbo2.buildId);
} finally {
  restaurar();
}

const recusaRc = spawnSync(process.execPath, ["-e", "const v={versao:'3.0.0-rc.2'}; if(/-rc\\.\\d+$/.test(v.versao)) process.exit(1);"], {
  encoding: "utf8",
});
assert.notEqual(recusaRc.status, 0);

const depois = JSON.parse(readFileSync(new URL("../version.json", import.meta.url), "utf8"));
assert.equal(depois.ambiente, "preview");
assert.equal(depois.versao, "3.2.2");
assert.equal(depois.buildId, "3.2.2");
assert.equal(depois.publicadoEm, null);

console.log("ok pipeline de publicação");
