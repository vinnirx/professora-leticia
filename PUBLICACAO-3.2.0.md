# Publicação da versão 3.2.0

Documento interno. Nada aqui autoriza publicação.

## Ordem obrigatória

1. Confirmar o backup em `Documents/Projetos/backups-candidatas/producao-3.1.1-pre-3.2.0-20261231`.
2. Publicar o site 3.2.0 só depois dos testes e da autorização. A 3.1.1 continua no ar até lá.
3. Aplicar `supabase/migracao-preservar-acervo.sql`. A função antiga de download continua lendo `atividades.arquivo` das atividades publicadas.
4. Publicar `link-download` com `arquivo_para_download` e fallback para a leitura antiga.
5. Conferir download de atividade publicada e de atividade arquivada com direito ativo.
6. Recuperar as capas só com autorização própria, pelo procedimento de `RECUPERACAO-ACERVO.md`.

Não publicar a função nova antes da migration se o fallback for removido. Com o fallback atual, a função nova ainda atende atividade publicada mesmo antes da RPC. Atividade arquivada só volta a baixar depois da migration e da função nova.

Pagamentos pendentes já existentes continuam no fluxo atual de confirmação. A migration não altera Pix, webhook nem conciliação. Nova compra de atividade arquivada permanece bloqueada.

## O que esta ordem preserva

- Pedidos, pagamentos e direitos existentes e os criados depois da publicação.
- PDFs no Storage privado.
- Download das atividades publicadas durante a troca.

## Rollback

1. Republicar a `link-download` da 3.1.1 preservada no backup.
2. Aplicar `supabase/reverter-preservar-acervo.sql`, que remove as RPCs novas, o gatilho de exclusão e restaura `apagar_atividade_sem_venda` com as permissões da 3.1.1.
3. Não apagar pedido, pagamento, direito, PDF nem capa.
4. Não desfazer capas recuperadas, se essa etapa já tiver sido autorizada e executada.
