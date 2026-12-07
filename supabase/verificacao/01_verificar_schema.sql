-- PeachOrganizer · verificação do schema (somente leitura, não altera nada)
-- Cole tudo no SQL Editor do Supabase e clique em Run.
-- Resultado: uma linha por item. Status: FALTA / DIFERENTE / ATENÇÃO / A MAIS / OK
-- Se aparecer qualquer FALTA ou DIFERENTE, rode o 02_corrigir_schema.sql.

with
exp_tables(tbl) as (values
  ('tbl_allowed_users'), ('tbl_users'), ('tbl_user_wallet'), ('tbl_wallet_members'),
  ('tbl_expenses'), ('tbl_extra_expenses'), ('tbl_receivables'), ('tbl_credit_cards'),
  ('tbl_credit_card_balances'), ('tbl_credit_card_invoices'), ('tbl_expense_payments'),
  ('tbl_month_snapshots'), ('tbl_wallet_modules'), ('tbl_meal_vouchers'),
  ('tbl_groups'), ('tbl_group_members'), ('tbl_receivable_payments')
),
-- tabela, coluna, tipo, not null, tem default
exp_cols(tbl, col, typ, nn, has_def) as (values
  ('tbl_allowed_users', 'id_allowed_user', 'uuid', true, true),
  ('tbl_allowed_users', 'ds_email', 'text', true, false),
  ('tbl_allowed_users', 'ds_invite_status', 'text', true, true),
  -- confirmação de conta por e-mail (migration 0004)
  ('tbl_allowed_users', 'ds_confirm_token_hash', 'text', false, false),
  ('tbl_allowed_users', 'dt_confirm_expires', 'timestamp with time zone', false, false),
  ('tbl_allowed_users', 'dt_invite_sent', 'timestamp with time zone', false, false),
  ('tbl_allowed_users', 'dt_confirmed', 'timestamp with time zone', false, false),
  ('tbl_users', 'id_user', 'uuid', true, true),
  ('tbl_users', 'ds_email', 'text', true, false),
  ('tbl_users', 'ds_name', 'text', false, false),
  ('tbl_users', 'ds_role', 'text', true, true),
  ('tbl_user_wallet', 'id_user_wallet', 'uuid', true, true),
  ('tbl_user_wallet', 'id_user', 'uuid', true, false),
  ('tbl_user_wallet', 'vl_balance', 'numeric(14,2)', true, true),
  ('tbl_wallet_members', 'id_wallet_member', 'uuid', true, true),
  ('tbl_wallet_members', 'id_user_wallet', 'uuid', true, false),
  ('tbl_wallet_members', 'id_user', 'uuid', true, false),
  ('tbl_wallet_members', 'ds_permission', 'text', true, true),
  ('tbl_expenses', 'id_expense', 'uuid', true, true),
  ('tbl_expenses', 'id_user_wallet', 'uuid', true, false),
  ('tbl_expenses', 'ds_description', 'text', true, false),
  ('tbl_expenses', 'vl_amount', 'numeric(14,2)', true, false),
  ('tbl_expenses', 'vl_day', 'smallint', true, false),
  ('tbl_extra_expenses', 'id_extra_expense', 'uuid', true, true),
  ('tbl_extra_expenses', 'id_user_wallet', 'uuid', true, false),
  ('tbl_extra_expenses', 'ds_description', 'text', true, false),
  ('tbl_extra_expenses', 'vl_amount', 'numeric(14,2)', true, false),
  ('tbl_extra_expenses', 'vl_day', 'smallint', true, false),
  ('tbl_extra_expenses', 'dt_start_month', 'date', true, true),
  ('tbl_extra_expenses', 'nr_months', 'smallint', false, false),
  -- frequência anual (migration 0005): 'monthly' ou 'yearly'
  ('tbl_extra_expenses', 'ds_frequency', 'text', true, true),
  ('tbl_receivables', 'id_receivable', 'uuid', true, true),
  ('tbl_receivables', 'id_user_wallet', 'uuid', true, false),
  ('tbl_receivables', 'ds_description', 'text', true, false),
  ('tbl_receivables', 'vl_amount', 'numeric(14,2)', true, false),
  ('tbl_receivables', 'vl_day', 'smallint', true, false),
  ('tbl_receivables', 'dt_start_month', 'date', true, true),
  ('tbl_receivables', 'nr_months', 'smallint', false, false),
  ('tbl_receivables', 'ds_frequency', 'text', true, true),
  ('tbl_credit_cards', 'id_credit_card', 'uuid', true, true),
  ('tbl_credit_cards', 'id_user_wallet', 'uuid', true, false),
  ('tbl_credit_cards', 'ds_description', 'text', true, false),
  ('tbl_credit_cards', 'vl_day', 'smallint', true, true),
  ('tbl_credit_cards', 'dt_day_closing', 'smallint', true, true),
  ('tbl_credit_card_balances', 'id_credit_card_balance', 'uuid', true, true),
  ('tbl_credit_card_balances', 'id_credit_card', 'uuid', true, false),
  ('tbl_credit_card_balances', 'ds_description', 'text', true, false),
  ('tbl_credit_card_balances', 'vl_amount', 'numeric(14,2)', true, false),
  ('tbl_credit_card_balances', 'vl_day', 'smallint', true, false),
  ('tbl_credit_card_invoices', 'id_credit_card_invoice', 'uuid', true, true),
  ('tbl_credit_card_invoices', 'id_credit_card', 'uuid', true, false),
  ('tbl_credit_card_invoices', 'dt_month', 'date', true, false),
  ('tbl_credit_card_invoices', 'vl_amount', 'numeric(14,2)', true, true),
  ('tbl_expense_payments', 'id_expense_payment', 'uuid', true, true),
  ('tbl_expense_payments', 'id_expense', 'uuid', true, false),
  ('tbl_expense_payments', 'dt_month', 'date', true, false),
  ('tbl_expense_payments', 'dt_paid', 'date', true, true),
  -- recebíveis marcados como recebidos no mês (migration 0009)
  ('tbl_receivable_payments', 'id_receivable_payment', 'uuid', true, true),
  ('tbl_receivable_payments', 'id_receivable', 'uuid', true, false),
  ('tbl_receivable_payments', 'dt_month', 'date', true, false),
  ('tbl_receivable_payments', 'dt_received', 'date', true, true),
  -- histórico do mês (migration 0006)
  ('tbl_month_snapshots', 'id_month_snapshot', 'uuid', true, true),
  ('tbl_month_snapshots', 'id_user_wallet', 'uuid', true, false),
  ('tbl_month_snapshots', 'dt_month', 'date', true, false),
  ('tbl_month_snapshots', 'vl_receivables', 'numeric(14,2)', true, true),
  ('tbl_month_snapshots', 'nr_receivables', 'smallint', true, true),
  ('tbl_month_snapshots', 'vl_expenses', 'numeric(14,2)', true, true),
  ('tbl_month_snapshots', 'nr_expenses', 'smallint', true, true),
  ('tbl_month_snapshots', 'vl_card', 'numeric(14,2)', true, true),
  ('tbl_month_snapshots', 'nr_card', 'smallint', true, true),
  ('tbl_month_snapshots', 'vl_extra', 'numeric(14,2)', true, true),
  ('tbl_month_snapshots', 'nr_extra', 'smallint', true, true),
  ('tbl_month_snapshots', 'vl_closing', 'numeric(14,2)', true, false),
  ('tbl_month_snapshots', 'vl_lowest', 'numeric(14,2)', true, false),
  ('tbl_month_snapshots', 'dt_lowest', 'date', true, false),
  -- módulos opcionais e vale-refeição (migration 0007)
  ('tbl_wallet_modules', 'id_wallet_module', 'uuid', true, true),
  ('tbl_wallet_modules', 'id_user_wallet', 'uuid', true, false),
  ('tbl_wallet_modules', 'ds_module', 'text', true, false),
  ('tbl_wallet_modules', 'fl_enabled', 'boolean', true, true),
  ('tbl_meal_vouchers', 'id_meal_voucher', 'uuid', true, true),
  ('tbl_meal_vouchers', 'id_user_wallet', 'uuid', true, false),
  ('tbl_meal_vouchers', 'vl_balance', 'numeric(14,2)', true, true),
  ('tbl_meal_vouchers', 'vl_amount', 'numeric(14,2)', true, true),
  ('tbl_meal_vouchers', 'vl_day', 'smallint', true, true),
  -- grupos (migration 0008)
  ('tbl_groups', 'id_group', 'uuid', true, true),
  ('tbl_groups', 'ds_name', 'text', true, false),
  ('tbl_groups', 'id_creator_user', 'uuid', true, false),
  ('tbl_groups', 'ds_modules', 'text[]', true, true),
  ('tbl_group_members', 'id_group_member', 'uuid', true, true),
  ('tbl_group_members', 'id_group', 'uuid', true, false),
  ('tbl_group_members', 'id_user', 'uuid', true, false),
  ('tbl_group_members', 'ds_permission', 'text', true, true),
  ('tbl_group_members', 'ds_status', 'text', true, true),
  ('tbl_group_members', 'id_invited_by', 'uuid', false, false),
  ('tbl_group_members', 'ds_confirm_token_hash', 'text', false, false),
  ('tbl_group_members', 'dt_confirm_expires', 'timestamp with time zone', false, false),
  ('tbl_group_members', 'dt_invite_sent', 'timestamp with time zone', false, false),
  ('tbl_group_members', 'dt_confirmed', 'timestamp with time zone', false, false)
  -- dt_created e dt_updated entram abaixo para todas as tabelas
),
all_exp_cols as (
  select * from exp_cols
  union all
  select tbl, c, 'timestamp with time zone', true, true
  from exp_tables cross join (values ('dt_created'), ('dt_updated')) v(c)
),
act_tables as (
  select c.oid, c.relname::text tbl, c.relrowsecurity rls
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
),
act_cols as (
  select t.tbl, a.attname::text col, format_type(a.atttypid, a.atttypmod) typ,
         a.attnotnull nn, pg_get_expr(d.adbin, d.adrelid) def
  from act_tables t
  join pg_attribute a on a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
  left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
),
cons as (
  select t.tbl, k.contype::text contype, k.confdeltype::text deltype, fc.relname::text ref_tbl,
         (select array_agg(a.attname::text order by a.attname)
            from unnest(k.conkey) u(n)
            join pg_attribute a on a.attrelid = k.conrelid and a.attnum = u.n) cols
  from pg_constraint k
  join act_tables t on t.oid = k.conrelid
  left join pg_class fc on fc.oid = k.confrelid
),
-- tabela, colunas (ordem alfabética)
exp_pk(tbl, cols) as (values
  ('tbl_allowed_users', array['id_allowed_user']), ('tbl_users', array['id_user']),
  ('tbl_user_wallet', array['id_user_wallet']), ('tbl_wallet_members', array['id_wallet_member']),
  ('tbl_expenses', array['id_expense']), ('tbl_extra_expenses', array['id_extra_expense']),
  ('tbl_receivables', array['id_receivable']), ('tbl_credit_cards', array['id_credit_card']),
  ('tbl_credit_card_balances', array['id_credit_card_balance']),
  ('tbl_credit_card_invoices', array['id_credit_card_invoice']),
  ('tbl_expense_payments', array['id_expense_payment']),
  ('tbl_receivable_payments', array['id_receivable_payment']),
  ('tbl_month_snapshots', array['id_month_snapshot']),
  ('tbl_wallet_modules', array['id_wallet_module']),
  ('tbl_meal_vouchers', array['id_meal_voucher']),
  ('tbl_groups', array['id_group']),
  ('tbl_group_members', array['id_group_member'])
),
exp_uq(tbl, cols) as (values
  ('tbl_allowed_users', array['ds_email']),
  ('tbl_users', array['ds_email']),
  ('tbl_user_wallet', array['id_user']),
  ('tbl_wallet_members', array['id_user', 'id_user_wallet']),
  ('tbl_credit_card_invoices', array['dt_month', 'id_credit_card']),
  ('tbl_expense_payments', array['dt_month', 'id_expense']),
  ('tbl_receivable_payments', array['dt_month', 'id_receivable']),
  ('tbl_month_snapshots', array['dt_month', 'id_user_wallet']),
  ('tbl_wallet_modules', array['ds_module', 'id_user_wallet']),
  ('tbl_meal_vouchers', array['id_user_wallet']),
  ('tbl_group_members', array['id_group', 'id_user']),
  ('tbl_group_members', array['ds_confirm_token_hash'])
),
exp_fk(tbl, col, ref_tbl) as (values
  ('tbl_user_wallet', 'id_user', 'tbl_users'),
  ('tbl_wallet_members', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_wallet_members', 'id_user', 'tbl_users'),
  ('tbl_expenses', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_extra_expenses', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_receivables', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_credit_cards', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_credit_card_balances', 'id_credit_card', 'tbl_credit_cards'),
  ('tbl_credit_card_invoices', 'id_credit_card', 'tbl_credit_cards'),
  ('tbl_expense_payments', 'id_expense', 'tbl_expenses'),
  ('tbl_receivable_payments', 'id_receivable', 'tbl_receivables'),
  ('tbl_month_snapshots', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_wallet_modules', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_meal_vouchers', 'id_user_wallet', 'tbl_user_wallet'),
  ('tbl_groups', 'id_creator_user', 'tbl_users'),
  ('tbl_group_members', 'id_group', 'tbl_groups'),
  ('tbl_group_members', 'id_user', 'tbl_users')
  -- tbl_group_members.id_invited_by é ON DELETE SET NULL: conferida à parte, abaixo
),
exp_ck(tbl, col) as (values
  ('tbl_allowed_users', 'ds_invite_status'), ('tbl_users', 'ds_role'),
  ('tbl_allowed_users', 'ds_email'), ('tbl_users', 'ds_email'),
  ('tbl_wallet_members', 'ds_permission'),
  ('tbl_expenses', 'vl_amount'), ('tbl_expenses', 'vl_day'),
  ('tbl_extra_expenses', 'vl_amount'), ('tbl_extra_expenses', 'vl_day'),
  ('tbl_extra_expenses', 'dt_start_month'), ('tbl_extra_expenses', 'nr_months'),
  ('tbl_receivables', 'vl_amount'), ('tbl_receivables', 'vl_day'),
  ('tbl_receivables', 'dt_start_month'), ('tbl_receivables', 'nr_months'),
  ('tbl_extra_expenses', 'ds_frequency'), ('tbl_receivables', 'ds_frequency'),
  ('tbl_credit_cards', 'vl_day'), ('tbl_credit_cards', 'dt_day_closing'),
  ('tbl_credit_card_balances', 'vl_amount'), ('tbl_credit_card_balances', 'vl_day'),
  ('tbl_credit_card_invoices', 'dt_month'), ('tbl_credit_card_invoices', 'vl_amount'),
  ('tbl_expense_payments', 'dt_month'),
  ('tbl_receivable_payments', 'dt_month'),
  ('tbl_month_snapshots', 'dt_month'),
  ('tbl_month_snapshots', 'vl_receivables'), ('tbl_month_snapshots', 'nr_receivables'),
  ('tbl_month_snapshots', 'vl_expenses'), ('tbl_month_snapshots', 'nr_expenses'),
  ('tbl_month_snapshots', 'vl_card'), ('tbl_month_snapshots', 'nr_card'),
  ('tbl_month_snapshots', 'vl_extra'), ('tbl_month_snapshots', 'nr_extra'),
  ('tbl_wallet_modules', 'ds_module'),
  ('tbl_meal_vouchers', 'vl_balance'), ('tbl_meal_vouchers', 'vl_amount'),
  ('tbl_meal_vouchers', 'vl_day'),
  ('tbl_groups', 'ds_name'),
  ('tbl_group_members', 'ds_permission'), ('tbl_group_members', 'ds_status')
),
exp_idx(name) as (values
  ('idx_wallet_members_user'), ('idx_expenses_wallet'), ('idx_extra_expenses_wallet'),
  ('idx_receivables_wallet'), ('idx_credit_cards_wallet'), ('idx_credit_card_balances_card'),
  ('tbl_allowed_users_ds_confirm_token_hash_key'),
  ('idx_group_members_user'), ('idx_groups_creator')
),
checks(categoria, item, status, detalhe) as (
  -- extensão e função
  select '1 extensão', 'pgcrypto',
         case when exists (select 1 from pg_extension where extname = 'pgcrypto') then 'OK' else 'FALTA' end,
         'usada por gen_random_uuid()'
  union all
  select '2 função', 'fn_set_dt_updated()',
         case when exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                           where n.nspname = 'public' and p.proname = 'fn_set_dt_updated') then 'OK' else 'FALTA' end,
         'atualiza dt_updated em todo UPDATE'
  -- tabelas
  union all
  select '3 tabela', e.tbl,
         case when t.tbl is null then 'FALTA' else 'OK' end,
         case when t.tbl is null then 'tabela não existe' else '' end
  from exp_tables e left join act_tables t using (tbl)
  -- colunas esperadas
  union all
  select '4 coluna', e.tbl || '.' || e.col,
         case
           when a.col is null then 'FALTA'
           when a.typ <> e.typ or a.nn <> e.nn or (e.has_def and a.def is null) then 'DIFERENTE'
           else 'OK'
         end,
         case
           when a.col is null then 'esperado: ' || e.typ || case when e.nn then ' not null' else '' end
           else concat_ws('; ',
             case when a.typ <> e.typ then 'tipo ' || a.typ || ', esperado ' || e.typ end,
             case when a.nn <> e.nn then case when e.nn then 'aceita nulo, esperado not null' else 'é not null, esperado aceitar nulo' end end,
             case when e.has_def and a.def is null then 'sem default' end)
         end
  from all_exp_cols e left join act_cols a on a.tbl = e.tbl and a.col = e.col
  where exists (select 1 from act_tables t where t.tbl = e.tbl)
  -- colunas que sobraram de versões antigas
  union all
  select '5 coluna a mais', a.tbl || '.' || a.col,
         case when a.nn and a.def is null then 'DIFERENTE' else 'A MAIS' end,
         case when a.nn and a.def is null
              then 'not null sem default: o app não envia essa coluna e os INSERTs vão falhar'
              else 'não é usada pelo app (pode ficar, não atrapalha)' end
  from act_cols a
  where a.tbl in (select tbl from exp_tables)
    and not exists (select 1 from all_exp_cols e where e.tbl = a.tbl and e.col = a.col)
  -- chaves primárias
  union all
  select '6 chave primária', e.tbl || ' (' || array_to_string(e.cols, ', ') || ')',
         case when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'p' and c.cols = e.cols)
              then 'OK' else 'FALTA' end, ''
  from exp_pk e where exists (select 1 from act_tables t where t.tbl = e.tbl)
  -- unique (o login usa upsert em tbl_users.ds_email, as faturas em id_credit_card+dt_month,
  -- os pagamentos de contas fixas em id_expense+dt_month, o histórico em id_user_wallet+dt_month,
  -- os módulos em id_user_wallet+ds_module e o vale-refeição em id_user_wallet)
  union all
  select '7 unique', e.tbl || ' (' || array_to_string(e.cols, ', ') || ')',
         case when exists (select 1 from cons c where c.tbl = e.tbl and c.contype in ('u', 'p') and c.cols = e.cols)
                or exists (select 1 from pg_index i join act_tables t on t.oid = i.indrelid
                           where t.tbl = e.tbl and i.indisunique and i.indpred is null
                             and (select array_agg(a.attname::text order by a.attname)
                                    from unnest(i.indkey::int2[]) u(n)
                                    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = u.n) = e.cols)
              then 'OK' else 'FALTA' end, ''
  from exp_uq e where exists (select 1 from act_tables t where t.tbl = e.tbl)
  -- chaves estrangeiras (precisam ser ON DELETE CASCADE: apagar cartão apaga recorrentes e faturas)
  union all
  select '8 chave estrangeira', e.tbl || '.' || e.col || ' → ' || e.ref_tbl,
         case
           when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'f' and c.cols = array[e.col]
                          and c.ref_tbl = e.ref_tbl and c.deltype = 'c') then 'OK'
           when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'f' and c.cols = array[e.col]) then 'DIFERENTE'
           else 'FALTA'
         end,
         case
           when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'f' and c.cols = array[e.col]
                          and c.ref_tbl = e.ref_tbl and c.deltype = 'c') then 'on delete cascade'
           when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'f' and c.cols = array[e.col])
             then 'existe, mas sem ON DELETE CASCADE (ou aponta para outra tabela)'
           else 'esperado on delete cascade'
         end
  from exp_fk e where exists (select 1 from act_tables t where t.tbl = e.tbl)
  -- quem convidou: se a pessoa for apagada, o convite fica, só sem o autor (migration 0008)
  union all
  select '8 chave estrangeira', 'tbl_group_members.id_invited_by → tbl_users',
         case
           when exists (select 1 from cons c where c.tbl = 'tbl_group_members' and c.contype = 'f'
                          and c.cols = array['id_invited_by'] and c.ref_tbl = 'tbl_users'
                          and c.deltype = 'n') then 'OK'
           when exists (select 1 from cons c where c.tbl = 'tbl_group_members' and c.contype = 'f'
                          and c.cols = array['id_invited_by']) then 'DIFERENTE'
           else 'FALTA'
         end,
         'esperado on delete set null'
  where exists (select 1 from act_tables t where t.tbl = 'tbl_group_members')
  -- checks
  union all
  select '9 check', e.tbl || '.' || e.col,
         case when exists (select 1 from cons c where c.tbl = e.tbl and c.contype = 'c' and e.col = any (c.cols))
              then 'OK' else 'FALTA' end, ''
  from exp_ck e where exists (select 1 from act_cols a where a.tbl = e.tbl and a.col = e.col)
  -- o check de ds_role precisa aceitar o nível Proprietário (migration 0003)
  union all
  select '9 check', 'tbl_users.ds_role aceita owner',
         case when exists (select 1 from pg_constraint k join act_tables t on t.oid = k.conrelid
                           where t.tbl = 'tbl_users' and k.contype = 'c'
                             and pg_get_constraintdef(k.oid) like '%ds_role%'
                             and pg_get_constraintdef(k.oid) like '%owner%')
              then 'OK' else 'DIFERENTE' end,
         'esperado: ds_role in (owner, admin, user)'
  where exists (select 1 from act_cols a where a.tbl = 'tbl_users' and a.col = 'ds_role')
  -- índices
  union all
  select '10 índice', e.name,
         case when to_regclass('public.' || e.name) is not null then 'OK' else 'FALTA' end, ''
  from exp_idx e
  -- triggers de dt_updated
  union all
  select '11 trigger', 'trg_' || e.tbl || '_dt_updated',
         case when exists (select 1 from pg_trigger g join act_tables t on t.oid = g.tgrelid
                           join pg_proc p on p.oid = g.tgfoid
                           where t.tbl = e.tbl and not g.tgisinternal and p.proname = 'fn_set_dt_updated')
              then 'OK' else 'FALTA' end, 'before update → fn_set_dt_updated()'
  from exp_tables e where exists (select 1 from act_tables t where t.tbl = e.tbl)
  -- RLS ligado e sem políticas (o app usa só a service role)
  union all
  select '12 RLS', t.tbl,
         case when not t.rls then 'FALTA'
              when exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tbl) then 'ATENÇÃO'
              else 'OK' end,
         case when not t.rls then 'RLS desligado: a chave anon consegue ler a tabela'
              when exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tbl)
                then 'tem políticas: ' || (select string_agg(p.policyname, ', ') from pg_policies p
                                            where p.schemaname = 'public' and p.tablename = t.tbl)
                     || ' (o schema espera nenhuma; confira se não liberam acesso público)'
              else 'ligado, sem políticas' end
  from act_tables t where t.tbl in (select tbl from exp_tables)
  -- primeiro acesso: precisa existir alguém liberado que administre (admin ou owner)
  union all
  select '13 dados', 'admin ou proprietário liberado no login',
         case when x.n is null then 'FALTA' when x.n > 0 then 'OK' else 'FALTA' end,
         case when x.n is null then 'tabelas de acesso incompletas'
              when x.n > 0 then x.emails
              else 'nenhum e-mail com ds_invite_status = accepted e ds_role admin ou owner' end
  from (
    select
      case when (select count(*) from act_cols a
                 where (a.tbl, a.col) in (('tbl_allowed_users', 'ds_email'), ('tbl_allowed_users', 'ds_invite_status'),
                                          ('tbl_users', 'ds_email'), ('tbl_users', 'ds_role'))) = 4
        then (xpath('/row/n/text()', query_to_xml(
               'select count(*) as n from tbl_allowed_users a join tbl_users u on u.ds_email = a.ds_email
                where a.ds_invite_status = ''accepted'' and u.ds_role in (''admin'', ''owner'')', false, true, '')))[1]::text::int
      end as n,
      case when (select count(*) from act_cols a
                 where (a.tbl, a.col) in (('tbl_allowed_users', 'ds_email'), ('tbl_allowed_users', 'ds_invite_status'),
                                          ('tbl_users', 'ds_email'), ('tbl_users', 'ds_role'))) = 4
        then (xpath('/row/e/text()', query_to_xml(
               'select string_agg(a.ds_email || '' ('' || u.ds_role || '')'', '', '') as e from tbl_allowed_users a join tbl_users u on u.ds_email = a.ds_email
                where a.ds_invite_status = ''accepted'' and u.ds_role in (''admin'', ''owner'')', false, true, '')))[1]::text
      end as emails
  ) x
  -- e-mails com maiúsculas (o login compara em minúsculas e não encontraria a pessoa)
  union all
  select '13 dados', 'e-mails em minúsculas',
         case when x.n is null then 'FALTA' when x.n = 0 then 'OK' else 'ATENÇÃO' end,
         case when x.n is null then 'tabelas de acesso incompletas'
              when x.n = 0 then ''
              else x.n || ' e-mail(s) com maiúsculas; rode o 02_corrigir_schema.sql' end
  from (
    select
      case when (select count(*) from act_cols a
                 where (a.tbl, a.col) in (('tbl_allowed_users', 'ds_email'), ('tbl_users', 'ds_email'))) = 2
        then (xpath('/row/n/text()', query_to_xml(
               'select (select count(*) from tbl_allowed_users where ds_email <> lower(ds_email))
                     + (select count(*) from tbl_users where ds_email <> lower(ds_email)) as n',
               false, true, '')))[1]::text::int
      end as n
  ) x
  -- proprietário: opcional, só é definido pelo banco (migration 0003 ou o 02, seção 4)
  union all
  select '13 dados', 'proprietário definido',
         case when x.n is null then 'FALTA' when x.n > 0 then 'OK' else 'ATENÇÃO' end,
         case when x.n is null then 'tabelas de acesso incompletas'
              when x.n > 0 then x.emails
              else 'ninguém com ds_role = owner; troque o e-mail na seção 4 do 02 e rode' end
  from (
    select
      case when (select count(*) from act_cols a
                 where (a.tbl, a.col) in (('tbl_users', 'ds_email'), ('tbl_users', 'ds_role'))) = 2
        then (xpath('/row/n/text()', query_to_xml(
               'select count(*) as n from tbl_users where ds_role = ''owner''', false, true, '')))[1]::text::int
      end as n,
      case when (select count(*) from act_cols a
                 where (a.tbl, a.col) in (('tbl_users', 'ds_email'), ('tbl_users', 'ds_role'))) = 2
        then (xpath('/row/e/text()', query_to_xml(
               'select string_agg(ds_email, '', '') as e from tbl_users where ds_role = ''owner''',
               false, true, '')))[1]::text
      end as emails
  ) x
)
select status, categoria, item, detalhe
from (
  select
    'RESUMO' as status,
    '0 resumo' as categoria,
    case when count(*) filter (where status in ('FALTA', 'DIFERENTE')) > 0
         then 'PRECISA ATUALIZAR: rode o 02_corrigir_schema.sql'
         when count(*) filter (where status = 'ATENÇÃO') > 0
         then 'Banco atualizado, mas confira as linhas ATENÇÃO'
         else 'Banco atualizado, não precisa rodar nada' end as item,
    count(*) filter (where status = 'FALTA') || ' falta(m), '
      || count(*) filter (where status = 'DIFERENTE') || ' diferente(s), '
      || count(*) filter (where status = 'ATENÇÃO') || ' atenção, '
      || count(*) filter (where status = 'OK') || ' ok' as detalhe
  from checks
  union all
  select status, categoria, item, detalhe from checks
) r
order by
  case status when 'RESUMO' then 0 when 'FALTA' then 1 when 'DIFERENTE' then 2 when 'ATENÇÃO' then 3 when 'A MAIS' then 4 else 5 end,
  split_part(categoria, ' ', 1)::int, item;
