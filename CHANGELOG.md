# Histórico de versões

O versionamento segue Semantic Versioning (`MAJOR.MINOR.PATCH`).
A fonte única da versão em execução é `version.json`.

A versão oficial publicada é a `3.2.2`. A tag correspondente é `v3.2.2`.
A baseline de rollback desta publicação é a `3.2.1`, tag `v3.2.1`, commit `e6a0eb7cfef68986fa8384da21d29ef78940ce66`.

## 3.2.2 — 2027-01-02

Publicação oficial da padronização do menu de Atividades. Preparada na branch `feature/3.2.2-padronizacao-menu-atividades` a partir da 3.2.1.

### Alterações

- O menu de Atividades passa a usar o mesmo dropdown vertical de Materiais.
- Coordenação Motora, Colagem e Cores aparecem em lista, sem cards coloridos, ilustrações internas ou o título “Escolha uma subcategoria”.
- O dropdown abre abaixo do ícone de Atividades, com o mesmo fundo, largura, tipografia, sombra e interação de Materiais.
- Apenas um menu de navegação permanece aberto por vez. O fechamento continua pelo clique fora e pela tecla Escape.
- A página de Atividades filtra as subcategorias pela mesma lista vertical.

### Preservado

- Menu de Materiais, categorias e temas já existentes.
- As três subcategorias, a busca, os filtros, a paginação e a mensagem de categoria sem materiais.
- Cadastro e edição no painel, área do cliente, acervo adquirido, Pix, autenticação e identidade visual da loja.

## 3.2.1 — 2026-12-31

Publicação oficial do refinamento da área do cliente e das subcategorias Coordenação Motora, Colagem e Cores. Preparada na branch `feature/3.2.1-refinamento-area-cliente` a partir da 3.2.0.

### Alterações

- Ao clicar em Atividades na página inicial, a loja mostra as subcategorias Coordenação Motora, Colagem e Cores.
- A página de Atividades passa a filtrar o catálogo por essas subcategorias, com busca, filtros e paginação.
- O painel permite escolher Atividades e a subcategoria no cadastro e na edição.
- Subcategoria sem material publicado mostra: Em breve, novos materiais nesta categoria!
- A homologação local libera as capas do Storage em `http://127.0.0.1:54321`. A política de imagens da produção permanece `https://*.supabase.co`.
- O índice navegável da prévia 3.2.1 reúne a loja, as subcategorias, a área do cliente e o painel.
- O botão Sair do cabeçalho da conta fica compacto no canto superior direito, com ícone.
- Avatar, cargo, saudação e descrição ficam alinhados, com menos espaço vertical.
- Os indicadores de materiais, pedidos e compras confirmadas ganham ícones discretos e o mesmo alinhamento.
- Os cards da biblioteca passam a ter capa padronizada, categoria, título, formato, páginas quando existirem, disponibilidade e botão Baixar PDF alinhado.
- Materiais arquivados com direito ativo aparecem iguais aos publicados.
- A Central de ajuda padroniza os seis cards, o formulário e o histórico em mensagens do cliente e da equipe.
- Meus pedidos e Meu perfil seguem o mesmo padrão visual das outras abas.

### Preservado

- Fundo creme, logotipo, tipografia, botões e identidade da loja.
- Categorias e temas já existentes em Materiais.
- Painel administrativo, Pix, Asaas, webhook, autenticação, pedidos, pagamentos, direitos, PDFs e capas.
- Acesso aos materiais já adquiridos, inclusive quando a atividade está arquivada.
- Valores e cálculos dos indicadores.
- Histórico de atendimento e regras atuais de resposta, inclusive em solicitações resolvidas.

## 3.2.0 — 2026-12-31

Publicação oficial da gestão e preservação do acervo digital. Preparada na branch `feature/3.2.0-preservacao-acervo` a partir da 3.1.1.

### Alterações

- A ação Excluir da lista de atividades passa a ser Arquivar atividade.
- A aba Arquivadas permite republicar a atividade.
- A biblioteca lê os materiais adquiridos mesmo quando a atividade está arquivada.
- O download usa `arquivo_para_download` e mantém fallback para a leitura da 3.1.1.
- A exclusão física de cadastro fica bloqueada.
- Pedidos, pagamentos, direitos, PDF e capa permanecem.

### Preservado

- Fundo creme, Central de Ajuda, formulários, versão única no rodapé e prazo de 7 dias da 3.1.1.
- Painel administrativo 3.0, autenticação, Pix, webhook e RLS da vitrine.

### Recuperação do acervo

- Capas de `adicao`, `silabas`, `celulas` e `resolver-problemas` vinculadas aos cadastros originais.
- A capa de `silabas` foi publicada como JPEG, com o MIME type correto.
- Essas quatro atividades permanecem arquivadas.
- `adicao-50` permanece sem cadastro, fora de venda, com PDF e capa local preservados.
- Os PDFs existentes não foram reenviados.

## 3.1.1 — 2026-12-31

Publicação oficial do fundo creme, da nova Central de Ajuda e dos ajustes institucionais aprovados.

### Alterações

- O fundo principal, o cabeçalho e o rodapé passam a usar o creme suave `#FFF9F0`, centralizado na variável `--fundo`.
- Os cards de materiais permanecem brancos.
- O banner principal, o logotipo, os ícones, os botões e a paleta atual foram preservados.
- Os avisos provisórios de revisão jurídica saíram da interface pública de Termos de uso, Política de privacidade e Cancelamento e reembolso.
- O card provisório Identificação saiu da página de Cancelamento e reembolso. Os dois cards restantes ficam lado a lado no desktop.
- A Central de ajuda em Minha conta passa a ocupar a largura disponível, com seis cards de orientação, formulário à esquerda e histórico de protocolos à direita no desktop.
- Os campos de Minha conta, entrar e criar conta ganharam altura, borda e seletor padronizados. O pedido da solicitação continua opcional e pode ser escolhido entre os pedidos já carregados da conta.
- A versão duplicada abaixo do conteúdo de Minha conta e das páginas de acesso saiu. O rodapé centralizado permanece como indicador público.
- A página de Cancelamento e reembolso passa a informar com clareza o prazo legal de 7 dias do direito de arrependimento.

### Pendências internas

- Os textos de Termos de uso, Política de privacidade e Cancelamento e reembolso continuam sem aprovação jurídica. A pendência fica só nesta documentação interna.
- A identificação legal obrigatória da fornecedora ainda precisa ser disponibilizada em área apropriada, quando a proprietária informar os dados. Nenhum CPF, CNPJ, endereço ou telefone foi inventado.
- Os direitos do consumidor na política de cancelamento e reembolso foram preservados.

### Preservado

- Painel administrativo 3.0 e o layout dos dez módulos.
- Funcionalidades, autenticação, Pix, webhook, RLS e PDFs.
- Produção anterior `3.1.0`, preservada como rollback.
- Validações autenticadas da Central de Ajuda e da conta continuam pendentes e não foram registradas como concluídas.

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
