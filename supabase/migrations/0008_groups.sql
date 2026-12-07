-- PeachOrganizer · grupos
-- Rode no SQL Editor do Supabase depois da 0007.
--
-- Um grupo junta pessoas que já têm conta no app para compartilhar a plataforma.
-- tbl_groups: o grupo, quem criou e os módulos que as pessoas do grupo podem abrir
--   (ds_modules guarda as chaves de helpers/groups.ts; a lista de módulos fica no código).
-- tbl_group_members: uma linha por pessoa e grupo. Começa 'pending' e vira 'accepted'
--   quando a pessoa clica no link do e-mail. ds_permission: 'edit' altera valores,
--   'view' só visualiza. O token do link fica só como hash, como em tbl_allowed_users.

create table tbl_groups (
  id_group uuid primary key default gen_random_uuid(),
  ds_name text not null check (char_length(ds_name) between 1 and 60),
  id_creator_user uuid not null references tbl_users (id_user) on delete cascade,
  ds_modules text[] not null default '{}',
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table tbl_group_members (
  id_group_member uuid primary key default gen_random_uuid(),
  id_group uuid not null references tbl_groups (id_group) on delete cascade,
  id_user uuid not null references tbl_users (id_user) on delete cascade,
  ds_permission text not null default 'view' check (ds_permission in ('edit', 'view')),
  ds_status text not null default 'pending' check (ds_status in ('pending', 'accepted')),
  id_invited_by uuid references tbl_users (id_user) on delete set null,
  ds_confirm_token_hash text unique,
  dt_confirm_expires timestamptz,
  dt_invite_sent timestamptz,
  dt_confirmed timestamptz,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_group, id_user)
);

-- O unique (id_group, id_user) já serve para buscar por grupo; este é para "meus grupos"
create index idx_group_members_user on tbl_group_members (id_user);
create index idx_groups_creator on tbl_groups (id_creator_user);

create trigger trg_tbl_groups_dt_updated before update on tbl_groups
  for each row execute function fn_set_dt_updated();

create trigger trg_tbl_group_members_dt_updated before update on tbl_group_members
  for each row execute function fn_set_dt_updated();

-- Mesmo padrão das outras tabelas: RLS ligado e sem políticas (só a service role acessa)
alter table tbl_groups enable row level security;
alter table tbl_group_members enable row level security;
