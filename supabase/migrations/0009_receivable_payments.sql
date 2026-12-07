-- PeachOrganizer · recebimentos de recebíveis
-- Rode no SQL Editor do Supabase depois da 0008.
--
-- Mesmo padrão da 0002 (contas fixas pagas), agora para os recebíveis: uma linha por recebível
-- já recebido em um mês. dt_month é o mês de referência do recebível (sempre dia 1), não o mês
-- em que o dinheiro entrou: receber o salário de dezembro em 30/11 grava dt_month = dezembro, e
-- o gráfico deixa de somá-lo só em dezembro (o saldo em conta já inclui esse dinheiro).
-- Desmarcar o recebimento apaga a linha. O cadastro em tbl_receivables não muda.

create table tbl_receivable_payments (
  id_receivable_payment uuid primary key default gen_random_uuid(),
  id_receivable uuid not null references tbl_receivables (id_receivable) on delete cascade,
  dt_month date not null check (extract(day from dt_month) = 1),
  dt_received date not null default current_date,
  dt_created timestamptz not null default now(),
  dt_updated timestamptz not null default now(),
  unique (id_receivable, dt_month)
);

-- O unique (id_receivable, dt_month) já serve de índice para a FK e para a busca por recebível.

create trigger trg_tbl_receivable_payments_dt_updated before update on tbl_receivable_payments
  for each row execute function fn_set_dt_updated();

-- Mesmo padrão das outras tabelas: RLS ligado e sem políticas (só a service role acessa)
alter table tbl_receivable_payments enable row level security;
