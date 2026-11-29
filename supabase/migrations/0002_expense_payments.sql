-- PeachOrganizer · pagamentos de contas fixas
-- Rode no SQL Editor do Supabase depois da 0001.
--
-- Uma linha por conta fixa paga em um mês. dt_month é o mês de referência da conta
-- (sempre dia 1), não o mês em que foi paga: pagar a conta de dezembro em novembro grava
-- dt_month = dezembro, e o gráfico e o card deixam de descontá-la só em dezembro.
-- Desmarcar o pagamento apaga a linha. O cadastro em tbl_expenses não muda.

create table tbl_expense_payments (
  id_expense_payment uuid primary key default gen_random_uuid(),
  id_expense uuid not null references tbl_expenses (id_expense) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  dt_paid date not null default current_date,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_expense, dt_month)
);

-- O unique (id_expense, dt_month) já serve de índice para a FK e para a busca por conta.

create trigger trg_tbl_expense_payments_dt_updated before update on tbl_expense_payments
  for each row execute function fn_set_dt_updated();

-- Mesmo padrão das outras tabelas: RLS ligado e sem políticas (só a service role acessa)
alter table tbl_expense_payments enable row level security;
