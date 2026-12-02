-- PeachOrganizer · frequência anual em gastos extras e recebíveis
-- Rode no SQL Editor do Supabase depois da 0004.
--
-- ds_frequency = 'monthly' mantém a regra de antes: todo mês (nr_months nulo) ou por
-- nr_months meses a partir de dt_start_month.
-- ds_frequency = 'yearly' entra uma vez por ano, no mês de dt_start_month (IPVA, IPTU,
-- seguro, 13º). Item anual não tem quantidade de meses, então nr_months fica nulo.
--
-- As linhas que já existem ficam como 'monthly', então nada muda na projeção atual.

begin;

alter table tbl_extra_expenses
  add column if not exists ds_frequency text not null default 'monthly';

alter table tbl_receivables
  add column if not exists ds_frequency text not null default 'monthly';

alter table tbl_extra_expenses
  drop constraint if exists tbl_extra_expenses_ds_frequency_check,
  add constraint tbl_extra_expenses_ds_frequency_check
    check (ds_frequency in ('monthly', 'yearly')
      and (ds_frequency = 'monthly' or nr_months is null));

alter table tbl_receivables
  drop constraint if exists tbl_receivables_ds_frequency_check,
  add constraint tbl_receivables_ds_frequency_check
    check (ds_frequency in ('monthly', 'yearly')
      and (ds_frequency = 'monthly' or nr_months is null));

commit;
