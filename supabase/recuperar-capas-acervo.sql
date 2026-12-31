-- NÃO APLICAR em produção sem autorização específica.
-- Recupera somente o vínculo da capa no cadastro original.
-- Não republica a atividade, não recria adicao-50 e não mexe em PDF, pedido ou direito.
-- Só grava a capa quando o campo atual está vazio.

-- Os endereços abaixo são modelos. Na execução autorizada, use o nome único
-- gerado no envio, no formato {id}-{instante}.{extensao}.
-- Não sobrescreva objeto já existente no bucket capas.

update public.atividades
set capa = 'https://cjuiineqxulejxzlljjm.supabase.co/storage/v1/object/public/capas/adicao-RECUPERAR.png'
where id = 'adicao'
  and arquivada_em is not null
  and coalesce(trim(capa), '') = '';

update public.atividades
set capa = 'https://cjuiineqxulejxzlljjm.supabase.co/storage/v1/object/public/capas/silabas-RECUPERAR.jpg'
where id = 'silabas'
  and arquivada_em is not null
  and coalesce(trim(capa), '') = '';

update public.atividades
set capa = 'https://cjuiineqxulejxzlljjm.supabase.co/storage/v1/object/public/capas/celulas-RECUPERAR.jpg'
where id = 'celulas'
  and arquivada_em is not null
  and coalesce(trim(capa), '') = '';

update public.atividades
set capa = 'https://cjuiineqxulejxzlljjm.supabase.co/storage/v1/object/public/capas/resolver-problemas-RECUPERAR.jpg'
where id = 'resolver-problemas'
  and arquivada_em is not null
  and coalesce(trim(capa), '') = '';
