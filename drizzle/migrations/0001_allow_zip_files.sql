alter table public.public_files drop constraint public_files_file_type_check;
alter table public.public_files add constraint public_files_file_type_check check (file_type = any (array['lua','luac','zip']));
delete from public.public_files where id = '337d8d93-2a46-44aa-941f-d9c49c1d5e25';