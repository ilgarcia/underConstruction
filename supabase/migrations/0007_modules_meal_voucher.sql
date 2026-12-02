-- PeachOrganizer · módulos opcionais e vale-refeição
-- Rode no SQL Editor do Supabase depois da 0006.
--
-- tbl_wallet_modules: uma linha por carteira e módulo que a pessoa já ligou ou desligou.
-- Sem linha, o módulo está desligado. A lista de módulos fica no código (helpers/modules.ts),
-- então um módulo novo não precisa de migration só para aparecer na tela de Módulos.
--
-- tbl_meal_vouchers: o vale-refeição da carteira (uma linha só). Fica fora da projeção do
-- Fluxo de Caixa: o VR não paga contas, então não entra no saldo nem no gráfico.

create table tbl_wallet_modules (
  id_wallet_module uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null references tbl_user_wallet (id_user_wallet) on delete cascade,
  ds_module text not null check (ds_module ~ '^[a-z_]+$'),
  fl_enabled boolean not null default false,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_user_wallet, ds_module)
);

create table tbl_meal_vouchers (
  id_meal_voucher uuid primary key default gen_random_uuid(),
  id_user_wallet uuid not null unique references tbl_user_wallet (id_user_wallet) on delete cascade,
  vl_balance numeric(14, 2) not null default 0 check (vl_balance >= 0),
  vl_amount numeric(14, 2) not null default 0 check (vl_amount >= 0),
  vl_day smallint not null default 1 check (vl_day between 1 and 31),
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now()
);

-- Os unique já servem de índice para as FKs e para a busca por carteira.

create trigger trg_tbl_wallet_modules_dt_updated before update on tbl_wallet_modules
  for each row execute function fn_set_dt_updated();

create trigger trg_tbl_meal_vouchers_dt_updated before update on tbl_meal_vouchers
  for each row execute function fn_set_dt_updated();

-- Mesmo padrão das outras tabelas: RLS ligado e sem políticas (só a service role acessa)
alter table tbl_wallet_modules enable row level security;
alter table tbl_meal_vouchers enable row level security;
