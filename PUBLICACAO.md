# Publicação da versão 3.0.0

Este documento descreve a transição do GitHub Pages para GitHub Actions, o bloqueio de candidatas RC e o rollback para o último build estável.

A publicação oficial usa GitHub Actions, após os testes obrigatórios.

## Estado atual

- Produção: `origin/main` em `998eb16229d34475ac58299662130c90c8a7f9d4`
- Publicação atual: GitHub Pages a partir da branch `main`, pasta raiz
- Versão oficial: `3.0.0`
- Tag oficial prevista: `v3.0.0`, ainda não criada
- Pix automático produtivo: homologado e preservado

## O que o pipeline passa a garantir

1. O job `testes` executa `scripts/testes-obrigatorios.mjs`. Qualquer falha impede o job `publicar`.
2. Uma versão com `-rc.` não pode ser carimbada nem publicada como release oficial.
3. A publicação oficial gera `buildId` no formato `versão-commit-execução-tentativa`, por exemplo `3.0.0-998eb16229d3-184729183-1`. A tentativa do workflow entra no identificador para reexecuções do mesmo run continuarem únicas. A versão semântica permanece em `versao`.
4. O artefato enviado ao Pages é a pasta `dist`, sem prévias, testes, scripts, `supabase`, workflows ou arquivos de exemplo.
5. `scripts/verificar-artefato.mjs` recusa o envio se encontrar esses itens ou padrões de segredo.

## Transição do GitHub Pages para GitHub Actions

Fazer somente depois da aprovação final, nesta ordem:

1. Confirmar que a versão em `version.json` é `3.0.0`, sem sufixo RC.
2. Confirmar o commit aprovado e criar a tag `v3.0.0` somente com autorização.
3. Enviar o código para `main` somente com autorização.
4. No repositório, abrir **Settings → Pages**.
5. Em **Build and deployment**, trocar **Source** de **Deploy from a branch** para **GitHub Actions**.
6. Acompanhar o workflow **Publicar GitHub Pages**.
7. Conferir `https://inclusaonocotidiano.com.br/version.json`: `versao` `3.0.0`, `ambiente` `producao`, `commit` igual ao publicado e `buildId` contendo o commit.
8. Conferir loja, login, checkout Pix e painel autenticado, sem gerar cobrança de teste em produção salvo autorização específica.

Enquanto a origem continuar em **Deploy from a branch**, o workflow novo não substitui o site publicado.

## Procedimento da versão oficial 3.0.0

1. Homologar a RC2 no painel autenticado local, com os perfis proprietária e administrador.
2. Aprovar layout, módulos, permissões e o fluxo Pix já homologado.
3. Alterar `version.json` e os textos de versão de `3.0.0-rc.2` para `3.0.0`.
4. Atualizar `CHANGELOG.md` com a seção `3.0.0`.
5. Executar `node scripts/testes-obrigatorios.mjs`.
6. Pedir autorização para push, troca da origem do Pages e criação da tag `v3.0.0`.
7. Publicar pelo workflow e validar o `version.json` público.

## Rollback para o último build estável

Último build estável conhecido: `998eb16229d34475ac58299662130c90c8a7f9d4`.

Se a publicação por Actions falhar ou o site ficar inconsistente:

1. Não criar cobrança e não alterar secrets, webhook, RLS ou PDFs.
2. Em **Settings → Pages**, voltar **Source** para **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Se `main` já não estiver no commit estável, republicar o conteúdo de `998eb16229d34475ac58299662130c90c8a7f9d4` somente com autorização.
4. Conferir `https://inclusaonocotidiano.com.br/` e o checkout Pix.
5. Manter as prévias locais 2.1, 3.0, RC1 e RC2 intactas para comparação.

O rollback do Pix, se algum dia for necessário, continua sendo a retirada de `ASAAS_PRODUCAO_LIBERADA`. Essa ação não faz parte desta publicação do painel.
