create table public.shared_dials (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users (id) on delete cascade,
  client_entry_id text not null,
  author_name text not null check (length(btrim(author_name)) > 0),
  bean text not null check (length(btrim(bean)) > 0),
  roast text not null,
  grinder text not null,
  machine text not null,
  grind_size text not null default '',
  input numeric not null check (input > 0),
  output numeric not null check (output > 0),
  notes text not null default '',
  dial_date date not null default current_date,
  created_at timestamptz not null default now(),
  constraint shared_dials_author_entry_key unique (author_id, client_entry_id)
);

create index shared_dials_created_at_idx on public.shared_dials (created_at desc);
create index shared_dials_author_id_idx on public.shared_dials (author_id);

alter table public.shared_dials enable row level security;

revoke all on table public.shared_dials from public, anon;
grant select, insert, update, delete on table public.shared_dials to authenticated;
grant usage on schema public to authenticated;

create policy "Signed-in users can read shared dials"
  on public.shared_dials for select
  to authenticated
  using (true);

create policy "Users can publish their own dials"
  on public.shared_dials for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

create policy "Users can update their own shared dials"
  on public.shared_dials for update
  to authenticated
  using ((select auth.uid()) = author_id)
  with check ((select auth.uid()) = author_id);

create policy "Users can remove their own shared dials"
  on public.shared_dials for delete
  to authenticated
  using ((select auth.uid()) = author_id);

drop function if exists public.search_shared_dials(text);

create function public.search_shared_dials(
  p_search_term text default '',
  p_machine text default '',
  p_grinder text default '',
  p_roast text default ''
)
returns table (
  id uuid,
  author_name text,
  bean text,
  roast text,
  grinder text,
  machine text,
  grind_size text,
  input numeric,
  output numeric,
  notes text,
  dial_date date,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $function$
  select
    d.id,
    d.author_name,
    d.bean,
    d.roast,
    d.grinder,
    d.machine,
    d.grind_size,
    d.input,
    d.output,
    d.notes,
    d.dial_date,
    d.created_at
  from public.shared_dials as d
  where d.author_id <> (select auth.uid())
    and (
      nullif(btrim(coalesce(p_search_term, '')), '') is null
      or d.bean ilike '%' || btrim(p_search_term) || '%'
      or d.notes ilike '%' || btrim(p_search_term) || '%'
      or ('1:' || round(d.output / d.input, 1)::text) ilike '%' || btrim(p_search_term) || '%'
    )
    and (nullif(btrim(coalesce(p_machine, '')), '') is null or d.machine = btrim(p_machine))
    and (nullif(btrim(coalesce(p_grinder, '')), '') is null or d.grinder = btrim(p_grinder))
    and (nullif(btrim(coalesce(p_roast, '')), '') is null or d.roast = btrim(p_roast))
  order by d.created_at desc
  limit 100;
$function$;

revoke all on function public.search_shared_dials(text, text, text, text) from public, anon;
grant execute on function public.search_shared_dials(text, text, text, text)m to authenticated;