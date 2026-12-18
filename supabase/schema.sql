-- Apply once to a new Supabase project using the SQL editor or Supabase CLI.
-- Do not disable RLS. Secrets belong in server-side environment variables only.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (length(full_name) <= 120),
  avatar_url text,
  role text not null default 'tourist'
    check (role in ('tourist', 'property_owner', 'safari_guide', 'administrator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  id boolean primary key default true check (id),
  commission_percentage numeric(5,2) not null default 12.00
    check (commission_percentage >= 0 and commission_percentage <= 50),
  updated_at timestamptz not null default now()
);
insert into public.platform_settings (id) values (true) on conflict (id) do nothing;

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  location text not null check (length(location) between 2 and 160),
  description text not null check (length(description) between 30 and 4000),
  property_type text not null default 'Stay',
  cover_image_url text not null,
  gallery_image_urls text[] not null default '{}',
  price_zmw numeric(12,2) not null check (price_zmw > 0),
  price_usd numeric(12,2) not null check (price_usd > 0),
  max_guests integer not null default 4 check (max_guests between 1 and 20),
  amenities text[] not null default '{}',
  host_name text not null default '',
  latitude numeric(9,6),
  longitude numeric(9,6),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  featured boolean not null default false,
  is_premium boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((latitude is null and longitude is null) or (latitude between -90 and 90 and longitude between -180 and 180))
);

create table if not exists public.guide_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  location text not null check (length(location) between 2 and 160),
  description text not null check (length(description) between 30 and 4000),
  image_url text not null,
  price_zmw numeric(12,2) not null check (price_zmw > 0),
  price_usd numeric(12,2) not null check (price_usd > 0),
  package_price_zmw numeric(12,2) check (package_price_zmw is null or package_price_zmw > 0),
  package_price_usd numeric(12,2) check (package_price_usd is null or package_price_usd > 0),
  package_days integer check (package_days is null or package_days between 2 and 30),
  languages text[] not null default '{}',
  certifications text[] not null default '{}',
  max_group_size integer not null default 6 check (max_group_size between 1 and 20),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id),
  check (
    (package_days is null and package_price_zmw is null and package_price_usd is null)
    or (package_days is not null and package_price_zmw is not null and package_price_usd is not null)
  )
);

create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(name) between 2 and 120),
  location text not null check (length(location) between 2 and 160),
  description text not null check (length(description) between 30 and 4000),
  image_url text not null,
  category text not null,
  duration_hours integer not null check (duration_hours between 1 and 72),
  price_zmw numeric(12,2) not null check (price_zmw > 0),
  price_usd numeric(12,2) not null check (price_usd > 0),
  max_guests integer not null default 10 check (max_guests between 1 and 20),
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.listing_availability (
  id uuid primary key default gen_random_uuid(),
  listing_type text not null check (listing_type in ('accommodation', 'guide', 'experience')),
  listing_id uuid not null,
  available_on date not null,
  is_available boolean not null default true,
  price_zmw_override numeric(12,2) check (price_zmw_override > 0),
  price_usd_override numeric(12,2) check (price_usd_override > 0),
  created_at timestamptz not null default now(),
  unique (listing_type, listing_id, available_on)
);
create index if not exists listing_availability_range_idx
  on public.listing_availability (listing_type, listing_id, available_on);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.profiles(id),
  owner_user_id uuid not null references public.profiles(id),
  listing_type text not null check (listing_type in ('accommodation', 'guide', 'experience')),
  listing_id uuid not null,
  pricing_option text not null default 'standard' check (pricing_option in ('standard', 'daily', 'package')),
  starts_on date not null,
  ends_on date not null,
  guest_count integer not null check (guest_count between 1 and 20),
  total_zmw numeric(12,2) not null check (total_zmw > 0),
  total_usd numeric(12,2) not null check (total_usd > 0),
  commission_zmw numeric(12,2) not null default 0 check (commission_zmw >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'expired', 'payment_failed', 'completed')),
  pending_expires_at timestamptz not null default (now() + interval '30 minutes'),
  stripe_session_id text unique,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on > starts_on)
);
create index if not exists bookings_listing_dates_idx
  on public.bookings (listing_type, listing_id, starts_on, ends_on);
create index if not exists bookings_guest_created_idx on public.bookings (guest_id, created_at desc);
create index if not exists bookings_owner_created_idx on public.bookings (owner_user_id, created_at desc);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  provider text not null check (provider in ('stripe')),
  provider_reference text not null,
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  status text not null check (status in ('pending', 'paid', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_reference)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  listing_type text not null check (listing_type in ('accommodation', 'guide', 'experience')),
  listing_id uuid not null,
  rating integer not null check (rating between 1 and 5),
  body text not null check (length(body) between 10 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null default '',
  body text not null check (length(body) between 1 and 4000),
  booking_id uuid references public.bookings(id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index if not exists messages_recipient_created_idx on public.messages (recipient_id, created_at desc);
create index if not exists messages_sender_created_idx on public.messages (sender_id, created_at desc);

create table if not exists public.favourites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_type text not null check (listing_type in ('accommodation', 'guide', 'experience')),
  listing_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_type, listing_id)
);

create table if not exists public.owner_payouts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id),
  booking_id uuid not null references public.bookings(id),
  amount_zmw numeric(12,2) not null check (amount_zmw >= 0),
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  status text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'failed')),
  provider_reference text,
  created_at timestamptz not null default now(),
  unique (booking_id)
);

create or replace function public.is_administrator()
returns boolean language sql stable security definer set search_path = public, pg_temp
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'administrator');
$$;

create or replace function public.owns_listing(p_listing_type text, p_listing_id uuid)
returns boolean language plpgsql stable security definer set search_path = public, pg_temp
as $$
begin
  if p_listing_type = 'accommodation' then
    return exists (select 1 from public.properties where id = p_listing_id and owner_user_id = auth.uid());
  elsif p_listing_type = 'guide' then
    return exists (select 1 from public.guide_profiles where id = p_listing_id and user_id = auth.uid());
  elsif p_listing_type = 'experience' then
    return exists (select 1 from public.experiences where id = p_listing_id and owner_user_id = auth.uid());
  end if;
  return false;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
declare requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'account_type', 'tourist');
  if requested_role not in ('tourist', 'property_owner', 'safari_guide') then
    requested_role := 'tourist';
  end if;
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), requested_role)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.protect_profile_role()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_administrator() then
    raise exception 'Only administrators can change account roles';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard before update on public.profiles
for each row execute procedure public.protect_profile_role();

create or replace function public.sync_host_display_name()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.full_name is distinct from old.full_name then
    update public.properties set host_name = new.full_name where owner_user_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists profiles_sync_host_display_name on public.profiles;
create trigger profiles_sync_host_display_name after update of full_name on public.profiles
for each row execute procedure public.sync_host_display_name();

create or replace function public.protect_listing_moderation()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not public.is_administrator() then
    if tg_op = 'INSERT' then
      if new.status <> 'pending'
        or coalesce((to_jsonb(new) ->> 'featured')::boolean, false)
        or coalesce((to_jsonb(new) ->> 'is_premium')::boolean, false) then
        raise exception 'New listings must be submitted for administrator review';
      end if;
    elsif new.status is distinct from old.status
      or coalesce((to_jsonb(new) ->> 'featured')::boolean, false) is distinct from coalesce((to_jsonb(old) ->> 'featured')::boolean, false)
      or coalesce((to_jsonb(new) ->> 'is_premium')::boolean, false) is distinct from coalesce((to_jsonb(old) ->> 'is_premium')::boolean, false) then
      raise exception 'Only administrators can change listing approval or promotion status';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists properties_moderation_guard on public.properties;
create trigger properties_moderation_guard before insert or update on public.properties
for each row execute procedure public.protect_listing_moderation();
drop trigger if exists guides_moderation_guard on public.guide_profiles;
create trigger guides_moderation_guard before insert or update on public.guide_profiles
for each row execute procedure public.protect_listing_moderation();
drop trigger if exists experiences_moderation_guard on public.experiences;
create trigger experiences_moderation_guard before insert or update on public.experiences
for each row execute procedure public.protect_listing_moderation();

create or replace function public.create_booking(
  p_listing_type text,
  p_listing_id uuid,
  p_starts_on date,
  p_ends_on date,
  p_guest_count integer,
  p_pricing_option text default 'standard'
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  listing_owner uuid;
  listing_rate_zmw numeric(12,2);
  listing_rate_usd numeric(12,2);
  package_rate_zmw numeric(12,2);
  package_rate_usd numeric(12,2);
  package_duration integer;
  max_guests integer;
  base_amount_zmw numeric(12,2);
  base_amount_usd numeric(12,2);
  commission_rate numeric(5,2);
  booking_id uuid;
  nights integer;
begin
  if current_user_id is null then raise exception 'Authentication required'; end if;
  if p_listing_type not in ('accommodation', 'guide', 'experience') then raise exception 'Invalid listing type'; end if;
  if p_pricing_option is null then raise exception 'Invalid pricing option'; end if;
  if p_starts_on < current_date or p_ends_on <= p_starts_on then raise exception 'Invalid booking dates'; end if;
  if p_guest_count < 1 or p_guest_count > 20 then raise exception 'Invalid guest count'; end if;
  perform pg_advisory_xact_lock(hashtext(p_listing_type || ':' || p_listing_id::text));
  nights := p_ends_on - p_starts_on;

  if p_listing_type = 'accommodation' then
    if p_pricing_option <> 'standard' then raise exception 'Invalid pricing option'; end if;
    select owner_user_id, properties.price_zmw, properties.price_usd, properties.max_guests
      into listing_owner, listing_rate_zmw, listing_rate_usd, max_guests
      from public.properties where id = p_listing_id and status = 'approved';
  elsif p_listing_type = 'guide' then
    select user_id, guide_profiles.price_zmw, guide_profiles.price_usd, guide_profiles.max_group_size,
      guide_profiles.package_price_zmw, guide_profiles.package_price_usd, guide_profiles.package_days
      into listing_owner, listing_rate_zmw, listing_rate_usd, max_guests,
        package_rate_zmw, package_rate_usd, package_duration
      from public.guide_profiles where id = p_listing_id and status = 'approved';
    if p_pricing_option = 'package' then
      if package_duration is null or package_rate_zmw is null or package_rate_usd is null then
        raise exception 'Guide package unavailable';
      end if;
      if p_ends_on <> p_starts_on + package_duration then raise exception 'Dates must match the package duration'; end if;
    elsif p_pricing_option <> 'daily' then
      raise exception 'Invalid pricing option';
    end if;
  else
    if p_pricing_option <> 'standard' then raise exception 'Invalid pricing option'; end if;
    select owner_user_id, experiences.price_zmw, experiences.price_usd, experiences.max_guests
      into listing_owner, listing_rate_zmw, listing_rate_usd, max_guests
      from public.experiences where id = p_listing_id and status = 'approved';
    if p_ends_on <> p_starts_on + 1 then raise exception 'Experiences are booked by day'; end if;
  end if;
  if listing_owner is null then raise exception 'Listing unavailable'; end if;
  if listing_owner = current_user_id then raise exception 'You cannot book your own listing'; end if;
  if p_guest_count > max_guests then raise exception 'Guest count exceeds listing capacity'; end if;

  if exists (
    select 1 from public.listing_availability a
    where a.listing_type = p_listing_type and a.listing_id = p_listing_id
      and a.available_on >= p_starts_on and a.available_on < p_ends_on and not a.is_available
  ) then raise exception 'Selected dates unavailable'; end if;
  if exists (
    select 1 from public.bookings b
    where b.listing_type = p_listing_type and b.listing_id = p_listing_id
      and b.starts_on < p_ends_on and b.ends_on > p_starts_on
      and (b.status = 'confirmed' or (b.status = 'pending' and b.pending_expires_at > now()))
  ) then raise exception 'Selected dates unavailable'; end if;

  if p_listing_type = 'guide' and p_pricing_option = 'package' then
    base_amount_zmw := package_rate_zmw;
    base_amount_usd := package_rate_usd;
  elsif p_listing_type = 'experience' then
    select coalesce(a.price_zmw_override, listing_rate_zmw),
      coalesce(a.price_usd_override, listing_rate_usd)
      into base_amount_zmw, base_amount_usd
      from (select 1) as once
      left join public.listing_availability a on a.listing_type = p_listing_type
        and a.listing_id = p_listing_id and a.available_on = p_starts_on;
    base_amount_zmw := base_amount_zmw * p_guest_count;
    base_amount_usd := base_amount_usd * p_guest_count;
  else
    select coalesce(sum(coalesce(a.price_zmw_override, listing_rate_zmw)), 0),
      coalesce(sum(coalesce(a.price_usd_override, listing_rate_usd)), 0)
      into base_amount_zmw, base_amount_usd
      from generate_series(0, nights - 1) as stay_night(day_offset)
      left join public.listing_availability a on a.listing_type = p_listing_type
        and a.listing_id = p_listing_id and a.available_on = p_starts_on + stay_night.day_offset;
  end if;
  select commission_percentage into commission_rate from public.platform_settings where id = true;
  commission_rate := coalesce(commission_rate, 12.00);
  insert into public.bookings (
    guest_id, owner_user_id, listing_type, listing_id, pricing_option, starts_on, ends_on, guest_count,
    total_zmw, total_usd, commission_zmw, pending_expires_at
  ) values (
    current_user_id, listing_owner, p_listing_type, p_listing_id, p_pricing_option, p_starts_on, p_ends_on, p_guest_count,
    base_amount_zmw, base_amount_usd, round(base_amount_zmw * commission_rate / 100, 2), now() + interval '35 minutes'
  ) returning id into booking_id;
  return jsonb_build_object('id', booking_id, 'total_zmw', base_amount_zmw, 'total_usd', base_amount_usd);
end;
$$;

revoke all on function public.create_booking(text, uuid, date, date, integer, text) from public;
grant execute on function public.create_booking(text, uuid, date, date, integer, text) to authenticated;

create or replace function public.complete_booking(p_booking_id uuid, p_stripe_session_id text)
returns boolean language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  booking public.bookings%rowtype;
begin
  select * into booking from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Booking not found'; end if;
  if booking.status = 'confirmed' and booking.stripe_session_id = p_stripe_session_id then return true; end if;
  if booking.status <> 'pending' or booking.pending_expires_at <= now() then
    update public.bookings set status = case when status = 'pending' then 'expired' else status end
      where id = p_booking_id;
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtext(booking.listing_type || ':' || booking.listing_id::text));
  if exists (
    select 1 from public.bookings other
    where other.id <> booking.id
      and other.listing_type = booking.listing_type
      and other.listing_id = booking.listing_id
      and other.starts_on < booking.ends_on and other.ends_on > booking.starts_on
      and (other.status = 'confirmed' or (other.status = 'pending' and other.pending_expires_at > now()))
  ) or exists (
    select 1 from public.listing_availability calendar
    where calendar.listing_type = booking.listing_type
      and calendar.listing_id = booking.listing_id
      and calendar.available_on >= booking.starts_on
      and calendar.available_on < booking.ends_on
      and not calendar.is_available
  ) then
    update public.bookings set status = 'payment_failed' where id = p_booking_id;
    return false;
  end if;
  update public.bookings set status = 'confirmed', stripe_session_id = p_stripe_session_id,
    paid_at = now(), updated_at = now()
    where id = p_booking_id and status = 'pending';
  return found;
end;
$$;
revoke all on function public.complete_booking(uuid, text) from public;
grant execute on function public.complete_booking(uuid, text) to service_role;

alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.properties enable row level security;
alter table public.guide_profiles enable row level security;
alter table public.experiences enable row level security;
alter table public.listing_availability enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.reviews enable row level security;
alter table public.messages enable row level security;
alter table public.favourites enable row level security;
alter table public.owner_payouts enable row level security;

create policy "Profiles are visible to their owner and admins" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_administrator());
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid() or public.is_administrator())
  with check (id = auth.uid() or public.is_administrator());
create policy "Admins manage platform settings" on public.platform_settings
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

create policy "Approved properties are public" on public.properties
  for select to anon, authenticated using (status = 'approved' or owner_user_id = auth.uid() or public.is_administrator());
create policy "Property owners create their listings" on public.properties
  for insert to authenticated with check (
    owner_user_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'property_owner')
  );
create policy "Owners and admins update properties" on public.properties
  for update to authenticated using (owner_user_id = auth.uid() or public.is_administrator())
  with check (owner_user_id = auth.uid() or public.is_administrator());
create policy "Owners and admins delete properties" on public.properties
  for delete to authenticated using (owner_user_id = auth.uid() or public.is_administrator());

create policy "Approved guides are public" on public.guide_profiles
  for select to anon, authenticated using (status = 'approved' or user_id = auth.uid() or public.is_administrator());
create policy "Guides create their own profile" on public.guide_profiles
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and role = 'safari_guide')
  );
create policy "Guides and admins update profiles" on public.guide_profiles
  for update to authenticated using (user_id = auth.uid() or public.is_administrator())
  with check (user_id = auth.uid() or public.is_administrator());
create policy "Guides and admins delete profiles" on public.guide_profiles
  for delete to authenticated using (user_id = auth.uid() or public.is_administrator());

create policy "Approved experiences are public" on public.experiences
  for select to anon, authenticated using (status = 'approved' or owner_user_id = auth.uid() or public.is_administrator());
create policy "Verified hosts create experiences" on public.experiences
  for insert to authenticated with check (
    owner_user_id = auth.uid()
    and exists (select 1 from public.profiles where id = auth.uid() and role in ('property_owner', 'safari_guide'))
  );
create policy "Experience owners and admins update listings" on public.experiences
  for update to authenticated using (owner_user_id = auth.uid() or public.is_administrator())
  with check (owner_user_id = auth.uid() or public.is_administrator());
create policy "Experience owners and admins delete listings" on public.experiences
  for delete to authenticated using (owner_user_id = auth.uid() or public.is_administrator());

create policy "Listing calendars are readable" on public.listing_availability
  for select to anon, authenticated using (true);
create policy "Listing owners manage their availability" on public.listing_availability
  for all to authenticated using (public.owns_listing(listing_type, listing_id) or public.is_administrator())
  with check (public.owns_listing(listing_type, listing_id) or public.is_administrator());

create policy "Guests owners and admins view bookings" on public.bookings
  for select to authenticated using (
    guest_id = auth.uid() or owner_user_id = auth.uid() or public.is_administrator()
  );
create policy "Admins manage bookings" on public.bookings
  for update to authenticated using (public.is_administrator()) with check (public.is_administrator());

create policy "Participants and admins view payments" on public.payments
  for select to authenticated using (
    public.is_administrator() or exists (
      select 1 from public.bookings b where b.id = booking_id
        and (b.guest_id = auth.uid() or b.owner_user_id = auth.uid())
    )
  );

create policy "Approved reviews are public" on public.reviews
  for select to anon, authenticated using (true);
create policy "Guests review completed bookings" on public.reviews
  for insert to authenticated with check (
    author_id = auth.uid() and exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.guest_id = auth.uid()
        and b.status in ('confirmed', 'completed') and b.ends_on < current_date
        and b.listing_type = listing_type and b.listing_id = listing_id
    )
  );

create or replace function public.refresh_listing_rating()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if new.listing_type = 'accommodation' then
    update public.properties set
      rating = (select round(avg(rating)::numeric, 1) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id),
      review_count = (select count(*) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id)
    where id = new.listing_id;
  elsif new.listing_type = 'guide' then
    update public.guide_profiles set
      rating = (select round(avg(rating)::numeric, 1) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id),
      review_count = (select count(*) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id)
    where id = new.listing_id;
  else
    update public.experiences set
      rating = (select round(avg(rating)::numeric, 1) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id),
      review_count = (select count(*) from public.reviews where listing_type = new.listing_type and listing_id = new.listing_id)
    where id = new.listing_id;
  end if;
  return new;
end;
$$;
drop trigger if exists reviews_refresh_listing_rating on public.reviews;
create trigger reviews_refresh_listing_rating after insert on public.reviews
for each row execute procedure public.refresh_listing_rating();

create policy "Message participants can read" on public.messages
  for select to authenticated using (
    sender_id = auth.uid() or recipient_id = auth.uid() or public.is_administrator()
  );
create policy "Users send messages as themselves" on public.messages
  for insert to authenticated with check (
    sender_id = auth.uid() and sender_id <> recipient_id
    and (
      exists (select 1 from public.properties p where p.owner_user_id = recipient_id and p.status = 'approved')
      or exists (select 1 from public.guide_profiles g where g.user_id = recipient_id and g.status = 'approved')
      or exists (select 1 from public.experiences e where e.owner_user_id = recipient_id and e.status = 'approved')
      or exists (
        select 1 from public.messages prior
        where (prior.sender_id = auth.uid() and prior.recipient_id = messages.recipient_id)
          or (prior.recipient_id = auth.uid() and prior.sender_id = messages.recipient_id)
      )
    )
  );

create policy "Users manage their own favourites" on public.favourites
  for all to authenticated using (user_id = auth.uid() or public.is_administrator())
  with check (user_id = auth.uid() or public.is_administrator());
create policy "Owners and admins view payouts" on public.owner_payouts
  for select to authenticated using (owner_user_id = auth.uid() or public.is_administrator());
create policy "Admins manage payouts" on public.owner_payouts
  for all to authenticated using (public.is_administrator()) with check (public.is_administrator());

grant usage on schema public to anon, authenticated, service_role;
grant select on public.properties, public.guide_profiles, public.experiences,
  public.listing_availability, public.reviews to anon;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.platform_settings, public.properties,
  public.guide_profiles, public.experiences, public.listing_availability,
  public.bookings, public.payments, public.reviews, public.messages,
  public.favourites, public.owner_payouts to authenticated;
grant all on public.profiles, public.platform_settings, public.properties,
  public.guide_profiles, public.experiences, public.listing_availability,
  public.bookings, public.payments, public.reviews, public.messages,
  public.favourites, public.owner_payouts to service_role;

-- Store listing photos in a public bucket. Uploads are scoped to the current user's folder.
insert into storage.buckets (id, name, public)
values ('listing-photos', 'listing-photos', true)
on conflict (id) do update set public = excluded.public;
create policy "Public can view listing photos" on storage.objects
  for select to anon, authenticated using (bucket_id = 'listing-photos');
create policy "Owners upload listing photos to their folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Owners update their listing photos" on storage.objects
  for update to authenticated using (
    bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text
  ) with check (
    bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Owners delete their listing photos" on storage.objects
  for delete to authenticated using (
    bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
