-- Storage bucket and folder-isolated RLS policies for item photos (Task 3.2)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-photos',
  'item-photos',
  true,
  1048576,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy item_photos_public_read
on storage.objects for select
to public
using (bucket_id = 'item-photos');

create policy item_photos_authenticated_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'item-photos'
  and public.is_onboarded()
  and (storage.foldername(name))[1] = auth.uid()::text
  and array_length(storage.foldername(name), 1) >= 2
);

create policy item_photos_owner_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy item_photos_owner_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'item-photos'
  and public.is_not_blocked()
  and (storage.foldername(name))[1] = auth.uid()::text
);
