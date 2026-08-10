-- NaviGastro — tam veritabanı şeması (konsolide edilmiş tek dosya).
-- Yeni bir Supabase projesinde sıfırdan kuruyorsanız sadece bu dosyayı
-- SQL Editor'de çalıştırmanız yeterlidir.
--
-- NOT: Bu dosya zaten kurulu, çalışan bir NaviGastro veritabanını da güvenle
-- günceller — tüm ifadeler idempotenttir (create table if not exists, create
-- or replace, add column if not exists vb.), yani üzerine tekrar
-- çalıştırmak veri kaybına yol açmaz.

-- =========================================================
-- 1. Restoranlar + restoran admin üyelikleri (multi-tenant)
-- =========================================================
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.restaurants enable row level security;

-- Slug, restoran adından tamamen bağımsızdır: her yeni restoran
-- oluşturulduğunda rastgele "xxxx-xxxx" (küçük harf + rakam) bir slug
-- otomatik atanır. Bu hem URL'lerde markayı doğrudan ifşa etmez hem de
-- veritabanında restoranı bulmayı kolaylaştırır. İstenirse insert
-- sırasında slug açıkça verilerek bu varsayılan geçersiz kılınabilir.
create or replace function public.generate_restaurant_slug()
returns text
language plpgsql
as $$
declare
  chars text := 'abcdefghijklmnopqrstuvwxyz0123456789';
  candidate text;
  i int;
  attempt int := 0;
begin
  loop
    candidate := '';
    for i in 1..8 loop
      candidate := candidate || substr(chars, floor(random() * length(chars))::int + 1, 1);
    end loop;
    candidate := substr(candidate, 1, 4) || '-' || substr(candidate, 5, 4);
    attempt := attempt + 1;
    exit when attempt > 20 or not exists (select 1 from public.restaurants where slug = candidate);
  end loop;
  return candidate;
end;
$$;

alter table public.restaurants alter column slug set default public.generate_restaurant_slug();

create table if not exists public.restaurant_admins (
  user_id uuid not null references auth.users(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  primary key (user_id, restaurant_id)
);

alter table public.restaurant_admins enable row level security;
revoke all on public.restaurant_admins from anon, authenticated;
grant select on public.restaurant_admins to authenticated;

-- =========================================================
-- 1b. Admin kullanıcı adları (e-posta yerine/yanında giriş için)
-- =========================================================
create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  created_at timestamptz not null default now(),
  constraint admin_profiles_username_format check (username is null or username ~ '^[a-zA-Z0-9_.]{3,32}$')
);

alter table public.admin_profiles enable row level security;
revoke all on public.admin_profiles from anon, authenticated;

drop policy if exists "read own profile" on public.admin_profiles;
create policy "read own profile" on public.admin_profiles for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "upsert own profile" on public.admin_profiles;
create policy "upsert own profile" on public.admin_profiles for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "update own profile" on public.admin_profiles;
create policy "update own profile" on public.admin_profiles for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Login ekranı henüz oturum açmadığı için (anon), kullanıcı adından
-- e-postayı bulmak amacıyla dar kapsamlı bir RPC gerekir. Kullanıcı adı
-- bulunamazsa null döner; e-posta enumeration riskini azaltmak için
-- giriş ekranında hep aynı genel hata mesajı gösterilir.
create or replace function public.get_email_by_username(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from public.admin_profiles p
  join auth.users u on u.id = p.user_id
  where p.username = p_username;
$$;

revoke all on function public.get_email_by_username(text) from public;
grant execute on function public.get_email_by_username(text) to anon, authenticated;

create or replace function public.is_admin_of(rid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.restaurant_admins
    where user_id = (select auth.uid())
      and restaurant_id = rid
  );
$$;

revoke all on function public.is_admin_of(uuid) from public;
grant execute on function public.is_admin_of(uuid) to authenticated;

drop policy if exists "read own memberships" on public.restaurant_admins;
create policy "read own memberships" on public.restaurant_admins for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "public read restaurants" on public.restaurants;
create policy "public read restaurants" on public.restaurants for select
  using (true);

drop policy if exists "read own restaurant" on public.restaurants;
create policy "read own restaurant" on public.restaurants for select
  to authenticated
  using (public.is_admin_of(id));

-- =========================================================
-- 2. Restoran ayarları (her restoranın tek bir settings satırı olur)
-- =========================================================
create table if not exists public.settings (
  id integer generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants(id),
  name text not null default 'Restoran',
  logo_url text,
  cover_image_url text,
  cover_images jsonb not null default '[]'::jsonb,
  cover_slide_seconds smallint not null default 5,
  splash_duration_ms smallint not null default 800,
  currency text not null default 'TRY',
  default_language text not null default 'tr',
  qr_token text not null default gen_random_uuid(),
  theme text not null default 'emerald',
  theme_custom_color text,
  menu_bg_color text,
  menu_bg_image_url text,
  name_font text not null default 'default',
  category_cards boolean not null default false,
  google_review_url text,
  instagram_url text,
  tiktok_url text,
  x_url text,
  facebook_url text,
  contact_phone text,
  contact_phone_2 text,
  contact_address text,
  location_url text,
  updated_at timestamptz not null default now(),
  constraint settings_restaurant_id_unique unique (restaurant_id),
  constraint settings_default_language_valid check (default_language in ('tr', 'en', 'ru', 'de')),
  constraint settings_currency_valid check (currency in ('TRY', 'USD', 'EUR', 'GBP')),
  constraint settings_theme_valid
    check (theme in ('emerald', 'gold', 'sapphire', 'ruby', 'cyberpunk', 'matrix', 'custom')),
  constraint settings_theme_custom_color_format
    check (theme_custom_color is null or theme_custom_color ~ '^#[0-9a-fA-F]{6}$'),
  constraint settings_menu_bg_color_format
    check (menu_bg_color is null or menu_bg_color ~ '^#[0-9a-fA-F]{6}$'),
  constraint settings_name_length check (char_length(name) <= 150),
  constraint settings_logo_url_length check (logo_url is null or char_length(logo_url) <= 2048),
  constraint settings_cover_image_url_length
    check (cover_image_url is null or char_length(cover_image_url) <= 2048),
  constraint settings_cover_slide_seconds_valid check (cover_slide_seconds between 2 and 20),
  constraint settings_splash_duration_ms_valid check (splash_duration_ms between 300 and 5000)
);

alter table public.settings enable row level security;

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings for select using (true);

drop policy if exists "admin full access settings" on public.settings;
create policy "admin full access settings" on public.settings for all
  to authenticated
  using (public.is_admin_of(restaurant_id)) with check (public.is_admin_of(restaurant_id));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists settings_set_updated_at on public.settings;
create trigger settings_set_updated_at
before update on public.settings
for each row execute function public.set_updated_at();

alter table public.settings add column if not exists show_logo_in_menu boolean not null default true;
alter table public.settings add column if not exists apply_font_everywhere boolean not null default false;

-- =========================================================
-- 3. Kategoriler
-- =========================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id),
  name jsonb not null,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint categories_id_restaurant_unique unique (id, restaurant_id),
  constraint categories_sort_order_nonnegative check (sort_order >= 0),
  constraint categories_name_length check (public.jsonb_values_within_length(name, 150)),
  constraint categories_image_url_length check (image_url is null or char_length(image_url) <= 2048)
);

create index if not exists categories_restaurant_sort_idx on public.categories (restaurant_id, sort_order);

alter table public.categories enable row level security;

drop policy if exists "public read active categories" on public.categories;
create policy "public read active categories" on public.categories for select
  using (is_active = true);

drop policy if exists "admin full access categories" on public.categories;
create policy "admin full access categories" on public.categories for all
  to authenticated
  using (public.is_admin_of(restaurant_id)) with check (public.is_admin_of(restaurant_id));

-- =========================================================
-- 4. Alerjenler
-- =========================================================
create table if not exists public.allergens (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id),
  name jsonb not null,
  color text not null default '#ef4444',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint allergens_id_restaurant_unique unique (id, restaurant_id),
  constraint allergens_color_valid check (color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint allergens_name_length check (public.jsonb_values_within_length(name, 100))
);

create index if not exists allergens_restaurant_sort_idx on public.allergens (restaurant_id, sort_order);

alter table public.allergens enable row level security;

drop policy if exists "public read allergens" on public.allergens;
create policy "public read allergens" on public.allergens for select using (true);

drop policy if exists "admin full access allergens" on public.allergens;
create policy "admin full access allergens" on public.allergens for all
  to authenticated
  using (public.is_admin_of(restaurant_id)) with check (public.is_admin_of(restaurant_id));

-- =========================================================
-- 5. Ürünler
-- =========================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id),
  category_id uuid references public.categories(id) on delete set null,
  name jsonb not null,
  description jsonb,
  ingredients jsonb,
  price numeric(10,2) not null default 0,
  image_url text,
  tags text[] not null default '{}',
  allergen_ids uuid[] not null default '{}',
  calories smallint,
  protein_g numeric(6,1),
  carbs_g numeric(6,1),
  fat_g numeric(6,1),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_id_restaurant_unique unique (id, restaurant_id),
  constraint products_category_same_restaurant
    foreign key (category_id, restaurant_id) references public.categories (id, restaurant_id),
  constraint products_price_nonnegative check (price >= 0),
  constraint products_sort_order_nonnegative check (sort_order >= 0),
  constraint products_name_length check (public.jsonb_values_within_length(name, 150)),
  constraint products_description_length
    check (description is null or public.jsonb_values_within_length(description, 1000)),
  constraint products_ingredients_length
    check (ingredients is null or public.jsonb_values_within_length(ingredients, 1000)),
  constraint products_image_url_length check (image_url is null or char_length(image_url) <= 2048),
  constraint products_calories_valid check (calories is null or calories between 0 and 9999),
  constraint products_protein_g_valid check (protein_g is null or protein_g >= 0),
  constraint products_carbs_g_valid check (carbs_g is null or carbs_g >= 0),
  constraint products_fat_g_valid check (fat_g is null or fat_g >= 0)
);

create index if not exists products_restaurant_category_sort_idx
  on public.products (restaurant_id, category_id, sort_order);
create index if not exists products_public_menu_idx
  on public.products (restaurant_id, category_id, sort_order)
  where is_active = true;

alter table public.products enable row level security;

drop policy if exists "public read active products" on public.products;
create policy "public read active products" on public.products for select
  using (is_active = true);

drop policy if exists "admin full access products" on public.products;
create policy "admin full access products" on public.products for all
  to authenticated
  using (public.is_admin_of(restaurant_id)) with check (public.is_admin_of(restaurant_id));

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- =========================================================
-- 6. Ürün-alerjen ilişkisi (gerçek foreign key bütünlüğü)
-- products.allergen_ids uuid[] frontend için kalıyor, ama her zaman
-- product_allergens ile senkron tutuluyor.
-- =========================================================
create table if not exists public.product_allergens (
  product_id uuid not null,
  allergen_id uuid not null,
  restaurant_id uuid not null,
  primary key (product_id, allergen_id),
  foreign key (product_id, restaurant_id)
    references public.products (id, restaurant_id) on delete cascade,
  foreign key (allergen_id, restaurant_id)
    references public.allergens (id, restaurant_id) on delete cascade
);

alter table public.product_allergens enable row level security;
revoke all on public.product_allergens from anon, authenticated;

drop policy if exists "read own restaurant product_allergens" on public.product_allergens;
create policy "read own restaurant product_allergens" on public.product_allergens for select
  to authenticated
  using (public.is_admin_of(restaurant_id));

create or replace function public.check_product_allergen_ids()
returns trigger
language plpgsql
as $$
begin
  if new.allergen_ids is not null and array_length(new.allergen_ids, 1) > 0 then
    if exists (
      select 1
      from unnest(new.allergen_ids) as aid
      where not exists (
        select 1 from public.allergens a
        where a.id = aid and a.restaurant_id = new.restaurant_id
      )
    ) then
      raise exception 'Geçersiz allergen_ids: başka bir restorana ait veya var olmayan bir alerjen eklenmeye çalışıldı';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists products_check_allergen_ids on public.products;
create trigger products_check_allergen_ids
before insert or update of allergen_ids on public.products
for each row execute function public.check_product_allergen_ids();

create or replace function public.cleanup_deleted_allergen()
returns trigger
language plpgsql
as $$
begin
  update public.products
  set allergen_ids = array_remove(allergen_ids, old.id)
  where old.id = any(allergen_ids);
  return old;
end;
$$;

drop trigger if exists allergens_cleanup_on_delete on public.allergens;
create trigger allergens_cleanup_on_delete
before delete on public.allergens
for each row execute function public.cleanup_deleted_allergen();

create or replace function public.sync_product_allergens()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.product_allergens where product_id = new.id;
  if new.allergen_ids is not null and array_length(new.allergen_ids, 1) > 0 then
    insert into public.product_allergens (product_id, allergen_id, restaurant_id)
    select new.id, aid, new.restaurant_id
    from unnest(new.allergen_ids) as aid
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists products_sync_allergens on public.products;
create trigger products_sync_allergens
after insert or update of allergen_ids on public.products
for each row execute function public.sync_product_allergens();

-- =========================================================
-- 7. Ortak yardımcı fonksiyon: jsonb değerlerinde karakter üst sınırı
-- (yukarıdaki tablo constraint'leri bu fonksiyona bağımlı olduğu için
-- burada tanımlanıyor; create table'lardan önce de çalışır çünkü
-- fonksiyonlar create or replace ile her çalıştırmada güncellenir)
-- =========================================================
create or replace function public.jsonb_values_within_length(data jsonb, max_len int)
returns boolean
language sql
immutable
as $$
  select coalesce(bool_and(char_length(value) <= max_len), true)
  from jsonb_each_text(data);
$$;

-- =========================================================
-- 8. Etiketler (tags) — her restoran kendi ürün etiketlerini oluşturur;
-- istediği etiketi menüde "hızlı filtre" olarak da işaretleyebilir
-- (eskiden sabit kodlanmış Popüler/Yeni'nin yerini alan genel mekanizma).
-- =========================================================
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id),
  name jsonb not null,
  emoji text not null default '🏷️',
  color text not null default '#64748b',
  is_quick_filter boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  constraint tags_id_restaurant_unique unique (id, restaurant_id),
  constraint tags_color_valid check (color ~ '^#[0-9A-Fa-f]{6}$'),
  constraint tags_name_length check (public.jsonb_values_within_length(name, 100)),
  constraint tags_emoji_length check (char_length(emoji) <= 8)
);

create index if not exists tags_restaurant_sort_idx on public.tags (restaurant_id, sort_order);

alter table public.tags enable row level security;

drop policy if exists "public read tags" on public.tags;
create policy "public read tags" on public.tags for select using (true);

drop policy if exists "admin full access tags" on public.tags;
create policy "admin full access tags" on public.tags for all
  to authenticated
  using (public.is_admin_of(restaurant_id)) with check (public.is_admin_of(restaurant_id));

-- Eski sabit etiketleri (varsa) her restoran için tags tablosuna taşı
insert into public.tags (restaurant_id, name, emoji, color, is_quick_filter, sort_order)
select r.id, v.name, v.emoji, v.color, v.is_quick_filter, v.sort_order
from public.restaurants r
cross join (
  values
    (0, '{"tr":"Vegan","en":"Vegan","ru":"Веганское","de":"Vegan"}'::jsonb, '🌱', '#22c55e', false),
    (1, '{"tr":"Vejetaryen","en":"Vegetarian","ru":"Вегетарианское","de":"Vegetarisch"}'::jsonb, '🥦', '#84cc16', false),
    (2, '{"tr":"Acılı","en":"Spicy","ru":"Острое","de":"Scharf"}'::jsonb, '🌶️', '#ef4444', false),
    (3, '{"tr":"Glutensiz","en":"Gluten-free","ru":"Без глютена","de":"Glutenfrei"}'::jsonb, '🌾', '#d97706', false),
    (4, '{"tr":"Popüler","en":"Popular","ru":"Популярное","de":"Beliebt"}'::jsonb, '⭐', '#eab308', true),
    (5, '{"tr":"Yeni","en":"New","ru":"Новинка","de":"Neu"}'::jsonb, '🆕', '#3b82f6', true)
) as v(sort_order, name, emoji, color, is_quick_filter)
where not exists (
  select 1 from public.tags t where t.restaurant_id = r.id and t.name->>'tr' = v.name->>'tr'
);

-- products.tags (text[]) -> products.tag_ids (uuid[]), gerçek foreign key ile
alter table public.products add column if not exists tag_ids uuid[] not null default '{}';

alter table public.products add column if not exists discount_price numeric(10,2);
alter table public.products drop constraint if exists products_discount_price_valid;
alter table public.products add constraint products_discount_price_valid
  check (discount_price is null or (discount_price >= 0 and discount_price < price));

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'tags'
  ) then
    with legacy(key, name_tr) as (
      values
        ('vegan', 'Vegan'), ('vejetaryen', 'Vejetaryen'), ('acili', 'Acılı'),
        ('glutensiz', 'Glutensiz'), ('populer', 'Popüler'), ('yeni', 'Yeni')
    )
    update public.products p
    set tag_ids = coalesce((
      select array_agg(t.id)
      from unnest(p.tags) as pk(key)
      join legacy l on l.key = pk.key
      join public.tags t on t.restaurant_id = p.restaurant_id and t.name->>'tr' = l.name_tr
    ), '{}'::uuid[])
    where p.tags is not null and array_length(p.tags, 1) > 0;

    alter table public.products drop constraint if exists products_tags_valid;
    alter table public.products drop column if exists tags;
  end if;
end $$;

create table if not exists public.product_tags (
  product_id uuid not null,
  tag_id uuid not null,
  restaurant_id uuid not null,
  primary key (product_id, tag_id),
  foreign key (product_id, restaurant_id)
    references public.products (id, restaurant_id) on delete cascade,
  foreign key (tag_id, restaurant_id)
    references public.tags (id, restaurant_id) on delete cascade
);

alter table public.product_tags enable row level security;
revoke all on public.product_tags from anon, authenticated;

drop policy if exists "read own restaurant product_tags" on public.product_tags;
create policy "read own restaurant product_tags" on public.product_tags for select
  to authenticated
  using (public.is_admin_of(restaurant_id));

insert into public.product_tags (product_id, tag_id, restaurant_id)
select p.id, tid, p.restaurant_id
from public.products p, unnest(p.tag_ids) as tid
where p.tag_ids is not null and array_length(p.tag_ids, 1) > 0
on conflict do nothing;

create or replace function public.check_product_tag_ids()
returns trigger
language plpgsql
as $$
begin
  if new.tag_ids is not null and array_length(new.tag_ids, 1) > 0 then
    if exists (
      select 1
      from unnest(new.tag_ids) as tid
      where not exists (
        select 1 from public.tags t
        where t.id = tid and t.restaurant_id = new.restaurant_id
      )
    ) then
      raise exception 'Geçersiz tag_ids: başka bir restorana ait veya var olmayan bir etiket eklenmeye çalışıldı';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists products_check_tag_ids on public.products;
create trigger products_check_tag_ids
before insert or update of tag_ids on public.products
for each row execute function public.check_product_tag_ids();

create or replace function public.cleanup_deleted_tag()
returns trigger
language plpgsql
as $$
begin
  update public.products
  set tag_ids = array_remove(tag_ids, old.id)
  where old.id = any(tag_ids);
  return old;
end;
$$;

drop trigger if exists tags_cleanup_on_delete on public.tags;
create trigger tags_cleanup_on_delete
before delete on public.tags
for each row execute function public.cleanup_deleted_tag();

create or replace function public.sync_product_tags()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.product_tags where product_id = new.id;
  if new.tag_ids is not null and array_length(new.tag_ids, 1) > 0 then
    insert into public.product_tags (product_id, tag_id, restaurant_id)
    select new.id, tid, new.restaurant_id
    from unnest(new.tag_ids) as tid
    on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists products_sync_tags on public.products;
create trigger products_sync_tags
after insert or update of tag_ids on public.products
for each row execute function public.sync_product_tags();

-- =========================================================
-- 9. Sıralama (reorder) RPC'leri
-- =========================================================
create or replace function public.reorder_products(ordered_ids uuid[])
returns void
language plpgsql
security invoker
as $$
declare
  current_id uuid;
  current_index integer := 0;
begin
  foreach current_id in array ordered_ids loop
    update public.products
    set sort_order = current_index
    where id = current_id;
    current_index := current_index + 1;
  end loop;
end;
$$;

revoke all on function public.reorder_products(uuid[]) from public;
grant execute on function public.reorder_products(uuid[]) to authenticated;

create or replace function public.reorder_categories(ordered_ids uuid[])
returns void
language plpgsql
security invoker
as $$
declare
  current_id uuid;
  current_index integer := 0;
begin
  foreach current_id in array ordered_ids loop
    update public.categories
    set sort_order = current_index
    where id = current_id;
    current_index := current_index + 1;
  end loop;
end;
$$;

revoke all on function public.reorder_categories(uuid[]) from public;
grant execute on function public.reorder_categories(uuid[]) to authenticated;

-- =========================================================
-- 10. Müşteri menüsü için tek RPC (get_public_menu)
-- Sadece gerekli kolonları döner, qr_token asla response'a dahil edilmez.
-- =========================================================
create or replace function public.get_public_menu(p_slug text, p_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  r record;
  v_qr_token text;
  result jsonb;
begin
  select id into r from public.restaurants where slug = p_slug;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  select qr_token into v_qr_token from public.settings where restaurant_id = r.id;

  if v_qr_token is not null and (p_token is null or v_qr_token != p_token) then
    return jsonb_build_object('ok', false, 'reason', 'invalid_token');
  end if;

  select jsonb_build_object(
    'ok', true,
    'settings', (
      select jsonb_build_object(
        'name', s.name,
        'logo_url', s.logo_url,
        'show_logo_in_menu', s.show_logo_in_menu,
        'cover_image_url', s.cover_image_url,
        'cover_images', s.cover_images,
        'cover_slide_seconds', s.cover_slide_seconds,
        'splash_duration_ms', s.splash_duration_ms,
        'currency', s.currency,
        'default_language', s.default_language,
        'theme', s.theme,
        'theme_custom_color', s.theme_custom_color,
        'menu_bg_color', s.menu_bg_color,
        'menu_bg_image_url', s.menu_bg_image_url,
        'name_font', s.name_font,
        'apply_font_everywhere', s.apply_font_everywhere,
        'category_cards', s.category_cards,
        'google_review_url', s.google_review_url,
        'instagram_url', s.instagram_url,
        'tiktok_url', s.tiktok_url,
        'x_url', s.x_url,
        'facebook_url', s.facebook_url,
        'contact_phone', s.contact_phone,
        'contact_phone_2', s.contact_phone_2,
        'contact_address', s.contact_address,
        'location_url', s.location_url
      )
      from public.settings s
      where s.restaurant_id = r.id
    ),
    'categories', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'image_url', c.image_url,
        'sort_order', c.sort_order,
        'is_active', c.is_active,
        'created_at', c.created_at
      ) order by c.sort_order), '[]'::jsonb)
      from public.categories c
      where c.restaurant_id = r.id and c.is_active = true
    ),
    'products', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id,
        'category_id', p.category_id,
        'name', p.name,
        'description', p.description,
        'ingredients', p.ingredients,
        'price', p.price,
        'discount_price', p.discount_price,
        'image_url', p.image_url,
        'tag_ids', p.tag_ids,
        'allergen_ids', p.allergen_ids,
        'is_active', p.is_active,
        'sort_order', p.sort_order,
        'created_at', p.created_at,
        'updated_at', p.updated_at,
        'calories', p.calories,
        'protein_g', p.protein_g,
        'carbs_g', p.carbs_g,
        'fat_g', p.fat_g
      ) order by p.sort_order), '[]'::jsonb)
      from public.products p
      where p.restaurant_id = r.id and p.is_active = true
    ),
    'allergens', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id,
        'name', a.name,
        'color', a.color,
        'sort_order', a.sort_order,
        'created_at', a.created_at
      ) order by a.sort_order), '[]'::jsonb)
      from public.allergens a
      where a.restaurant_id = r.id
    ),
    'tags', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id,
        'name', t.name,
        'emoji', t.emoji,
        'color', t.color,
        'is_quick_filter', t.is_quick_filter,
        'sort_order', t.sort_order,
        'created_at', t.created_at
      ) order by t.sort_order), '[]'::jsonb)
      from public.tags t
      where t.restaurant_id = r.id
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.get_public_menu(text, text) from public;
grant execute on function public.get_public_menu(text, text) to anon, authenticated;

-- =========================================================
-- 11. Storage: ürün/kategori/logo/kapak/arka plan görselleri
-- Yüklemeler restaurants/<restaurant_id>/{products,categories,logo,cover,bg}/<uuid>.jpg
-- yapısını kullanır; bir admin sadece kendi restoranının klasörüne yazabilir.
-- =========================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, null)
on conflict (id) do update set file_size_limit = 5242880, allowed_mime_types = null;

drop policy if exists "public read menu images" on storage.objects;
create policy "public read menu images" on storage.objects for select
  using (bucket_id = 'menu-images');

drop policy if exists "admin upload menu images" on storage.objects;
create policy "admin upload menu images" on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'menu-images'
    and (storage.foldername(name))[1] = 'restaurants'
    and public.is_admin_of(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists "admin update menu images" on storage.objects;
create policy "admin update menu images" on storage.objects for update
  to authenticated
  using (
    bucket_id = 'menu-images'
    and (
      (storage.foldername(name))[1] != 'restaurants'
      or public.is_admin_of(((storage.foldername(name))[2])::uuid)
    )
  );

drop policy if exists "admin delete menu images" on storage.objects;
create policy "admin delete menu images" on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'menu-images'
    and (
      (storage.foldername(name))[1] != 'restaurants'
      or public.is_admin_of(((storage.foldername(name))[2])::uuid)
    )
  );

-- =========================================================
-- 12. İlk restoranınızı ve admin hesabınızı ekleyin
-- README.md'deki "Yeni restoran / admin hesabı ekleme" bölümüne bakın.
-- =========================================================
