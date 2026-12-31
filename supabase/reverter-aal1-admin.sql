-- NÃO APLICAR em produção sem autorização expressa.
-- Devolve a exigência de AAL2 em pode_ver_financeiro, motivo_proprietaria,
-- definir_papel e definir_financeiro, no estado atual de produção.
-- Não altera sou_admin nem motivo_dona_atividade, que já aceitam AAL1.
-- Não apaga conta, pedido, PDF, auditoria nem fator TOTP.
-- Não mexe em Pix, webhook, secrets nem Auth.

create or replace function public.pode_ver_financeiro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.perfis
    where id = auth.uid()
      and (
        papel in ('owner', 'super_admin')
        or (papel = 'admin' and acesso_financeiro)
      )
  )
  and public.sessao_ainda_valida()
  and coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

revoke all on function public.pode_ver_financeiro() from public, anon;
grant execute on function public.pode_ver_financeiro() to authenticated;

create or replace function public.motivo_proprietaria()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() is distinct from public.id_proprietaria() then
    return 'Sem permissão.';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') is distinct from 'aal2' then
    return 'Confirme o segundo fator para continuar.';
  end if;
  if not public.sessao_ainda_valida() then
    return 'Esta sessão não está mais ativa.';
  end if;
  return '';
end;
$$;

revoke all on function public.motivo_proprietaria() from public, anon, authenticated;

create or replace function public.definir_papel(alvo uuid, novo_papel text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  autor uuid := auth.uid();
  dona uuid := public.id_proprietaria();
  autor_papel text;
  alvo_papel text;
  emitido numeric;
  recente boolean;
  mensagem text := '';
begin
  if autor is null then
    raise exception 'Entre na conta para continuar.';
  end if;
  if alvo is null or novo_papel is null or novo_papel not in ('cliente', 'admin', 'super_admin') then
    raise exception 'Pedido inválido.';
  end if;
  select papel into autor_papel from public.perfis where id = autor;
  select papel into alvo_papel from public.perfis where id = alvo;
  if alvo_papel is null then
    raise exception 'Usuário não encontrado.';
  end if;

  emitido := nullif(auth.jwt() ->> 'iat', '')::numeric;
  recente := emitido is not null and extract(epoch from now()) - emitido < 300;

  if coalesce(auth.jwt() ->> 'aal', '') is distinct from 'aal2' then
    mensagem := 'Confirme o segundo fator para continuar.';
  elsif not public.sessao_ainda_valida() then
    mensagem := 'Esta sessão não está mais ativa.';
  elsif autor = alvo then
    mensagem := 'Você não pode alterar o próprio cargo.';
  elsif alvo = dona or alvo_papel = 'owner' or novo_papel = 'owner' then
    mensagem := 'A proprietária não pode ser alterada.';
  elsif autor is distinct from dona and autor_papel is distinct from 'super_admin' then
    mensagem := 'Sem permissão.';
  elsif autor_papel = 'super_admin' and (alvo_papel = 'super_admin' or novo_papel = 'super_admin') then
    mensagem := 'Só a proprietária altera Super Admin.';
  elsif autor_papel = 'super_admin' and novo_papel not in ('admin', 'cliente') then
    mensagem := 'Sem permissão.';
  elsif autor = dona and (novo_papel = 'super_admin' or alvo_papel = 'super_admin') and not recente then
    mensagem := 'Confirme sua senha de novo para alterar Super Admin.';
  end if;

  if mensagem <> '' then
    insert into public.auditoria_permissoes (
      executado_por, afetado, papel_anterior, papel_novo, operacao, resultado, detalhe
    ) values (
      autor, alvo, alvo_papel, novo_papel, 'definir_papel', 'negado', mensagem
    );
    return jsonb_build_object('ok', false, 'mensagem', mensagem);
  end if;

  perform set_config('app.alterar_cargo', 'sim', true);
  update public.perfis
  set
    papel = novo_papel,
    acesso_financeiro = case
      when novo_papel = 'super_admin' then true
      when novo_papel = 'cliente' then false
      else false
    end
  where id = alvo;
  perform set_config('app.alterar_cargo', '', true);

  insert into public.auditoria_permissoes (
    executado_por, afetado, papel_anterior, papel_novo, operacao, resultado, detalhe
  ) values (
    autor, alvo, alvo_papel, novo_papel, 'definir_papel', 'sucesso', ''
  );
  return jsonb_build_object('ok', true, 'mensagem', '');
end;
$$;

revoke all on function public.definir_papel(uuid, text) from public, anon;
grant execute on function public.definir_papel(uuid, text) to authenticated;

create or replace function public.definir_financeiro(alvo uuid, ligado boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  autor uuid := auth.uid();
  dona uuid := public.id_proprietaria();
  autor_papel text;
  alvo_papel text;
  mensagem text := '';
begin
  if autor is null then
    raise exception 'Entre na conta para continuar.';
  end if;
  if alvo is null or ligado is null then
    raise exception 'Pedido inválido.';
  end if;
  select papel into autor_papel from public.perfis where id = autor;
  select papel into alvo_papel from public.perfis where id = alvo;
  if alvo_papel is null then
    raise exception 'Usuário não encontrado.';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') is distinct from 'aal2' then
    mensagem := 'Confirme o segundo fator para continuar.';
  elsif not public.sessao_ainda_valida() then
    mensagem := 'Esta sessão não está mais ativa.';
  elsif autor = alvo then
    mensagem := 'Você não pode alterar o próprio cargo.';
  elsif alvo = dona or alvo_papel = 'owner' or alvo_papel = 'super_admin' then
    mensagem := 'Esse cargo já inclui o financeiro.';
  elsif alvo_papel is distinct from 'admin' then
    mensagem := 'O financeiro específico vale para administrador comum.';
  elsif autor is distinct from dona and autor_papel is distinct from 'super_admin' then
    mensagem := 'Sem permissão.';
  end if;
  if mensagem <> '' then
    insert into public.auditoria_permissoes (
      executado_por, afetado, papel_anterior, papel_novo, operacao, resultado, detalhe
    ) values (
      autor, alvo, alvo_papel, alvo_papel, 'definir_financeiro', 'negado', mensagem
    );
    return jsonb_build_object('ok', false, 'mensagem', mensagem);
  end if;
  perform set_config('app.alterar_cargo', 'sim', true);
  update public.perfis set acesso_financeiro = ligado where id = alvo;
  perform set_config('app.alterar_cargo', '', true);
  insert into public.auditoria_permissoes (
    executado_por, afetado, papel_anterior, papel_novo, operacao, resultado, detalhe
  ) values (
    autor, alvo, alvo_papel, alvo_papel, 'definir_financeiro', 'sucesso',
    case when ligado then 'financeiro ligado' else 'financeiro desligado' end
  );
  return jsonb_build_object('ok', true, 'mensagem', '');
end;
$$;

revoke all on function public.definir_financeiro(uuid, boolean) from public, anon;
grant execute on function public.definir_financeiro(uuid, boolean) to authenticated;
