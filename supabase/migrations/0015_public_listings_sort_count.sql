-- Add sort parameter and total matching count to public listings RPC.

drop function if exists public.get_public_listings(text, text, text, integer, integer, text, integer, integer);

create or replace function public.get_public_listings(
  p_search text default '',
  p_category text default 'All',
  p_listing_type text default 'all',
  p_min_price integer default null,
  p_max_price integer default null,
  p_condition text default 'All',
  p_offset integer default 0,
  p_limit integer default 21,
  p_sort text default 'newest'
)
returns table (
  id uuid,
  title text,
  category text,
  listing_type text,
  price integer,
  swap_wanted text,
  condition text,
  photos text[],
  status text,
  created_at timestamptz,
  owner_year text,
  total_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    i.id,
    i.title,
    i.category,
    i.listing_type,
    i.price,
    i.swap_wanted,
    i.condition,
    i.photos,
    i.status,
    i.created_at,
    p.year as owner_year,
    count(*) over() as total_count
  from public.items i
  left join public.profiles p on p.id = i.owner_id
  where i.status in ('available', 'reserved')
    and (
      nullif(trim(coalesce(p_search, '')), '') is null
      or i.title ilike '%' || replace(replace(trim(p_search), '%', ''), '_', '') || '%'
    )
    and (p_category is null or p_category = 'All' or i.category = p_category)
    and (p_listing_type is null or p_listing_type = 'all' or i.listing_type = p_listing_type)
    and (p_condition is null or p_condition = 'All' or i.condition = p_condition)
    and (p_min_price is null or i.price >= p_min_price)
    and (p_max_price is null or i.price <= p_max_price)
  order by
    case when p_sort = 'price_asc' then coalesce(i.price, 2147483647) end asc,
    case when p_sort = 'price_desc' then coalesce(i.price, -1) end desc,
    i.created_at desc
  offset greatest(coalesce(p_offset, 0), 0)
  limit least(greatest(coalesce(p_limit, 21), 1), 50);
$$;

revoke all on function public.get_public_listings(text, text, text, integer, integer, text, integer, integer, text) from public;
grant execute on function public.get_public_listings(text, text, text, integer, integer, text, integer, integer, text) to anon, authenticated;
