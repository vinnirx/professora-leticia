# Histórico de versões

O versionamento segue Semantic Versioning (`MAJOR.MINOR.PATCH`).
A fonte única da versão em execução é `version.json`.

A versão oficial publicada passa a ser `3.1.0`. A tag correspondente é `v3.1.0`.
A baseline de rollback permanece a `3.0.0`, tag `v3.0.0`, commit `85ddb1b8d3cad753771e4a10fcf97b21dddf604d`.

## 3.1.0 — 2026-12-31

Publicação oficial da nova Minha conta, da biblioteca digital e dos layouts institucionais aprovados.

### Novas funcionalidades

- Minha conta da proprietária, dos administradores e dos clientes, com biblioteca digital, histórico de pedidos, Meu perfil e Central de Ajuda.
- Alteração de senha dentro de Meu perfil. A aba Segurança saiu da conta.
- Download protegido dos materiais já adquiridos, inclusive quando a atividade foi arquivada.

### Alterações

- Layout novo de Ajuda, Termos de uso, Privacidade e Cancelamento e reembolso, com o componente visual compartilhado.
- O conteúdo jurídico publicado da `3.0.0` foi preservado nas páginas de Termos, Privacidade e Cancelamento e reembolso, porque as propostas novas ainda não foram validadas.
- Os avisos jurídicos permanecem nessas páginas.

### Preservado

- Baseline de rollback `3.0.0`, commit `85ddb1b8d3cad753771e4a10fcf97b21dddf604d`.
- Painel administrativo 3.0 e o layout dos dez módulos.
- Pix, webhook, conciliação, RLS, PDFs assinados, autenticação e MFA desativado.
- Nenhum dado pessoal adicional foi publicado.

## 3.1.0-rc.2 — 2026-12-30

Candidata local com o layout aprovado da Minha conta e da política de reembolso. Ainda não publicada.

### Alterações

- A aba e os cards de Segurança da conta saíram de todos os perfis.
- A alteração de senha, com as mesmas validações, passou para Meu perfil.
- A navegação da cliente ficou em quatro abas: Minha biblioteca, Meus pedidos, Meu perfil e Central de ajuda.
- Os perfis administrativos mantêm o acesso destacado ao painel.
- As páginas Ajuda, Cancelamento e reembolso, Termos de uso e Privacidade passaram a usar o mesmo componente visual.
- A Ajuda virou Central de Ajuda por categorias e continua usando o suporte já existente em Minha conta.
- Termos e Privacidade receberam propostas de conteúdo mais completas, ainda com aviso de revisão jurídica.
- O índice de prévias passou a listar as páginas institucionais em desktop e celular.

### Preservado

- Recuperação de senha, validação de sessão, permissões, RLS e proteção dos dados.
- Mecanismos internos de autenticação. A interface nova não destaca MFA nem segundo fator.
- Página de cancelamento e reembolso da candidata anterior.
- Baseline produtiva `3.0.0`.

## 3.1.0-rc.1 — 2026-12-30

Candidata local da nova área Minha conta. Ainda não publicada.

### Novas funcionalidades

- Central de perfil e acesso para proprietária, super admin e administrador, sem repetir os indicadores do painel 3.0.
- Central da cliente com biblioteca digital, pedidos, perfil, segurança e ajuda.
- Biblioteca com busca, filtro, ordenação e download protegido.
- Página de cancelamento e reembolso reorganizada em quatro seções, com o prazo de 7 dias do artigo 49 do CDC.
- Prévias locais com dados fictícios para cada perfil.

### Preservado

- Baseline produtiva `3.0.0`.
- Layout dos dez módulos administrativos.
- Pix, webhook, RLS, PDFs assinados e MFA desativado.

## 3.0.0 — 2026-12-30

Publicação oficial do painel administrativo 3.0.

### Novas funcionalidades

- Painel administrativo 3.0 com o layout aprovado da `3.0.0-rc.2`.
- Dez módulos administrativos, respeitando as permissões de cada perfil.
- Identificação da versão `3.0.0` na loja, no login, no cadastro, no checkout e no painel.

### Alterações

- As regras administrativas de financeiro, histórico de permissões, cargos e conciliação passam a aceitar sessão autenticada AAL1, com MFA desativado.
- A interface deixa de bloquear o Financeiro só porque a sessão está em AAL1. A autorização continua no backend, por papel e permissão financeira.
- O GitHub Pages passa a publicar pelo workflow de GitHub Actions, depois dos testes obrigatórios.
- O carimbo de publicação usa a tentativa do workflow para continuar único em reexecuções, e os testes deixam de herdar as variáveis do GitHub Actions.

### Preservado

- Contas e acessos existentes.
- Layout aprovado da RC2.
- Pix automático, webhook, secrets, conciliação Asaas, PDFs e direitos de acesso.
- Sessão válida, RLS, papéis, restrições da proprietária e auditoria administrativa.
- Fatores TOTP existentes. O MFA permanece desativado.

## 3.0.0-rc.2 — 2026-12-30

Candidata local. Ainda não publicada.

### Correções

- O teste da apresentação da conta passa a reconhecer o gráfico **Atividades mais vendidas** do painel 3.0.
- O teste da compra confirmada passa a aceitar `conta.js?v=79`, já usado em Minha conta, inclusive com o identificador de build.
- O teste de exclusão de atividade passa a reconhecer o menu de ações do painel 3.0, no qual **Excluir** continua chamando a confirmação definitiva.
- Os textos do painel e da prévia passam a informar que o Pix automático está liberado em produção, após a homologação.

### Alterações técnicas

- O pipeline de publicação do GitHub Pages passa a gravar commit, ambiente e data em `version.json` e a aplicar o `buildId` nos arquivos CSS e JS.
- A prévia local continua marcada como `preview`, sem data de publicação.
- A homologação da RC2 endurece o pipeline: testes obrigatórios bloqueiam a publicação, cada release oficial recebe um `buildId` único associado ao commit, uma versão RC não pode ser publicada como `3.0.0`, e o artefato público exclui prévias, testes e arquivos de desenvolvimento.
- O procedimento de transição do GitHub Pages para GitHub Actions e o plano de rollback estão em `PUBLICACAO.md`.

### Preservado

- Layout 3.0 aprovado e refinamentos da `3.0.0-rc.1`.
- Fluxo produtivo de Pix homologado, webhook, autenticação, permissões e proteção dos PDFs.

## 3.0.0-rc.1 — 2026-12-30

Candidata local. Ainda não publicada.

### Novas funcionalidades

- Painel administrativo 3.0 com sidebar integrada, topbar e os dez módulos reorganizados.
- Identificação discreta da versão na loja, no login, no cadastro, no checkout e no painel.
- Seção **Informações do sistema** em Configurações, com botão para copiar o diagnóstico.

### Melhorias

- Logotipo da sidebar um pouco maior.
- Botão de recolher o menu em ícone, com tooltip e nome acessível.
- Ícones específicos nos indicadores.
- Gráficos de faturamento e vendas com eixos, datas, valores, unidade, tooltip e linhas de referência.
- Botões de exportação CSV mais compactos, com ícone de download.
- Versionamento centralizado e invalidação de cache pelo identificador do build.

### Correções

- O estado vazio do Suporte na prévia deixa de aparecer junto com a lista de chamados.
- Perfil, função e Sair permanecem acessíveis com o menu recolhido e no menu móvel.

### Alterações técnicas

- `version.json` passa a ser a fonte única da versão, do build, do commit e do ambiente.
- CSS e JavaScript passam a usar o `buildId` na query string.
- O navegador consulta `version.json` sem cache para saber se existe build mais recente.
- A atualização não recarrega a página durante um pagamento Pix nem descarta o carrinho.

### Referência

- Commit de base da produção conhecida: `998eb16229d34475ac58299662130c90c8a7f9d4`
- Tag prevista, ainda não criada: `v3.0.0`
