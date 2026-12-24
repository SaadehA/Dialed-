alter table public.coffee_entries
  add column saved_from_community boolean not null default false;