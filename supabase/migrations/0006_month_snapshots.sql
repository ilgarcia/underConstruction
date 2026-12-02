-- PeachOrganizer · histórico do mês
-- Rode no SQL Editor do Supabase depois da 0005.
--
-- Uma linha por carteira e por mês (dt_month, sempre dia 1). Enquanto o mês está em curso,
-- o app regrava a linha toda vez que o Fluxo de Caixa abre: os totais por tipo são do mês
-- inteiro e o saldo final parte do último saldo real lançado. Quando o mês vira, a linha
-- para de ser atualizada e fica como o retrato do mês fechado.
-- vl_lowest guarda o menor saldo visto ao longo do mês (a API só deixa ele descer).

create table tbl_month_snapshots (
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

-- O unique (id_user_wallet, dt_month) já serve de índice para a FK e para a busca por carteira.

create trigger trg_tbl_month_snapshots_dt_updated before update on tbl_month_snapshots
  for each row execute function fn_set_dt_updated();

-- Mesmo padrão das outras tabelas: RLS ligado e sem políticas (só a service role acessa)
alter table tbl_month_snapshots enable row level security;
