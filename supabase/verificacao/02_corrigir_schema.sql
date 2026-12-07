-- PeachOrganizer · correção do schema (idempotente, não apaga dados)
-- Pode rodar quantas vezes quiser, em banco vazio ou com parte das tabelas.
-- O que ele faz: cria o que falta (tabelas, colunas, chaves, checks, índices,
-- triggers, RLS) e ajusta o que difere. Nunca usa DROP TABLE, DROP COLUMN ou DELETE.
--
-- ANTES DE RODAR: troque 'seu-email@gmail.com' (lá no fim) pelo seu e-mail do Google.
-- Esse e-mail fica liberado e com o nível Proprietário (owner), que só se define pelo banco.
-- Depois de rodar, rode de novo o 01_verificar_schema.sql para conferir.

begin;

create extension if not exists pgcrypto;

create or replace function fn_set_dt_updated()
returns trigger
language plpgsql
as $$
begin
  new.dt_updated = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. Tabelas que não existem (definição completa, igual às migrations 0001 a 0009)
-- ---------------------------------------------------------------------------

create table if not exists tbl_allowed_users (
  id_allowed_user uuid primary key default gen_random_uuid(),
  ds_email text not null unique check (ds_email = lower(ds_email)),
  ds_invite_status text not null default 'pending'
    check (ds_invite_status in ('pending', 'accepted', 'revoked')),
  -- confirmação de conta por e-mail (migration 0004); o token só fica guardado como hash
  ds_confirm_token_hash text,
  dt_confirm_expires timestamptz,
  dt_invite_sent timestamptz,
  dt_confirmed timestamptz,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_users (
  id_user uuid primary key default gen_random_uuid(),
  ds_email text not null unique check (ds_email = lower(ds_email)),
  ds_name text,
  ds_role text not null default 'user' check (ds_role in ('owner', 'admin', 'user')),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_user_wallet (
  id_user_wallet uuid primary key default gen_random_uuid(),
  id_user uuid not null unique references tbl_users (id_user) on delete cascade,
  vl_balance numeric(14, 2) not null default 0,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_wallet_members (
  id_wallet_member uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  id_user uuid not null references tbl_users (id_user) on delete cascade,
  ds_permission text not null default 'view' check (ds_permission in ('view', 'edit')),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_user_wallet, id_user)
);

create table if not exists tbl_expenses (
  id_expense uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_description text not null,
  vl_amount numeric(14, 2) not null check (vl_amount >= 0),
  vl_day smallint not null check (vl_day between 1 and 31),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_extra_expenses (
  id_extra_expense uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_description text not null,
  vl_amount numeric(14, 2) not null check (vl_amount >= 0),
  vl_day smallint not null check (vl_day between 1 and 31),
  dt_start_month date not null default date_trunc('month', now())::date
    check (extract(day from dt_start_month) = 1),
  nr_months smallint check (nr_months is null or nr_months > 0),
  -- frequência anual (migration 0005): 'yearly' entra só no mês de dt_start_month, todo ano
  ds_frequency text not null default 'monthly',
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  constraint tbl_extra_expenses_ds_frequency_check check (ds_frequency in ('monthly', 'yearly')
    and (ds_frequency = 'monthly' or nr_months is null))
);

create table if not exists tbl_receivables (
  id_receivable uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_description text not null,
  vl_amount numeric(14, 2) not null check (vl_amount >= 0),
  vl_day smallint not null check (vl_day between 1 and 31),
  dt_start_month date not null default date_trunc('month', now())::date
    check (extract(day from dt_start_month) = 1),
  nr_months smallint check (nr_months is null or nr_months > 0),
  -- frequência anual (migration 0005): 'yearly' entra só no mês de dt_start_month, todo ano
  ds_frequency text not null default 'monthly',
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  constraint tbl_receivables_ds_frequency_check check (ds_frequency in ('monthly', 'yearly')
    and (ds_frequency = 'monthly' or nr_months is null))
);

create table if not exists tbl_credit_cards (
  id_credit_card uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_description text not null,
  vl_day smallint not null default 1 check (vl_day between 1 and 31),
  dt_day_closing smallint not null default 1 check (dt_day_closing between 1 and 31),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_credit_card_balances (
  id_credit_card_balance uuid primary key default gen_random_uuid(),
  id_credit_card uuid not null references tbl_credit_cards (id_credit_card) on delete cascade,
  ds_description text not null,
  vl_amount numeric(14, 2) not null check (vl_amount >= 0),
  vl_day smallint not null check (vl_day between 1 and 31),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_credit_card_invoices (
  id_credit_card_invoice uuid primary key default gen_random_uuid(),
  id_credit_card uuid not null references tbl_credit_cards (id_credit_card) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  vl_amount numeric(14, 2) not null default 0 check (vl_amount >= 0),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_credit_card, dt_month)
);

-- Igual à migration 0002: uma linha por conta fixa paga em um mês de referência
create table if not exists tbl_expense_payments (
  id_expense_payment uuid primary key default gen_random_uuid(),
  id_expense uuid not null references tbl_expenses (id_expense) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  dt_paid date not null default current_date,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_expense, dt_month)
);

-- Igual à migration 0009: uma linha por recebível já recebido em um mês de referência
create table if not exists tbl_receivable_payments (
  id_receivable_payment uuid primary key default gen_random_uuid(),
  id_receivable uuid not null references tbl_receivables (id_receivable) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  dt_received date not null default current_date,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_receivable, dt_month)
);

-- Igual à migration 0006: histórico do mês, uma linha por carteira e mês
create table if not exists tbl_month_snapshots (
  id_month_snapshot uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  vl_receivables numeric(14, 2) not null default 0 check (vl_receivables >= 0),
  nr_receivables smallint not null default 0 check (nr_receivables >= 0),
  vl_expenses numeric(14, 2) not null default 0 check (vl_expenses >= 0),
  nr_expenses smallint not null default 0 check (nr_expenses >= 0),
  vl_card numeric(14, 2) not null default 0 check (vl_card >= 0),
  nr_card smallint not null default 0 check (nr_card >= 0),
  vl_extra numeric(14, 2) not null default 0 check (vl_extra >= 0),
  nr_extra smallint not null default 0 check (nr_extra >= 0),
  vl_closing numeric(14, 2) not null,
  vl_lowest numeric(14, 2) not null,
  dt_lowest date not null,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_user_wallet, dt_month)
);

-- Igual à migration 0007: módulos ligados por carteira e o vale-refeição
create table if not exists tbl_wallet_modules (
  id_wallet_module uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_module text not null check (ds_module ~ '^[a-z_]+$'),
  fl_enabled boolean not null default false,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_user_wallet, ds_module)
);

create table if not exists tbl_meal_vouchers (
  id_meal_voucher uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null unique references tbl_user_wallet (id_user_wallet) on delete cascade,
  vl_balance numeric(14, 2) not null default 0 check (vl_balance >= 0),
  vl_amount numeric(14, 2) not null default 0 check (vl_amount >= 0),
  vl_day smallint not null default 1 check (vl_day between 1 and 31),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

-- Igual à migration 0008: grupos e as pessoas de cada grupo (com o convite por e-mail)
create table if not exists tbl_groups (
  id_group uuid primary key default gen_random_uuid(),
  ds_name text not null check (char_length(ds_name) between 1 and 60),
  id_creator_user uuid not null references tbl_users (id_user) on delete cascade,
  ds_modules text[] not null default '{}',
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

create table if not exists tbl_group_members (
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

-- ---------------------------------------------------------------------------
-- 2. Tabelas que já existiam: colunas, chaves, checks
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
  v_type text;
  v_nn boolean;
  v_def text;
  v_has_nulls boolean;
  v_pk_col text;
  v_con text;
  v_tables text[] := array[
    'tbl_allowed_users', 'tbl_users', 'tbl_user_wallet', 'tbl_wallet_members',
    'tbl_expenses', 'tbl_extra_expenses', 'tbl_receivables', 'tbl_credit_cards',
    'tbl_credit_card_balances', 'tbl_credit_card_invoices', 'tbl_expense_payments',
    'tbl_month_snapshots', 'tbl_wallet_modules', 'tbl_meal_vouchers',
    'tbl_groups', 'tbl_group_members', 'tbl_receivable_payments'
  ];
  t text;
begin
  -- 2a. Colunas: cria as que faltam e ajusta tipo, nulo e default
  for r in
    select * from (values
      ('tbl_allowed_users', 'id_allowed_user', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_allowed_users', 'ds_email', 'text', true, null),
      ('tbl_allowed_users', 'ds_invite_status', 'text', true, '''pending'''),
      ('tbl_allowed_users', 'ds_confirm_token_hash', 'text', false, null),
      ('tbl_allowed_users', 'dt_confirm_expires', 'timestamp with time zone', false, null),
      ('tbl_allowed_users', 'dt_invite_sent', 'timestamp with time zone', false, null),
      ('tbl_allowed_users', 'dt_confirmed', 'timestamp with time zone', false, null),
      ('tbl_users', 'id_user', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_users', 'ds_email', 'text', true, null),
      ('tbl_users', 'ds_name', 'text', false, null),
      ('tbl_users', 'ds_role', 'text', true, '''user'''),
      ('tbl_user_wallet', 'id_user_wallet', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_user_wallet', 'id_user', 'uuid', true, null),
      ('tbl_user_wallet', 'vl_balance', 'numeric(14,2)', true, '0'),
      ('tbl_wallet_members', 'id_wallet_member', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_wallet_members', 'id_user_wallet', 'uuid', true, null),
      ('tbl_wallet_members', 'id_user', 'uuid', true, null),
      ('tbl_wallet_members', 'ds_permission', 'text', true, '''view'''),
      ('tbl_expenses', 'id_expense', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_expenses', 'id_user_wallet', 'uuid', true, null),
      ('tbl_expenses', 'ds_description', 'text', true, null),
      ('tbl_expenses', 'vl_amount', 'numeric(14,2)', true, null),
      ('tbl_expenses', 'vl_day', 'smallint', true, null),
      ('tbl_extra_expenses', 'id_extra_expense', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_extra_expenses', 'id_user_wallet', 'uuid', true, null),
      ('tbl_extra_expenses', 'ds_description', 'text', true, null),
      ('tbl_extra_expenses', 'vl_amount', 'numeric(14,2)', true, null),
      ('tbl_extra_expenses', 'vl_day', 'smallint', true, null),
      ('tbl_extra_expenses', 'dt_start_month', 'date', true, 'date_trunc(''month'', now())::date'),
      ('tbl_extra_expenses', 'nr_months', 'smallint', false, null),
      ('tbl_extra_expenses', 'ds_frequency', 'text', true, '''monthly'''),
      ('tbl_receivables', 'id_receivable', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_receivables', 'id_user_wallet', 'uuid', true, null),
      ('tbl_receivables', 'ds_description', 'text', true, null),
      ('tbl_receivables', 'vl_amount', 'numeric(14,2)', true, null),
      ('tbl_receivables', 'vl_day', 'smallint', true, null),
      ('tbl_receivables', 'dt_start_month', 'date', true, 'date_trunc(''month'', now())::date'),
      ('tbl_receivables', 'nr_months', 'smallint', false, null),
      ('tbl_receivables', 'ds_frequency', 'text', true, '''monthly'''),
      ('tbl_credit_cards', 'id_credit_card', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_credit_cards', 'id_user_wallet', 'uuid', true, null),
      ('tbl_credit_cards', 'ds_description', 'text', true, null),
      ('tbl_credit_cards', 'vl_day', 'smallint', true, '1'),
      ('tbl_credit_cards', 'dt_day_closing', 'smallint', true, '1'),
      ('tbl_credit_card_balances', 'id_credit_card_balance', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_credit_card_balances', 'id_credit_card', 'uuid', true, null),
      ('tbl_credit_card_balances', 'ds_description', 'text', true, null),
      ('tbl_credit_card_balances', 'vl_amount', 'numeric(14,2)', true, null),
      ('tbl_credit_card_balances', 'vl_day', 'smallint', true, null),
      ('tbl_credit_card_invoices', 'id_credit_card_invoice', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_credit_card_invoices', 'id_credit_card', 'uuid', true, null),
      ('tbl_credit_card_invoices', 'dt_month', 'date', true, null),
      ('tbl_credit_card_invoices', 'vl_amount', 'numeric(14,2)', true, '0'),
      ('tbl_expense_payments', 'id_expense_payment', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_expense_payments', 'id_expense', 'uuid', true, null),
      ('tbl_expense_payments', 'dt_month', 'date', true, null),
      ('tbl_expense_payments', 'dt_paid', 'date', true, 'current_date'),
      ('tbl_receivable_payments', 'id_receivable_payment', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_receivable_payments', 'id_receivable', 'uuid', true, null),
      ('tbl_receivable_payments', 'dt_month', 'date', true, null),
      ('tbl_receivable_payments', 'dt_received', 'date', true, 'current_date'),
      ('tbl_month_snapshots', 'id_month_snapshot', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_month_snapshots', 'id_user_wallet', 'uuid', true, null),
      ('tbl_month_snapshots', 'dt_month', 'date', true, null),
      ('tbl_month_snapshots', 'vl_receivables', 'numeric(14,2)', true, '0'),
      ('tbl_month_snapshots', 'nr_receivables', 'smallint', true, '0'),
      ('tbl_month_snapshots', 'vl_expenses', 'numeric(14,2)', true, '0'),
      ('tbl_month_snapshots', 'nr_expenses', 'smallint', true, '0'),
      ('tbl_month_snapshots', 'vl_card', 'numeric(14,2)', true, '0'),
      ('tbl_month_snapshots', 'nr_card', 'smallint', true, '0'),
      ('tbl_month_snapshots', 'vl_extra', 'numeric(14,2)', true, '0'),
      ('tbl_month_snapshots', 'nr_extra', 'smallint', true, '0'),
      ('tbl_month_snapshots', 'vl_closing', 'numeric(14,2)', true, null),
      ('tbl_month_snapshots', 'vl_lowest', 'numeric(14,2)', true, null),
      ('tbl_month_snapshots', 'dt_lowest', 'date', true, null),
      ('tbl_wallet_modules', 'id_wallet_module', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_wallet_modules', 'id_user_wallet', 'uuid', true, null),
      ('tbl_wallet_modules', 'ds_module', 'text', true, null),
      ('tbl_wallet_modules', 'fl_enabled', 'boolean', true, 'false'),
      ('tbl_meal_vouchers', 'id_meal_voucher', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_meal_vouchers', 'id_user_wallet', 'uuid', true, null),
      ('tbl_meal_vouchers', 'vl_balance', 'numeric(14,2)', true, '0'),
      ('tbl_meal_vouchers', 'vl_amount', 'numeric(14,2)', true, '0'),
      ('tbl_meal_vouchers', 'vl_day', 'smallint', true, '1'),
      ('tbl_groups', 'id_group', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_groups', 'ds_name', 'text', true, null),
      ('tbl_groups', 'id_creator_user', 'uuid', true, null),
      ('tbl_groups', 'ds_modules', 'text[]', true, '''{}'''),
      ('tbl_group_members', 'id_group_member', 'uuid', true, 'gen_random_uuid()'),
      ('tbl_group_members', 'id_group', 'uuid', true, null),
      ('tbl_group_members', 'id_user', 'uuid', true, null),
      ('tbl_group_members', 'ds_permission', 'text', true, '''view'''),
      ('tbl_group_members', 'ds_status', 'text', true, '''pending'''),
      ('tbl_group_members', 'id_invited_by', 'uuid', false, null),
      ('tbl_group_members', 'ds_confirm_token_hash', 'text', false, null),
      ('tbl_group_members', 'dt_confirm_expires', 'timestamp with time zone', false, null),
      ('tbl_group_members', 'dt_invite_sent', 'timestamp with time zone', false, null),
      ('tbl_group_members', 'dt_confirmed', 'timestamp with time zone', false, null)
    ) v(tbl, col, typ, nn, def)
    union all
    select t2, c, 'timestamp with time zone', true, 'now()'
    from unnest(v_tables) t2 cross join (values ('dt_created'), ('dt_updated')) x(c)
  loop
    select format_type(a.atttypid, a.atttypmod), a.attnotnull, pg_get_expr(d.adbin, d.adrelid)
      into v_type, v_nn, v_def
    from pg_attribute a
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where a.attrelid = ('public.' || r.tbl)::regclass and a.attname = r.col
      and a.attnum > 0 and not a.attisdropped;

    if not found then
      -- coluna nova: com default já entra preenchida nas linhas existentes
      execute format('alter table %I add column %I %s%s', r.tbl, r.col, r.typ,
                     coalesce(' default ' || r.def, ''));
      v_type := r.typ; v_nn := false; v_def := r.def;
      raise notice 'coluna criada: %.%', r.tbl, r.col;
    end if;

    if v_type <> r.typ then
      begin
        execute format('alter table %I alter column %I type %s using %I::%s',
                       r.tbl, r.col, r.typ, r.col, r.typ);
        raise notice 'tipo ajustado: %.% (% → %)', r.tbl, r.col, v_type, r.typ;
      exception when others then
        raise warning 'não consegui mudar o tipo de %.% para %: %', r.tbl, r.col, r.typ, sqlerrm;
      end;
    end if;

    if r.def is not null and v_def is null then
      execute format('alter table %I alter column %I set default %s', r.tbl, r.col, r.def);
      execute format('update %I set %I = default where %I is null', r.tbl, r.col, r.col);
    end if;

    if r.nn and not v_nn then
      execute format('select exists (select 1 from %I where %I is null)', r.tbl, r.col) into v_has_nulls;
      if v_has_nulls then
        raise warning '%.% tem linhas vazias; não deu para marcar NOT NULL (preencha e rode de novo)', r.tbl, r.col;
      else
        execute format('alter table %I alter column %I set not null', r.tbl, r.col);
      end if;
    elsif not r.nn and v_nn then
      execute format('alter table %I alter column %I drop not null', r.tbl, r.col);
    end if;
  end loop;

  -- 2b. Colunas antigas que o app não usa mais: ficam, mas sem travar INSERTs
  for r in
    select c.relname::text tbl, a.attname::text col
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relname = any (v_tables)
      and a.attnum > 0 and not a.attisdropped and a.attnotnull and d.adbin is null
      and a.attname not in (
        'id_allowed_user', 'id_user', 'id_user_wallet', 'id_wallet_member', 'id_expense',
        'id_extra_expense', 'id_receivable', 'id_credit_card', 'id_credit_card_balance',
        'id_credit_card_invoice', 'id_expense_payment', 'ds_email', 'ds_description',
        'vl_amount', 'vl_day', 'dt_month', 'id_month_snapshot', 'vl_closing', 'vl_lowest',
        'dt_lowest', 'id_wallet_module', 'ds_module', 'id_meal_voucher', 'id_group',
        'ds_name', 'id_creator_user', 'id_group_member', 'id_receivable_payment'
      )
  loop
    execute format('alter table %I alter column %I drop not null', r.tbl, r.col);
    raise notice 'coluna antiga liberada para nulo: %.%', r.tbl, r.col;
  end loop;

  -- 2c. Chaves primárias
  foreach t in array v_tables loop
    v_pk_col := case t
      when 'tbl_allowed_users' then 'id_allowed_user' when 'tbl_users' then 'id_user'
      when 'tbl_user_wallet' then 'id_user_wallet' when 'tbl_wallet_members' then 'id_wallet_member'
      when 'tbl_expenses' then 'id_expense' when 'tbl_extra_expenses' then 'id_extra_expense'
      when 'tbl_receivables' then 'id_receivable' when 'tbl_credit_cards' then 'id_credit_card'
      when 'tbl_credit_card_balances' then 'id_credit_card_balance'
      when 'tbl_credit_card_invoices' then 'id_credit_card_invoice'
      when 'tbl_expense_payments' then 'id_expense_payment'
      when 'tbl_receivable_payments' then 'id_receivable_payment'
      when 'tbl_month_snapshots' then 'id_month_snapshot'
      when 'tbl_wallet_modules' then 'id_wallet_module'
      when 'tbl_meal_vouchers' then 'id_meal_voucher'
      when 'tbl_groups' then 'id_group'
      when 'tbl_group_members' then 'id_group_member' end;
    if not exists (select 1 from pg_constraint
                   where conrelid = ('public.' || t)::regclass and contype = 'p') then
      begin
        execute format('alter table %I add primary key (%I)', t, v_pk_col);
        raise notice 'chave primária criada: %', t;
      exception when others then
        raise warning 'não consegui criar a chave primária de %: %', t, sqlerrm;
      end;
    end if;
  end loop;

  -- 2d. Unique (o login faz upsert por ds_email; as faturas, por cartão + mês;
  --     os pagamentos de contas fixas, por conta + mês; os recebimentos, por recebível + mês; o histórico, por carteira + mês;
  --     os módulos, por carteira + módulo; o vale-refeição, um por carteira)
  for r in
    select * from (values
      ('tbl_allowed_users', array['ds_email']),
      ('tbl_users', array['ds_email']),
      ('tbl_user_wallet', array['id_user']),
      ('tbl_wallet_members', array['id_user_wallet', 'id_user']),
      ('tbl_credit_card_invoices', array['id_credit_card', 'dt_month']),
      ('tbl_expense_payments', array['id_expense', 'dt_month']),
      ('tbl_receivable_payments', array['id_receivable', 'dt_month']),
      ('tbl_month_snapshots', array['id_user_wallet', 'dt_month']),
      ('tbl_wallet_modules', array['id_user_wallet', 'ds_module']),
      ('tbl_meal_vouchers', array['id_user_wallet']),
      ('tbl_group_members', array['id_group', 'id_user']),
      ('tbl_group_members', array['ds_confirm_token_hash'])
    ) v(tbl, cols)
  loop
    if not exists (
      select 1 from pg_index i
      where i.indrelid = ('public.' || r.tbl)::regclass and i.indisunique and i.indpred is null
        and (select array_agg(a.attname::text order by a.attname)
               from unnest(i.indkey::int2[]) u(n)
               join pg_attribute a on a.attrelid = i.indrelid and a.attnum = u.n)
            = (select array_agg(x order by x) from unnest(r.cols) x)
    ) then
      begin
        execute format('alter table %I add constraint %I unique (%s)', r.tbl,
                       r.tbl || '_' || array_to_string(r.cols, '_') || '_key',
                       (select string_agg(quote_ident(x), ', ') from unnest(r.cols) x));
        raise notice 'unique criado: % (%)', r.tbl, array_to_string(r.cols, ', ');
      exception when others then
        raise warning 'não consegui criar unique em % (%): % (há valores repetidos?)',
                      r.tbl, array_to_string(r.cols, ', '), sqlerrm;
      end;
    end if;
  end loop;

  -- 2e. Chaves estrangeiras com ON DELETE CASCADE
  for r in
    select * from (values
      ('tbl_user_wallet', 'id_user', 'tbl_users', 'id_user'),
      ('tbl_wallet_members', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_wallet_members', 'id_user', 'tbl_users', 'id_user'),
      ('tbl_expenses', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_extra_expenses', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_receivables', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_credit_cards', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_credit_card_balances', 'id_credit_card', 'tbl_credit_cards', 'id_credit_card'),
      ('tbl_credit_card_invoices', 'id_credit_card', 'tbl_credit_cards', 'id_credit_card'),
      ('tbl_expense_payments', 'id_expense', 'tbl_expenses', 'id_expense'),
      ('tbl_receivable_payments', 'id_receivable', 'tbl_receivables', 'id_receivable'),
      ('tbl_month_snapshots', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_wallet_modules', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_meal_vouchers', 'id_user_wallet', 'tbl_user_wallet', 'id_user_wallet'),
      ('tbl_groups', 'id_creator_user', 'tbl_users', 'id_user'),
      ('tbl_group_members', 'id_group', 'tbl_groups', 'id_group'),
      ('tbl_group_members', 'id_user', 'tbl_users', 'id_user')
    ) v(tbl, col, ref_tbl, ref_col)
  loop
    if not exists (
      select 1 from pg_constraint k
      join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
      where k.conrelid = ('public.' || r.tbl)::regclass and k.contype = 'f'
        and array_length(k.conkey, 1) = 1 and a.attname = r.col
        and k.confrelid = ('public.' || r.ref_tbl)::regclass and k.confdeltype = 'c'
    ) then
      v_con := 'fk_' || r.tbl || '_' || r.col;
      begin
        execute format('alter table %I add constraint %I foreign key (%I) references %I (%I) on delete cascade',
                       r.tbl, v_con, r.col, r.ref_tbl, r.ref_col);
      exception when foreign_key_violation then
        -- há linhas órfãs antigas: a regra vale daqui pra frente, sem apagar nada
        execute format('alter table %I add constraint %I foreign key (%I) references %I (%I) on delete cascade not valid',
                       r.tbl, v_con, r.col, r.ref_tbl, r.ref_col);
        raise warning '% tem linhas apontando para % inexistente; FK criada como NOT VALID', r.tbl, r.ref_tbl;
      end;
      -- remove a FK antiga da mesma coluna (sem cascade), agora substituída
      for v_con in
        select k.conname from pg_constraint k
        join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
        where k.conrelid = ('public.' || r.tbl)::regclass and k.contype = 'f'
          and array_length(k.conkey, 1) = 1 and a.attname = r.col
          and k.conname <> 'fk_' || r.tbl || '_' || r.col
      loop
        execute format('alter table %I drop constraint %I', r.tbl, v_con);
      end loop;
      raise notice 'FK com cascade: %.% → %', r.tbl, r.col, r.ref_tbl;
    end if;
  end loop;

  -- 2f. Checks (NOT VALID: valem para linhas novas e editadas, sem barrar as antigas)

  -- e-mails em minúsculas (pula os que repetiriam outro e-mail já em minúsculas)
  update tbl_allowed_users a set ds_email = lower(a.ds_email)
  where a.ds_email <> lower(a.ds_email)
    and not exists (select 1 from tbl_allowed_users b where b.ds_email = lower(a.ds_email));
  update tbl_users a set ds_email = lower(a.ds_email)
  where a.ds_email <> lower(a.ds_email)
    and not exists (select 1 from tbl_users b where b.ds_email = lower(a.ds_email));

  -- check antigo de ds_role sem o nível Proprietário: sai e o loop abaixo recria
  for v_con in
    select k.conname from pg_constraint k
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = any (k.conkey)
    where k.conrelid = 'public.tbl_users'::regclass and k.contype = 'c' and a.attname = 'ds_role'
      and pg_get_constraintdef(k.oid) not like '%owner%'
  loop
    execute format('alter table tbl_users drop constraint %I', v_con);
    raise notice 'check de ds_role trocado para aceitar owner';
  end loop;

  for r in
    select * from (values
      ('tbl_allowed_users', 'ds_invite_status', 'ds_invite_status in (''pending'', ''accepted'', ''revoked'')'),
      ('tbl_users', 'ds_role', 'ds_role in (''owner'', ''admin'', ''user'')'),
      ('tbl_allowed_users', 'ds_email', 'ds_email = lower(ds_email)'),
      ('tbl_users', 'ds_email', 'ds_email = lower(ds_email)'),
      ('tbl_wallet_members', 'ds_permission', 'ds_permission in (''view'', ''edit'')'),
      ('tbl_expenses', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_expenses', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_extra_expenses', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_extra_expenses', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_extra_expenses', 'dt_start_month', 'extract(day from dt_start_month) = 1'),
      ('tbl_extra_expenses', 'nr_months', 'nr_months is null or nr_months > 0'),
      ('tbl_receivables', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_receivables', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_receivables', 'dt_start_month', 'extract(day from dt_start_month) = 1'),
      ('tbl_receivables', 'nr_months', 'nr_months is null or nr_months > 0'),
      ('tbl_extra_expenses', 'ds_frequency',
       'ds_frequency in (''monthly'', ''yearly'') and (ds_frequency = ''monthly'' or nr_months is null)'),
      ('tbl_receivables', 'ds_frequency',
       'ds_frequency in (''monthly'', ''yearly'') and (ds_frequency = ''monthly'' or nr_months is null)'),
      ('tbl_credit_cards', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_credit_cards', 'dt_day_closing', 'dt_day_closing between 1 and 31'),
      ('tbl_credit_card_balances', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_credit_card_balances', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_credit_card_invoices', 'dt_month', 'extract(day from dt_month) = 1'),
      ('tbl_credit_card_invoices', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_expense_payments', 'dt_month', 'extract(day from dt_month) = 1'),
      ('tbl_receivable_payments', 'dt_month', 'extract(day from dt_month) = 1'),
      ('tbl_month_snapshots', 'dt_month', 'extract(day from dt_month) = 1'),
      ('tbl_month_snapshots', 'vl_receivables', 'vl_receivables >= 0'),
      ('tbl_month_snapshots', 'nr_receivables', 'nr_receivables >= 0'),
      ('tbl_month_snapshots', 'vl_expenses', 'vl_expenses >= 0'),
      ('tbl_month_snapshots', 'nr_expenses', 'nr_expenses >= 0'),
      ('tbl_month_snapshots', 'vl_card', 'vl_card >= 0'),
      ('tbl_month_snapshots', 'nr_card', 'nr_card >= 0'),
      ('tbl_month_snapshots', 'vl_extra', 'vl_extra >= 0'),
      ('tbl_month_snapshots', 'nr_extra', 'nr_extra >= 0'),
      ('tbl_wallet_modules', 'ds_module', 'ds_module ~ ''^[a-z_]+$'''),
      ('tbl_meal_vouchers', 'vl_balance', 'vl_balance >= 0'),
      ('tbl_meal_vouchers', 'vl_amount', 'vl_amount >= 0'),
      ('tbl_meal_vouchers', 'vl_day', 'vl_day between 1 and 31'),
      ('tbl_groups', 'ds_name', 'char_length(ds_name) between 1 and 60'),
      ('tbl_group_members', 'ds_permission', 'ds_permission in (''edit'', ''view'')'),
      ('tbl_group_members', 'ds_status', 'ds_status in (''pending'', ''accepted'')')
    ) v(tbl, col, expr)
  loop
    if not exists (
      select 1 from pg_constraint k
      join pg_attribute a on a.attrelid = k.conrelid and a.attnum = any (k.conkey)
      where k.conrelid = ('public.' || r.tbl)::regclass and k.contype = 'c' and a.attname = r.col
    ) then
      execute format('alter table %I add constraint %I check (%s) not valid',
                     r.tbl, r.tbl || '_' || r.col || '_check', r.expr);
      raise notice 'check criado: %.%', r.tbl, r.col;
    end if;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Índices, triggers e RLS
-- ---------------------------------------------------------------------------

create index if not exists idx_wallet_members_user on tbl_wallet_members (id_user);
create index if not exists idx_expenses_wallet on tbl_expenses (id_user_wallet);
create index if not exists idx_extra_expenses_wallet on tbl_extra_expenses (id_user_wallet);
create index if not exists idx_receivables_wallet on tbl_receivables (id_user_wallet);
create index if not exists idx_credit_cards_wallet on tbl_credit_cards (id_user_wallet);
create index if not exists idx_credit_card_balances_card on tbl_credit_card_balances (id_credit_card);

-- Link de confirmação (migration 0004): um hash aponta para uma linha só
create unique index if not exists tbl_allowed_users_ds_confirm_token_hash_key
  on tbl_allowed_users (ds_confirm_token_hash)
  where ds_confirm_token_hash is not null;

-- Grupos (migration 0008): "meus grupos" e grupos de quem criou
create index if not exists idx_group_members_user on tbl_group_members (id_user);
create index if not exists idx_groups_creator on tbl_groups (id_creator_user);

-- Quem convidou: ON DELETE SET NULL (o convite fica, só sem o autor)
do $$
begin
  if not exists (
    select 1 from pg_constraint k
    join pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1]
    where k.conrelid = 'public.tbl_group_members'::regclass and k.contype = 'f'
      and a.attname = 'id_invited_by' and k.confdeltype = 'n'
  ) then
    alter table tbl_group_members
      add constraint fk_tbl_group_members_id_invited_by foreign key (id_invited_by)
      references tbl_users (id_user) on delete set null not valid;
    raise notice 'FK criada: tbl_group_members.id_invited_by → tbl_users (set null)';
  end if;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'tbl_allowed_users', 'tbl_users', 'tbl_user_wallet', 'tbl_wallet_members',
    'tbl_expenses', 'tbl_extra_expenses', 'tbl_receivables', 'tbl_credit_cards',
    'tbl_credit_card_balances', 'tbl_credit_card_invoices', 'tbl_expense_payments',
    'tbl_month_snapshots', 'tbl_wallet_modules', 'tbl_meal_vouchers',
    'tbl_groups', 'tbl_group_members', 'tbl_receivable_payments'
  ]
  loop
    execute format(
      'create or replace trigger trg_%1$s_dt_updated before update on %1$I '
      'for each row execute function fn_set_dt_updated()', t
    );
    execute format('alter table %I enable row level security', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Primeiro acesso: troque o e-mail abaixo pelo seu e-mail do Google
--    (fica liberado no login e como Proprietário; se já existir, só ajusta).
--    É o único jeito de definir o nível owner: a tela /admin nunca grava nem altera.
-- ---------------------------------------------------------------------------

do $$
declare
  v_email text := 'seu-email@gmail.com';
begin
  if v_email = 'seu-email@gmail.com' then
    raise warning 'e-mail do admin não foi trocado; pulei o primeiro acesso';
    return;
  end if;

  update tbl_allowed_users set ds_invite_status = 'accepted' where lower(ds_email) = lower(v_email);
  if not found then
    insert into tbl_allowed_users (ds_email, ds_invite_status) values (lower(v_email), 'accepted');
  end if;

  update tbl_users set ds_role = 'owner' where lower(ds_email) = lower(v_email);
  if not found then
    insert into tbl_users (ds_email, ds_role) values (lower(v_email), 'owner');
  end if;
end;
$$;

commit;
