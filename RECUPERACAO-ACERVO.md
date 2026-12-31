# Recuperação do acervo de atividades fora da loja

Documento interno da candidata 3.2.0. Nada aqui foi aplicado em produção.

## Organização

- Baseline oficial: 3.1.1, commit `14db668f3598500afb7063fdc2c333b0efe7b5e1`.
- Branch local: `feature/3.2.0-preservacao-acervo`.
- Cópia recuperada: `Documents/Projetos/candidata-3.2.0`.
- Backup da candidata: `Documents/Projetos/backups-candidatas/candidata-3.2.0-recuperada-20261231-110821`.
- Backup da produção 3.1.1: `Documents/Projetos/backups-candidatas/producao-3.1.1-pre-3.2.0-20261231`.
- Função publicada preservada: `link-download-3.1.1.ts` nesse backup.

## Capas locais validadas

| Cadastro original | Arquivo local | Tipo real | Vínculo previsto | Situação após recuperação |
| --- | --- | --- | --- | --- |
| adicao | `img/capa-adicao.png` | PNG | capa do cadastro `adicao` | Continua arquivada |
| silabas | `img/capa-silabas.png` | JPEG, apesar da extensão `.png` | capa do cadastro `silabas` | Continua arquivada |
| celulas | `img/capa-celulas.jpg` | JPEG | capa do cadastro `celulas` | Continua arquivada |
| resolver-problemas | `img/capa-resolver-problemas.jpg` | JPEG | capa do cadastro `resolver-problemas` | Continua arquivada |
| adicao-50 | `img/capa-adicao-50.jpg` | JPEG | nenhum cadastro agora | Não recriar e não vender |

Os PDFs existentes não serão substituídos nem reenviados.

## Procedimento futuro das capas

Só depois de autorização explícita:

1. Confirmar que `adicao`, `silabas`, `celulas` e `resolver-problemas` continuam arquivadas e com `capa` vazia.
2. Enviar cada arquivo local ao bucket `capas` com nome único `{id}-{instante}.{extensao}`.
3. Não sobrescrever objeto já existente.
4. Aplicar `supabase/recuperar-capas-acervo.sql` com os endereços reais, somente se `capa` ainda estiver vazia.
5. Conferir a biblioteca de quem já comprou. A loja continua sem essas atividades.
6. Não enviar de novo os PDFs.

## adicao-50

O PDF `adicao-50/situacoes-problema-adicao-ate-50.pdf` permanece no Storage privado. A capa local permanece em `img/capa-adicao-50.jpg`. Não há cadastro, pedido nem direito. Não recriar automaticamente e não disponibilizar para venda.

Se a proprietária pedir a recuperação:

1. Recriar o cadastro com o identificador original `adicao-50`.
2. Vincular o PDF já existente, sem reenviar o arquivo.
3. Enviar a capa local com nome único.
4. Manter a atividade arquivada até nova decisão de republicação.
5. Não gerar cobrança e não alterar pedidos de outros materiais.

## Pendências

- Capas ainda não enviadas ao Storage.
- Migration e `link-download` ainda não publicados.
- A 3.2.0 aguarda autorização explícita.
