begin;

create table if not exists public.vision_subscribers (
  id uuid primary key default gen_random_uuid(),
  mobile text not null unique check (mobile ~ '^[+]?[0-9]{7,15}$'),
  service text not null check (char_length(btrim(service)) between 1 and 80),
  subscription_date date not null,
  validity text not null check (char_length(validity) <= 40),
  expiry_date date not null check (expiry_date >= subscription_date),
  is_blocked boolean not null default false
);

create table if not exists public.vision_settings (
  id integer primary key default 1 check (id = 1),
  company_name text not null default 'Vision Flix Netflix'
    check (char_length(btrim(company_name)) between 1 and 100),
  support_email text not null default '' check (char_length(support_email) <= 254)
);

alter table public.vision_subscribers enable row level security;
alter table public.vision_settings enable row level security;

revoke all on public.vision_subscribers, public.vision_settings from public, anon, authenticated;
grant select, insert, update, delete on public.vision_subscribers, public.vision_settings to service_role;

insert into public.vision_settings (id) values (1) on conflict (id) do nothing;

commit;
