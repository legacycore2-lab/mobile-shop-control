-- 042_personal_debts.sql
-- "ليا و عليا": مديونيات منفصلة تماماً عن حسابات المحل — للمالك فقط

create table if not exists public.debts (
  id         uuid          primary key default gen_random_uuid(),
  direction  text          not null check (direction in ('receivable','payable')),
  party_name text          not null check (btrim(party_name) <> ''),
  amount     numeric(12,2) not null check (amount > 0),
  due_date   date,
  notes      text,
  created_at timestamptz   not null default now()
);

create table if not exists public.debt_payments (
  id         uuid          primary key default gen_random_uuid(),
  debt_id    uuid          not null references public.debts(id) on delete cascade,
  amount     numeric(12,2) not null check (amount > 0),
  paid_on    date          not null default current_date,
  created_at timestamptz   not null default now()
);

create index if not exists debt_payments_debt_idx on public.debt_payments(debt_id);

-- المدفوع لا يزيد عن أصل المبلغ
create or replace function public.trg_check_debt_payment()
returns trigger language plpgsql as $$
declare
  v_amount numeric(12,2);
  v_paid   numeric(12,2);
begin
  select amount into v_amount from public.debts where id = new.debt_id for update;
  select coalesce(sum(amount), 0) into v_paid
    from public.debt_payments where debt_id = new.debt_id and id <> new.id;
  if v_paid + new.amount > v_amount then
    raise exception 'المبلغ أكبر من المتبقي';
  end if;
  return new;
end $$;

drop trigger if exists debt_payments_check on public.debt_payments;
create trigger debt_payments_check
  before insert or update on public.debt_payments
  for each row execute function public.trg_check_debt_payment();

create or replace function public.trg_check_debt_amount()
returns trigger language plpgsql as $$
begin
  if new.amount < (select coalesce(sum(amount), 0) from public.debt_payments where debt_id = new.id) then
    raise exception 'المبلغ أقل من اللي اتسدد بالفعل';
  end if;
  return new;
end $$;

drop trigger if exists debts_check_amount on public.debts;
create trigger debts_check_amount
  before update of amount on public.debts
  for each row execute function public.trg_check_debt_amount();

alter table public.debts         enable row level security;
alter table public.debt_payments enable row level security;

drop policy if exists debts_owner on public.debts;
create policy debts_owner on public.debts
  for all to authenticated
  using (public."current_role"() = 'owner')
  with check (public."current_role"() = 'owner');

drop policy if exists debt_payments_owner on public.debt_payments;
create policy debt_payments_owner on public.debt_payments
  for all to authenticated
  using (public."current_role"() = 'owner')
  with check (public."current_role"() = 'owner');

revoke all on public.debts, public.debt_payments from anon;
grant select, insert, update, delete on public.debts, public.debt_payments to authenticated;
