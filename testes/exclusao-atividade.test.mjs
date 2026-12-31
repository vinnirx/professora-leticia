import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const admin = readFileSync(new URL("../js/conta/admin.js", import.meta.url), "utf8");
const corpo = admin.slice(admin.indexOf("async function arquivarCadastro"), admin.indexOf("function atividadesFiltradas"));

assert.match(corpo, /travaExclusao\.entrar\(\)/);
assert.match(corpo, /Arquivar atividade/);
assert.match(corpo, /executarArquivamento\(atividade\)/);
assert.ok(corpo.indexOf("if (!confirmou) return") < corpo.indexOf("executarArquivamento"));
assert.doesNotMatch(corpo, /apagarAtividadeSemVenda/);
assert.doesNotMatch(corpo, /Excluir definitivamente/);
assert.doesNotMatch(admin, /texto: "Excluir"/);
assert.match(admin, /texto: "Arquivar atividade"/);
assert.match(admin, /texto: "Republicar atividade"/);
assert.match(admin, /aoClicar: \(\) => arquivarCadastro\(atividade\)/);
assert.match(admin, /aoClicar: \(\) => reporAtividade\(atividade\)/);
assert.match(admin, /menuAcoes/);
assert.match(admin, /saiu da vitrine/);

console.log("ok exclusao atividade");
