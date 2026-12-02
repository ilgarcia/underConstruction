-- PeachOrganizer · confirmação de conta por e-mail
-- Rode no SQL Editor do Supabase depois da 0003.
--
-- Fluxo: o admin libera um e-mail na tela /admin, a linha nasce com status 'pending' e a
-- pessoa recebe um e-mail com um link de confirmação. Ao confirmar, o status vira
-- 'accepted' e o login com o Google passa a funcionar (o signIn só aceita 'accepted').
--
-- O token do link nunca é guardado em texto: só o hash SHA-256 dele. Quem lê o banco
-- não consegue montar um link válido.

begin;

alter table tbl_allowed_users
  add column if not exists ds_confirm_token_hash text,
  add column if not exists dt_confirm_expires timestamptz,
  add column if not exists dt_invite_sent timestamptz,
  add column if not exists dt_confirmed timestamptz;

-- Um hash aponta para uma linha só, e a busca pelo link fica indexada
create unique index if not exists tbl_allowed_users_ds_confirm_token_hash_key
  on tbl_allowed_users (ds_confirm_token_hash)
  where ds_confirm_token_hash is not null;

commit;
