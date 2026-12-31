# Rollback da versão 3.2.0

Documento interno. A produção atual continua na 3.1.1 até nova autorização.

## Baseline

- Produção atual: 3.1.1, tag `v3.1.1`, commit `14db668f3598500afb7063fdc2c333b0efe7b5e1`.
- Função publicada: backup `link-download-3.1.1.ts`.
- Definições atuais: backup `definicoes-funcoes.sql`.

## Passos

1. Republicar o site 3.1.1.
2. Republicar `link-download` da 3.1.1.
3. Aplicar `supabase/reverter-preservar-acervo.sql`.
4. Conferir que `arquivo_para_download` e `materiais_adquiridos` deixaram de existir.
5. Conferir que pedidos, pagamentos e direitos continuam no banco.

O rollback não apaga compras feitas depois da publicação da 3.2.0. Também não recria `adicao-50` e não remove PDF.
