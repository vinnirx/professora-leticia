import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../minha-conta/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../css/conta.css", import.meta.url), "utf8");
const estilos = readFileSync(new URL("../css/styles.css", import.meta.url), "utf8");
const js = readFileSync(new URL("../js/conta/minhas.js", import.meta.url), "utf8");
const entrar = readFileSync(new URL("../entrar/index.html", import.meta.url), "utf8");
const criar = readFileSync(new URL("../criar-conta/index.html", import.meta.url), "utf8");
const recuperar = readFileSync(new URL("../recuperar-senha/index.html", import.meta.url), "utf8");
const painel = readFileSync(new URL("../gerenciar/index.html", import.meta.url), "utf8");
const previa = readFileSync(new URL("../previa-ajuda-311.html", import.meta.url), "utf8");
const runtime = readFileSync(new URL("../js/versao.js", import.meta.url), "utf8");

assert.match(html, /Central de ajuda/);
assert.match(html, /Downloads/);
assert.match(html, /Pagamentos/);
assert.match(html, /Acesso à conta/);
assert.match(html, /Cancelamento e reembolso/);
assert.match(html, /Falar com a Letícia/);
assert.match(html, /Termos e privacidade/);
assert.match(html, /ajuda-icone icone-verde/);
assert.match(html, /ajuda-icone icone-azul/);
assert.match(html, /ajuda-icone icone-lilas/);
assert.match(html, /ajuda-icone icone-coral/);
assert.match(html, /Nova solicitação/);
assert.match(html, /Minhas solicitações/);
assert.match(html, /id="ajuda-pedido"/);
assert.match(html, /Nenhum pedido/);
assert.match(html, /Enviar solicitação/);
assert.match(html, /id="form-ajuda"/);
assert.match(html, /name="assunto"/);
assert.match(html, /name="texto"/);
assert.match(html, /mailto:leticiapimenteldemacedo@gmail\.com/);
assert.match(html, /email-oficial/);
assert.equal((html.match(/data-versao/g) || []).length, 1);
assert.doesNotMatch(html, /conta-versao/);
assert.match(html, /<footer class="rodape">[\s\S]*data-versao/);

assert.match(css, /\.ajuda-colunas/);
assert.match(css, /grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1fr\)/);
assert.match(css, /max-width: none/);
assert.match(css, /min-height: 2\.85rem/);
assert.match(css, /appearance: none/);
assert.match(css, /focus-visible/);
assert.match(css, /\.ajuda-vazio/);
assert.match(css, /@media \(max-width: 720px\)[\s\S]*\.ajuda-colunas/);
assert.match(estilos, /--fundo:\s*#FFF9F0;/);
assert.match(estilos, /\.rodape \.versao-sistema/);
assert.match(estilos, /\.email-oficial/);

assert.match(js, /preencherPedidosAjuda/);
assert.match(js, /agruparPorCodigo\(pedidos\)/);
assert.match(js, /abrirSolicitacao/);
assert.match(js, /listarSolicitacoes/);
assert.match(js, /responderSolicitacao/);
assert.match(js, /texto\.length < 8/);
assert.match(js, /Nenhuma solicitação ainda/);
assert.match(js, /protocoloVisivel/);

assert.doesNotMatch(entrar, /versao-acesso/);
assert.doesNotMatch(criar, /versao-acesso/);
assert.doesNotMatch(recuperar, /versao-acesso/);
assert.equal((entrar.match(/data-versao/g) || []).length, 1);
assert.equal((criar.match(/data-versao/g) || []).length, 1);
assert.equal((recuperar.match(/data-versao/g) || []).length, 1);
assert.match(painel, /sidebar-versao/);
assert.match(painel, /Informações do sistema/);
assert.match(runtime, /querySelectorAll\("\[data-versao\]"\)/);

assert.match(previa, /dados fictícios/);
assert.match(previa, /ajuda-colunas/);
assert.match(previa, /Nenhuma solicitação ainda/);
assert.match(previa, /vista-celular/);

console.log("ok ajuda 3.1.1");
