# Recuperação do acervo de atividades fora da loja

Documento interno da candidata 3.2.0. Nada aqui foi aplicado em produção.

## Organização

- Baseline oficial: 3.1.1, commit `14db668f3598500afb7063fdc2c333b0efe7b5e1`.
- Branch local: `feature/3.2.0-preservacao-acervo`.
- Cópia recuperada: `Documents/Projetos/candidata-3.2.0`.
- Backup: `Documents/Projetos/backups-candidatas/`.
- `/tmp` não é mais o local único da candidata.

## Leitura privilegiada de 31/12/2026

Consultas somente leitura no projeto `cjuiineqxulejxzlljjm`, papel `supabase_read_only_user`.

| ID | Cadastro | Situação | Capa no cadastro | PDF no Storage | Pedidos | Pagos | Direitos ativos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| adicao | Presente | Arquivada em 07/12/2026 | Vazia | `adicao/situacoes-problema-adicao.pdf` (5.177.057 bytes) | 1 | 1 | 1 |
| adicao-50 | Ausente | Sem linha em `atividades` | Sem cadastro | `adicao-50/situacoes-problema-adicao-ate-50.pdf` (4.918.618 bytes) | 0 | 0 | 0 |
| silabas | Presente | Arquivada em 18/12/2026 | Vazia | `silabas/infografico-separacao-de-silabas.pdf` (817.904 bytes) | 3 | 1 | 1 |
| celulas | Presente | Arquivada em 19/11/2026 | Vazia | `celulas/infografico-celulas-e-tipos-de-celulas.pdf` (2.073.059 bytes) | 5 | 2 | 2 |
| resolver-problemas | Presente | Arquivada em 07/12/2026 | Vazia | `resolver-problemas/resolver-problemas.pdf` (1.305.148 bytes) | 1 cancelado | 0 | 0 |

O bucket público `capas` contém só as capas atuais da loja e um arquivo de teste. As capas antigas continuam no repositório local, em `img/`.

`arquivo_para_download` e `materiais_adquiridos` ainda não existem em produção. `apagar_atividade_sem_venda` continua no comportamento da 3.1.1.

## Recuperação

- PDFs dos cinco IDs antigos permanecem no bucket privado `atividades`.
- Capas antigas precisam ser reenviadas ao cadastro, porque o campo `capa` está vazio e o bucket público não as lista.
- `adicao-50` precisa de recadastro se a atividade voltar à loja. O PDF não foi apagado.
- Pedidos, cobranças e direitos existentes devem permanecer intactos.
