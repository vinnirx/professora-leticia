-- NÃO APLICAR em produção sem autorização específica.
-- Preserva o acervo de quem já comprou quando a atividade é arquivada.
-- Não apaga pedido, cobrança, direito, PDF, capa nem histórico.
-- Não gera cobrança nova.
-- Reversão: supabase/reverter-preservar-acervo.sql

create or replace function public.arquivo_para_download(atividade text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.pode_baixar(atividade) then (
      select nullif(trim(arquivo), '')
      from public.atividades
      where id = atividade
    )
    else null
  end;
$$;

revoke all on function public.arquivo_para_download(text) from public, anon;
grant execute on function public.arquivo_para_download(text) to authenticated;

create or replace function public.materiais_adquiridos()
returns table (
  id text,
  titulo text,
  preco numeric,
  arquivo text,
  resumo text,
  explicacao text,
  uso text,
  inclui text,
  habilidades text,
  destaque boolean,
  area text,
  tema text,
  capa text,
  informacoes jsonb,
  arquivo_anterior text,
  arquivada_em timestamptz,
  publicada_em timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    a.id,
    a.titulo,
    a.preco,
    a.arquivo,
    a.resumo,
    a.explicacao,
    a.uso,
    a.inclui,
    a.habilidades,
    a.destaque,
    a.area,
    a.tema,
    a.capa,
    a.informacoes,
    a.arquivo_anterior,
    a.arquivada_em,
    a.publicada_em
  from public.atividades a
  where auth.uid() is not null
    and (
      public.sou_admin()
      or exists (
        select 1
        from public.direitos_acesso d
        where d.usuario_id = auth.uid()
          and d.atividade_id = a.id
          and d.revogado_em is null
      )
      or exists (
        select 1
        from public.pedidos p
        where p.usuario_id = auth.uid()
          and p.atividade_id = a.id
          and p.status = 'pago'
      )
    );
$$;

revoke all on function public.materiais_adquiridos() from public, anon;
grant execute on function public.materiais_adquiridos() to authenticated;

create or replace function public.impedir_apagar_atividade_vinculada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.pedidos where atividade_id = old.id)
     or exists (select 1 from public.direitos_acesso where atividade_id = old.id)
     or exists (
       select 1
       from public.cobrancas c
       where exists (
         select 1 from public.pedidos p
         where p.atividade_id = old.id
           and p.txid = c.txid
       )
     ) then
    raise exception 'Esta atividade tem compra vinculada. O cadastro, o PDF e a capa permanecem.';
  end if;
  return old;
end;
$$;

drop trigger if exists impedir_apagar_atividade_vinculada on public.atividades;
create trigger impedir_apagar_atividade_vinculada
before delete on public.atividades
for each row execute function public.impedir_apagar_atividade_vinculada();

create or replace function public.apagar_atividade_sem_venda(atividade text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  motivo text := public.motivo_dona_atividade();
  item public.atividades;
  vendas integer;
  direitos integer;
  cobrancas integer;
begin
  if motivo <> '' then
    return jsonb_build_object('ok', false, 'mensagem', motivo);
  end if;
  select * into item from public.atividades where id = atividade;
  if not found then
    return jsonb_build_object('ok', false, 'mensagem', 'Atividade não encontrada.');
  end if;
  select count(*) into vendas from public.pedidos where atividade_id = atividade;
  select count(*) into direitos from public.direitos_acesso where atividade_id = atividade;
  select count(*) into cobrancas
  from public.cobrancas c
  where exists (
    select 1 from public.pedidos p
    where p.atividade_id = atividade
      and p.txid = c.txid
  );
  if vendas > 0 or direitos > 0 or cobrancas > 0 then
    return jsonb_build_object(
      'ok', false,
      'mensagem', 'Esta atividade já tem venda, cobrança ou download. O cadastro e o PDF permanecem.'
    );
  end if;
  return jsonb_build_object(
    'ok', false,
    'mensagem', 'A exclusão física foi bloqueada. Arquive a atividade para tirá-la da loja e preservar o acervo.'
  );
end;
$$;

revoke all on function public.apagar_atividade_sem_venda(text) from public, anon;
grant execute on function public.apagar_atividade_sem_venda(text) to authenticated;

notify pgrst, 'reload schema';
