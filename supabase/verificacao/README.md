# Verificar e atualizar o banco do PeachOrganizer

Onde colar: Supabase → seu projeto → **SQL Editor** (menu da esquerda) → **New query** → cole → **Run**.

## 1. Verificar (não altera nada)

Cole o `01_verificar_schema.sql` inteiro e rode. A **primeira linha (RESUMO)** já responde:

- **"Banco atualizado, não precisa rodar nada"** → pronto, nada a fazer.
- **"PRECISA ATUALIZAR"** → vá para o passo 2.

As demais linhas mostram item por item (extensão, função, tabelas, colunas com tipo/nulo/default, chaves, unique, FKs com cascade, checks, índices, triggers, RLS, se existe um admin ou proprietário liberado no login, se os e-mails estão em minúsculas e quem é o proprietário):

| Status | Significado |
|---|---|
| FALTA | não existe no banco |
| DIFERENTE | existe, mas difere do que o código espera |
| ATENÇÃO | não quebra o app, mas vale olhar (ex.: políticas RLS que podem liberar acesso público) |
| A MAIS | coluna antiga que o app não usa mais; pode ficar |
| OK | igual ao repositório |

## 2. Corrigir (só se o passo 1 pedir)

1. Abra o `02_corrigir_schema.sql` e troque `seu-email@gmail.com` (no fim do arquivo) pelo seu e-mail do Google. Esse e-mail fica liberado e com o nível **Proprietário**, que só pode ser definido pelo banco (a tela de administração nunca altera).
2. Cole tudo no SQL Editor e rode. Se o Supabase avisar de "operação destrutiva", pode confirmar: o único `drop` é o de FKs antigas sem cascade, trocadas pela versão nova. Nenhuma tabela, coluna ou linha é apagada.
3. Rode o `01_verificar_schema.sql` de novo. O RESUMO deve dizer "Banco atualizado".

O script é idempotente: pode rodar várias vezes, em banco vazio ou com parte das tabelas. Tudo roda numa transação; se algo der erro, nada é aplicado.
