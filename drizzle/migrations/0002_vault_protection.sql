create table public.file_keys (
  file_id uuid primary key references public.public_files(id) on delete cascade,
  key_b64 text not null,
  created_at timestamptz not null default now()
);
grant insert on public.file_keys to authenticated;
grant all on public.file_keys to service_role;
alter table public.file_keys enable row level security;
create policy "Admin can add keys" on public.file_keys for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));

revoke select on public.public_files from anon, authenticated;
grant select (id, name, file_type, size_bytes, created_at) on public.public_files to anon, authenticated;

drop policy if exists "Anyone can read lua files" on storage.objects;

create table public.download_tokens (
  token uuid primary key default gen_random_uuid(),
  file_id uuid not null references public.public_files(id) on delete cascade,
  visitor text not null,
  inline boolean not null default false,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
grant all on public.download_tokens to service_role;
alter table public.download_tokens enable row level security;

create table public.download_events (
  id bigserial primary key,
  visitor text not null,
  created_at timestamptz not null default now()
);
create index download_events_visitor_idx on public.download_events (visitor, created_at desc);
grant all on public.download_events to service_role;
grant usage, select on sequence public.download_events_id_seq to service_role;
alter table public.download_events enable row level security;

create table public.blocked_visitors (
  visitor text primary key,
  reason text not null,
  created_at timestamptz not null default now()
);
grant all on public.blocked_visitors to service_role;
alter table public.blocked_visitors enable row level security;

create table public.login_attempts (
  id bigserial primary key,
  username text not null,
  ip text,
  success boolean not null,
  created_at timestamptz not null default now()
);
create index login_attempts_user_idx on public.login_attempts (username, created_at desc);
grant all on public.login_attempts to service_role;
grant usage, select on sequence public.login_attempts_id_seq to service_role;
alter table public.login_attempts enable row level security;