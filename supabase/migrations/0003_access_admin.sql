-- PeachOrganizer · área administrativa de acessos
-- Rode no SQL Editor do Supabase depois da 0002.
--
-- Níveis (tbl_users.ds_role), do maior para o menor:
--   owner = Proprietário   só é definido aqui no banco; o app nunca grava nem altera
--   admin = Administrador  libera e remove o acesso de outras pessoas pela tela /admin
--   user  = Membro         usa o sistema, sem acesso à administração
-- Cada pessoa tem os próprios dados (uma carteira por pessoa). Nenhuma tabela nova:
-- todas continuam com RLS ligado e sem políticas, porque o app acessa o banco só pelo
-- servidor (service role) e a chave anon não lê nem grava nada.

begin;

-- ---------------------------------------------------------------------------
-- 1. E-mails sempre em minúsculas, para "Fulana@Gmail.com" e "fulana@gmail.com"
--    não virarem duas pessoas. Junto com o unique de ds_email, isso garante um
--    cadastro por e-mail sem diferenciar maiúsculas.
-- ---------------------------------------------------------------------------

update tbl_allowed_users a set ds_email = lower(a.ds_email)
where a.ds_email <> lower(a.ds_email)
  and not exists (select 1 from tbl_allowed_users b where b.ds_email = lower(a.ds_email));

update tbl_users a set ds_email = lower(a.ds_email)
where a.ds_email <> lower(a.ds_email)
  and not exists (select 1 from tbl_users b where b.ds_email = lower(a.ds_email));

-- NOT VALID: vale para linhas novas e editadas. Se sobrou algum e-mail repetido com
-- maiúsculas (o update acima pula esses), a linha antiga fica como está.
alter table tbl_allowed_users
  add constraint tbl_allowed_users_ds_email_lower_check
  check (ds_email = lower(ds_email)) not valid;

alter table tbl_users
  add constraint tbl_users_ds_email_lower_check
  check (ds_email = lower(ds_email)) not valid;

-- ---------------------------------------------------------------------------
-- 2. Nível Proprietário: ds_role passa a aceitar 'owner'
-- ---------------------------------------------------------------------------

do $$
declare
  v_con text;
begin
  for v_con in
    select k.conname from pg_constraint k
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = any (k.conkey)
    where k.conrelid = 'public.tbl_users'::regclass and k.contype = 'c' and a.attname = 'ds_role'
  loop
    execute format('alter table tbl_users drop constraint %I', v_con);
  end loop;
end;
$$;

alter table tbl_users
  add constraint tbl_users_ds_role_check check (ds_role in ('owner', 'admin', 'user'));

-- ---------------------------------------------------------------------------
-- 3. Tornar-se Proprietário: troque o e-mail abaixo pelo seu e-mail do Google.
--    Este é o único jeito de definir o nível owner. Para tirar, rode um UPDATE
--    voltando ds_role para 'admin'.
-- ---------------------------------------------------------------------------

do $$
declare
  v_email text := 'seu-email@gmail.com';
begin
  if v_email = 'seu-email@gmail.com' then
    raise warning 'e-mail do proprietário não foi trocado; ninguém virou proprietário';
    return;
  end if;

  update tbl_allowed_users set ds_invite_status = 'accepted' where ds_email = lower(v_email);
  if not found then
    insert into tbl_allowed_users (ds_email, ds_invite_status) values (lower(v_email), 'accepted');
  end if;

  update tbl_users set ds_role = 'owner' where ds_email = lower(v_email);
  if not found then
    insert into tbl_users (ds_email, ds_role) values (lower(v_email), 'owner');
  end if;
end;
$$;

commit;
