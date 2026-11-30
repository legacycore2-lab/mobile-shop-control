-- 041_restore_stock_on_cancel.sql
-- 1) إلغاء فاتورة البيع يرجع كميات المنتجات للمخزن
-- 2) حذف مسودة بيع يرجع الأجهزة والمنتجات
-- 3) ممنوع إلغاء فاتورة شراء فيها جهاز اتباع

create or replace function public.cancel_sale_invoice(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_status text;
begin
  select status into v_status
  from public.sale_invoices
  where id = p_invoice_id
  for update;

  if not found then
    raise exception 'INVOICE_NOT_FOUND';
  end if;

  if v_status = 'cancelled' then
    raise exception 'INVOICE_ALREADY_CANCELLED';
  end if;

  insert into public.sale_invoice_cancel_snapshots
    (invoice_id, total_amount, discount, devices, products)
  select
    si.id,
    coalesce(si.total_amount, 0),
    coalesce(si.discount, 0),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',                   sid.id,
        'device_id',            sid.device_id,
        'actual_selling_price', sid.actual_selling_price,
        'brand_name',           coalesce(mb.name, '—'),
        'model_name',           coalesce(mm.name, '—'),
        'imei1',                coalesce(md.imei1, '—'),
        'cost_price',           coalesce(md.cost_price, 0)
      ))
      from public.sale_invoice_devices sid
      left join public.mobile_devices md on md.id = sid.device_id
      left join public.mobile_models  mm on mm.id = md.model_id
      left join public.mobile_brands  mb on mb.id = mm.brand_id
      where sid.invoice_id = si.id
    ), '[]'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',           sip.id,
        'product_id',   sip.product_id,
        'quantity',     sip.quantity,
        'unit_price',   sip.unit_price,
        'subtotal',     sip.subtotal,
        'product_name', coalesce(p.name, '—'),
        'unit',         coalesce(p.unit, 'قطعة'),
        'cost_price',   coalesce(p.cost_price, 0)
      ))
      from public.sale_invoice_products sip
      left join public.products p on p.id = sip.product_id
      where sip.invoice_id = si.id
    ), '[]'::jsonb)
  from public.sale_invoices si
  where si.id = p_invoice_id
  on conflict (invoice_id) do nothing;

  update public.mobile_devices
  set
    status               = 'in_stock',
    sold_to_customer_id  = null,
    actual_selling_price = null,
    sold_at              = null,
    sold_by              = null,
    sale_invoice_id      = null,
    updated_at           = now()
  where id in (
    select device_id from public.sale_invoice_devices
    where invoice_id = p_invoice_id
  );

  -- البيع خصم الكميات وقت إنشاء الفاتورة، فالإلغاء يرجعها (قبل مسح البنود)
  update public.products p
  set stock_qty = p.stock_qty + l.qty, updated_at = now()
  from (
    select product_id, sum(quantity) as qty
    from public.sale_invoice_products
    where invoice_id = p_invoice_id
    group by product_id
  ) l
  where p.id = l.product_id;

  delete from public.sale_invoice_devices  where invoice_id = p_invoice_id;
  delete from public.sale_invoice_products where invoice_id = p_invoice_id;

  -- الفاتورة اتلغت: امسح دفعاتها عشان ما يفضلش رصيد معلّق
  delete from public.payments
  where invoice_id = p_invoice_id and payment_type = 'sale';

  update public.sale_invoices
  set status = 'cancelled', paid_amount = 0, updated_at = now()
  where id = p_invoice_id;

  -- طلب الكتالوج المرتبط بالفاتورة يتحول لملغي
  update public.catalog_orders
  set status = 'cancelled', updated_at = now()
  where sale_invoice_id = p_invoice_id
    and status <> 'cancelled';
end;
$function$;

create or replace function public.restore_draft_sale_on_delete()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
begin
  update public.mobile_devices
  set status = 'in_stock', sold_to_customer_id = null, actual_selling_price = null,
      sold_at = null, sold_by = null, sale_invoice_id = null, updated_at = now()
  where sale_invoice_id = old.id
     or id in (select device_id from public.sale_invoice_devices where invoice_id = old.id);

  update public.products p
  set stock_qty = p.stock_qty + l.qty, updated_at = now()
  from (
    select product_id, sum(quantity) as qty
    from public.sale_invoice_products
    where invoice_id = old.id
    group by product_id
  ) l
  where p.id = l.product_id;

  delete from public.payments where invoice_id = old.id and payment_type = 'sale';

  return old;
end;
$function$;

revoke execute on function public.restore_draft_sale_on_delete() from public, anon, authenticated;

-- قبل المسح، والبنود لسه موجودة
drop trigger if exists trg_restore_draft_sale on public.sale_invoices;
create trigger trg_restore_draft_sale
before delete on public.sale_invoices
for each row when (old.status = 'draft')
execute function public.restore_draft_sale_on_delete();

create or replace function public.cancel_purchase_invoice(
  p_invoice_id uuid,
  p_reason     text default null
)
returns void
language plpgsql
security invoker
set search_path to 'public', 'pg_temp'
as $$
declare
  v_status text;
  v_line   record;
  v_sold   text;
begin
  select status into v_status
  from public.purchase_invoices
  where id = p_invoice_id;

  if not found then
    raise exception 'الفاتورة غير موجودة';
  end if;

  if v_status = 'cancelled' then
    raise exception 'الفاتورة ملغاة بالفعل';
  end if;

  select string_agg(d.imei1, '، ') into v_sold
  from public.purchase_invoice_devices l
  join public.mobile_devices d on d.id = l.device_id
  where l.invoice_id = p_invoice_id and d.status = 'sold';

  if v_sold is not null then
    raise exception 'مينفعش تلغي الفاتورة: فيها أجهزة اتباعت (%). الغي فاتورة البيع الأول', v_sold;
  end if;

  if v_status = 'confirmed' then

    for v_line in
      select product_id, quantity
      from public.purchase_invoice_products
      where invoice_id = p_invoice_id
    loop
      update public.products
      set stock_qty  = greatest(0, stock_qty - v_line.quantity),
          updated_at = now()
      where id = v_line.product_id;
    end loop;

    update public.mobile_devices
    set status     = 'cancelled',
        updated_at = now()
    where id in (
      select device_id
      from public.purchase_invoice_devices
      where invoice_id = p_invoice_id
    )
    and status = 'in_stock';

  end if;

  update public.purchase_invoices
  set status              = 'cancelled',
      cancellation_reason = p_reason,
      updated_at          = now()
  where id = p_invoice_id;

  if v_status = 'confirmed' then
    for v_line in
      select product_id
      from public.purchase_invoice_products
      where invoice_id = p_invoice_id
    loop
      perform public.refresh_product_prices(v_line.product_id);
    end loop;
  end if;
end;
$$;
