# Rollback da versão 3.1.1 para a produção 3.1.0

Nenhum rollback deve ser executado sem necessidade. A baseline de retorno é a 3.1.0.

## Baseline de rollback

- Versão: `3.1.0`
- Tag: `v3.1.0`
- Commit: `ef2436bc8fe8727c5e66baff99d6010f81bab82b`
- `buildId`: `3.1.0-ef2436bc8fe8-52892489115-1`
- Site: https://inclusaonocotidiano.com.br

## Baseline anterior preservada

- Versão: `3.0.0`
- Tag: `v3.0.0`
- Commit: `85ddb1b8d3cad753771e4a10fcf97b21dddf604d`

## Se a 3.1.1 precisar voltar

1. Não gerar cobrança.
2. Não alterar Asaas, Pix, webhook, RLS, autenticação, secrets ou PDFs.
3. Republicar o commit `ef2436bc8fe8727c5e66baff99d6010f81bab82b` da tag `v3.1.0` pelo GitHub Actions.
4. Conferir `https://inclusaonocotidiano.com.br/version.json` e o rodapé público.
5. A origem do GitHub Pages permanece em GitHub Actions.

A versão 3.1.1 é só visual e institucional. O rollback do site não exige migration.
