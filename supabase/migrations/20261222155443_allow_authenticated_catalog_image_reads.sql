drop policy if exists "Authenticated users can read catalog images" on storage.objects;

create policy "Authenticated users can read catalog images"
on storage.objects
for select
to authenticated
using (
  (bucket_id = 'beanimages' and (storage.foldername(name))[1] = 'beans')
  or (bucket_id = 'grinderimages' and (storage.foldername(name))[1] = 'grinders')
  or (bucket_id = 'machineimages' and (storage.foldername(name))[1] = 'machines')
);