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
  company_name text not null default 'VisionFlix'
    check (char_length(btrim(company_name)) between 1 and 100),
  support_email text not null default '' check (char_length(support_email) <= 254)
);

alter table public.vision_subscribers enable row level security;
alter table public.vision_settings enable row level security;

revoke all on public.vision_subscribers, public.vision_settings from public, anon, authenticated;
grant select, insert, update, delete on public.vision_subscribers, public.vision_settings to service_role;

insert into public.vision_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.vision_activity (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  entity text not null check (entity in ('subscriber', 'settings')),
  action text not null check (action in ('insert', 'update', 'delete')),
  entity_id text not null
);

create index if not exists vision_activity_recent_idx on public.vision_activity (occurred_at desc, id desc);
alter table public.vision_activity enable row level security;
revoke all on public.vision_activity from public, anon, authenticated, service_role;
grant select, insert on public.vision_activity to service_role;

create or replace function public.vision_record_activity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new is not distinct from old then
    return null;
  end if;
  insert into public.vision_activity (entity, action, entity_id)
  values (tg_argv[0], lower(tg_op), case when tg_op = 'DELETE' then old.id::text else new.id::text end);
  return null;
end;
$$;

revoke execute on function public.vision_record_activity() from public, anon, authenticated;

drop trigger if exists vision_log_subscriber on public.vision_subscribers;
create trigger vision_log_subscriber
after insert or update or delete on public.vision_subscribers
for each row execute function public.vision_record_activity('subscriber');

drop trigger if exists vision_log_settings on public.vision_settings;
create trigger vision_log_settings
after update on public.vision_settings
for each row execute function public.vision_record_activity('settings');

commit;
