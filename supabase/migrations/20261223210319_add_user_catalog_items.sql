grant usage on schema public to authenticated;

revoke insert on table public."Beans", public."Grinders", public."Machines" from public, anon;
grant select, insert on table public."Beans", public."Grinders", public."Machines" to authenticated;

alter table public."Beans" enable row level security;
alter table public."Grinders" enable row level security;
alter table public."Machines" enable row level security;

drop policy if exists "Authenticated users can read catalog beans" on public."Beans";
create policy "Authenticated users can read catalog beans"
  on public."Beans" for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can add catalog beans" on public."Beans";
create policy "Authenticated users can add catalog beans"
  on public."Beans" for insert
  to authenticated
  with check ((select auth.uid()) is not null);

drop policy if exists "Authenticated users can read catalog grinders" on public."Grinders";
create policy "Authenticated users can read catalog grinders"
  on public."Grinders" for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can add catalog grinders" on public."Grinders";
create policy "Authenticated users can add catalog grinders"
  on public."Grinders" for insert
  to authenticated
  with check ((select auth.uid()) is not null);

drop policy if exists "Authenticated users can read catalog machines" on public."Machines";
create policy "Authenticated users can read catalog machines"
  on public."Machines" for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can add catalog machines" on public."Machines";
create policy "Authenticated users can add catalog machines"
  on public."Machines" for insert
  to authenticated
  with check ((select auth.uid()) is not null);

drop policy if exists "Authenticated users can upload their catalog images" on storage.objects;
create policy "Authenticated users can upload their catalog images"
  on storage.objects for insert
  to authenticated
  with check (
    (
      bucket_id = 'beanimages'
      and (storage.foldername(name))[1] = 'beans'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
    or (
      bucket_id = 'grinderimages'
      and (storage.foldername(name))[1] = 'grinders'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
    or (
      bucket_id = 'machineimages'
      and (storage.foldername(name))[1] = 'machines'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
  );

drop policy if exists "Authenticated users can remove their catalog image uploads" on storage.objects;
create policy "Authenticated users can remove their catalog image uploads"
  on storage.objects for delete
  to authenticated
  using (
    (
      bucket_id = 'beanimages'
      and (storage.foldername(name))[1] = 'beans'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
    or (
      bucket_id = 'grinderimages'
      and (storage.foldername(name))[1] = 'grinders'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
    or (
      bucket_id = 'machineimages'
      and (storage.foldername(name))[1] = 'machines'
      and (storage.foldername(name))[2] = (select auth.uid())::text
    )
  );