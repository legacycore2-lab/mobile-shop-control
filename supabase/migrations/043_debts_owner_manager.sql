-- 043_debts_owner_manager.sql
-- "ليا و عليا" للمالك والمدير

alter policy debts_owner on public.debts
  using (public."current_role"() in ('owner','manager'))
  with check (public."current_role"() in ('owner','manager'));
alter policy debts_owner on public.debts rename to debts_owner_manager;

alter policy debt_payments_owner on public.debt_payments
  using (public."current_role"() in ('owner','manager'))
  with check (public."current_role"() in ('owner','manager'));
alter policy debt_payments_owner on public.debt_payments rename to debt_payments_owner_manager;
