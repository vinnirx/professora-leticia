# Publicação da versão 3.2.0

Documento interno. Nada aqui autoriza publicação.

## Ordem obrigatória

1. Confirmar a leitura privilegiada dos cadastros, capas, PDFs, pedidos, pagamentos e direitos.
2. Publicar o site só depois dos testes e da autorização. O site 3.1.1 continua no ar até lá.
3. Aplicar `supabase/migracao-preservar-acervo.sql`. A função antiga de download continua lendo `atividades.arquivo` das atividades publicadas.
4. Publicar `link-download` com `arquivo_para_download` e fallback para a leitura antiga, caso a RPC ainda não esteja no cache.
5. Conferir download de atividade publicada e de atividade arquivada com direito ativo.

Não publicar a função nova antes da migration se o fallback for removido. Com o fallback atual, a função nova ainda atende atividade publicada mesmo antes da RPC. Atividade arquivada só volta a baixar depois da migration e da função nova.

## O que esta ordem preserva

- Pedidos, pagamentos e direitos existentes.
- PDFs e capas no Storage.
- Download das atividades publicadas durante a troca.

## Rollback

1. Republicar a `link-download` da 3.1.1.
2. Aplicar `supabase/reverter-preservar-acervo.sql`, que restaura `apagar_atividade_sem_venda`.
3. Não apagar pedido, pagamento, direito, PDF nem capa.
