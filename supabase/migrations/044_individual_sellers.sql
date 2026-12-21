-- 044_individual_sellers.sql
-- الشراء من شخص عادي: يتسجل كطرف بنفس جدول الموردين بعلامة تميزه عن الموردين الدائمين

alter table public.suppliers
  add column if not exists is_individual boolean not null default false;
