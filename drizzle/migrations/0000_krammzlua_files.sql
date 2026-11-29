create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.grant_krammz_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'krammz@krammzlua.app' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created_admin after insert on auth.users for each row execute function public.grant_krammz_admin();

create table public.public_files (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  file_type text not null check (file_type in ('lua','luac')),
  size_bytes bigint not null,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);
grant select on public.public_files to anon, authenticated;
grant insert, delete on public.public_files to authenticated;
grant all on public.public_files to service_role;
alter table public.public_files enable row level security;
create policy "Anyone can view files" on public.public_files for select to anon, authenticated using (true);
create policy "Admin can add files" on public.public_files for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin can delete files" on public.public_files for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create index public_files_created_at_idx on public.public_files (created_at desc);

create policy "Anyone can read lua files" on storage.objects for select to anon, authenticated using (bucket_id = 'lua-files');
create policy "Admin can upload lua files" on storage.objects for insert to authenticated with check (bucket_id = 'lua-files' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admin can delete lua files" on storage.objects for delete to authenticated using (bucket_id = 'lua-files' and (select public.has_role((select auth.uid()), 'admin')));