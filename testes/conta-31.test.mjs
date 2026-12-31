import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  bibliotecaIsolada,
  categoriasDaBiblioteca,
  filtrarBiblioteca,
  indicadoresCliente,
  materiaisDaBiblioteca,
  ordenarBiblioteca,
  paginasCadastradas,
  podeAbrirPainel,
  rotuloStatusPedido,
} from "../js/conta/biblioteca.js";
import { administra } from "../js/conta/papeis.js";

const html = readFileSync(new URL("../minha-conta/index.html", import.meta.url), "utf8");
const js = readFileSync(new URL("../js/conta/minhas.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/conta.css", import.meta.url), "utf8");
const sessao = readFileSync(new URL("../js/sessao.js", import.meta.url), "utf8");
const download = readFileSync(new URL("../supabase/functions/link-download/index.ts", import.meta.url), "utf8");
const painel = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");

const atividades = [
  { id: "adicao", titulo: "Adição", area: "Matemática", capa: "img/capa-adicao.png", arquivo: "adicao.pdf", informacoes: [["Quantidade", "12 páginas"], ["Categoria", "Matemática"]], arquivada_em: null },
  { id: "silabas", titulo: "Sílabas", area: "Alfabetização", capa: "img/capa-silabas.png", arquivo: "silabas.pdf", informacoes: [], arquivada_em: null },
  { id: "celulas", titulo: "Células", area: "Ciências", capa: "img/capa-celulas.jpg", arquivo: "celulas.pdf", informacoes: [], arquivada_em: "2026-11-01T00:00:00Z" },
];
const pedidosCliente = [
  { usuario_id: "cliente-a", atividade_id: "adicao", titulo: "Adição", valor: 9.9, txid: "PED-1", status: "pago", criado_em: "2026-12-12T10:00:00Z" },
  { usuario_id: "cliente-a", atividade_id: "silabas", titulo: "Sílabas", valor: 5.9, txid: "PED-1", status: "pago", criado_em: "2026-12-12T10:00:00Z" },
  { usuario_id: "cliente-a", atividade_id: "celulas", titulo: "Células", valor: 9.9, txid: "PED-2", status: "pago", criado_em: "2026-11-02T10:00:00Z" },
  { usuario_id: "cliente-a", atividade_id: "adicao", titulo: "Adição", valor: 9.9, txid: "PED-3", status: "pago", criado_em: "2026-12-20T10:00:00Z" },
  { usuario_id: "cliente-a", atividade_id: "tabuada", titulo: "Tabuada", valor: 9.9, txid: "PED-4", status: "aguardando", criado_em: "2026-12-28T10:00:00Z" },
];
const pedidosOutro = [
  { usuario_id: "cliente-b", atividade_id: "adicao", titulo: "Adição", valor: 9.9, txid: "PED-B", status: "pago", criado_em: "2026-12-01T10:00:00Z" },
];

const biblioteca = materiaisDaBiblioteca(pedidosCliente, atividades);
assert.equal(biblioteca.length, 3);
assert.equal(biblioteca.some((item) => item.id === "tabuada"), false);
assert.equal(biblioteca.find((item) => item.id === "celulas").arquivado, true);
assert.equal(biblioteca.find((item) => item.id === "adicao").capa, "img/capa-adicao.png");
assert.equal(biblioteca.find((item) => item.id === "silabas").paginas, "");
assert.equal(paginasCadastradas(atividades[0]), "12 páginas");
assert.equal(biblioteca.find((item) => item.id === "adicao").tamanho, "");

const indicadores = indicadoresCliente(pedidosCliente);
assert.equal(indicadores.materiais, 3);
assert.equal(indicadores.pedidos, 4);
assert.equal(indicadores.totalConfirmado, 35.6);

assert.deepEqual(filtrarBiblioteca(biblioteca, { termo: "sílab" }).map((item) => item.id), ["silabas"]);
assert.deepEqual(filtrarBiblioteca(biblioteca, { categoria: "Ciências" }).map((item) => item.id), ["celulas"]);
assert.equal(ordenarBiblioteca(biblioteca, "nome")[0].titulo, "Adição");
assert.equal(ordenarBiblioteca(biblioteca, "data")[0].id, "adicao");
assert.deepEqual(categoriasDaBiblioteca(biblioteca), ["Alfabetização", "Ciências", "Matemática"]);

assert.equal(rotuloStatusPedido("pago"), "Pagamento confirmado");
assert.equal(rotuloStatusPedido("aguardando"), "Pagamento pendente");
assert.equal(rotuloStatusPedido("estornado"), "Pagamento reembolsado");
assert.equal(rotuloStatusPedido("cancelado"), "Pedido cancelado");

assert.equal(bibliotecaIsolada([...pedidosCliente, ...pedidosOutro], "cliente-a").every((item) => item.usuario_id === "cliente-a"), true);
assert.equal(podeAbrirPainel({ papel: "owner" }), true);
assert.equal(podeAbrirPainel({ papel: "super_admin" }), true);
assert.equal(podeAbrirPainel({ papel: "admin" }), true);
assert.equal(podeAbrirPainel({ papel: "cliente" }), false);
assert.equal(administra("cliente"), false);

assert.match(html, /Minha biblioteca/);
assert.match(html, /Meus pedidos/);
assert.match(html, /Meu perfil/);
assert.match(html, /Central de ajuda/);
assert.match(html, /id="form-senha"/);
assert.match(html, /Alterar senha/);
assert.match(html, /recuperar-senha/);
assert.match(html, /Encerrar sessão/);
assert.doesNotMatch(html, /area-seguranca|Segurança da conta|>Segurança</);
assert.doesNotMatch(html, /MFA|segundo fator|dois fatores/i);
assert.match(html, /id="area-perfil"[\s\S]*id="form-senha"/);
assert.match(html, /id="materiais"/);
assert.match(html, /id="area-compras" class="conta-secao" hidden/);
assert.match(html, /busca-biblioteca/);
assert.match(html, /filtro-categoria/);
assert.match(js, /Explorar materiais/);
assert.doesNotMatch(html, /id="indicadores-conta"/);
assert.match(js, /mostrarSecao/);
assert.match(js, /materiaisDaBiblioteca/);
assert.match(js, /materiaisAdquiridos/);
assert.doesNotMatch(js, /Arquivado, já adquirido/);
assert.match(js, /loja\.baixar/);
assert.match(js, /retomarPedido/);
assert.match(js, /Não gere outro Pix ainda/);
assert.match(js, /definirNovaSenha/);
assert.match(js, /Esta sessão não está mais ativa/);
assert.doesNotMatch(js, /resumoAdministrativo/);
assert.match(css, /\.grade-biblioteca/);
assert.match(css, /@media \(max-width: 720px\)/);
assert.match(css, /\.vista-celular/);
assert.match(sessao, /link-download/);
assert.match(download, /createSignedUrl/);
assert.match(download, /pode_baixar/);
assert.match(download, /arquivo_para_download/);
assert.doesNotMatch(download, /publicUrl|getPublicUrl/);
assert.match(painel, /data-secao="visao"/);
assert.match(painel, /data-secao="configuracoes"/);
assert.equal((painel.match(/data-secao="/g) || []).length >= 10, true);

const previa = readFileSync(new URL("../previa-conta-31.html", import.meta.url), "utf8");
const previaJs = readFileSync(new URL("../js/previa-conta-31.js", import.meta.url), "utf8");
const indice = readFileSync(new URL("../previa-conta-31-indice.html", import.meta.url), "utf8");
assert.match(previa, /dados fictícios|fictícios/);
assert.match(indice, /perfil=pendente/);
assert.match(indice, /perfil=superadmin/);
assert.match(previa, /Alterar senha/);
assert.match(previa, /data-secao="perfil"/);
assert.doesNotMatch(previa, /data-secao="seguranca"|Segurança da conta|MFA|segundo fator/i);
assert.doesNotMatch(previaJs, /seguranca/);
assert.doesNotMatch(js, /seguranca|area-seguranca/);
assert.match(js, /definirNovaSenha/);
assert.match(js, /A senha atual não confere/);
assert.match(js, /A nova senha precisa ter 8 caracteres/);
assert.match(js, /A confirmação não confere/);

console.log("ok conta 3.1");
