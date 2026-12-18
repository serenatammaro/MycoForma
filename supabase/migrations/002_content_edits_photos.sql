-- MycoForma 002: in-app editing by mycologists (texts and photos) and key publication.
-- Run after 001 in the Supabase SQL Editor.
--
-- Rules (decided with the project owner):
--   * mycologists and admins edit texts and add photos from the app;
--   * their changes are visible at once to mycologists and admins;
--   * everyone else sees a key, with its changes, only after an admin marks it
--     as validated AND confirms that the rights holder authorised the
--     reproduction (table published_datasets). For the key from "Primi passi in
--     micologia" the authorisation must come from Gruppo Micologico G. Bresadola;
--   * the path of the key (which answer leads where) is not editable here.

-- Reviewer = mycologist or admin.
create or replace function public.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('mycologist', 'admin'));
$$;

-- ---------------------------------------------------------------- publication
-- A key listed here with validated = true is shown to everyone.
-- dataset_id 'glossary' stands for the glossary.
create table if not exists public.published_datasets (
  dataset_id   text primary key,
  validated    boolean not null default false,
  -- The admin confirms the reproduction was authorised by the rights holder.
  rights_confirmed boolean not null default false,
  rights_note  text,
  validated_by uuid references auth.users (id) on delete set null,
  validated_at timestamptz
);

alter table public.published_datasets enable row level security;

drop policy if exists "published: read all" on public.published_datasets;
create policy "published: read all" on public.published_datasets for select to anon, authenticated using (true);

grant select on public.published_datasets to anon, authenticated;

create or replace function public.is_published(ds text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select validated and rights_confirmed from public.published_datasets where dataset_id = ds), false);
$$;

-- Only admins publish or withdraw a key. Publishing needs the rights confirmation.
create or replace function public.set_dataset_validated(ds text, value boolean, rights boolean default false, note text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if value and not rights then
    raise exception 'rights holder authorisation not confirmed';
  end if;
  insert into public.published_datasets (dataset_id, validated, rights_confirmed, rights_note, validated_by, validated_at)
  values (ds, value, value and rights, note, auth.uid(), now())
  on conflict (dataset_id) do update
    set validated = excluded.validated, rights_confirmed = excluded.rights_confirmed,
        rights_note = coalesce(excluded.rights_note, public.published_datasets.rights_note),
        validated_by = excluded.validated_by, validated_at = excluded.validated_at;
end;
$$;

revoke all on function public.set_dataset_validated(text, boolean, boolean, text) from public;
grant execute on function public.set_dataset_validated(text, boolean, boolean, text) to authenticated;

-- ---------------------------------------------------------------- text edits
-- One row per edited text: (key, element, field, language).
-- target_kind: dataset | question | option | result | group | glossary
-- target_id:   node id; "nodeId/optionId" for options; group id; glossary entry id.
create table if not exists public.content_edits (
  dataset_id  text not null,
  target_kind text not null check (target_kind in ('dataset', 'question', 'option', 'result', 'group', 'glossary')),
  target_id   text not null,
  field       text not null,
  locale      text not null check (locale in ('it', 'en')),
  value       text not null,
  updated_by  uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at  timestamptz not null default now(),
  primary key (dataset_id, target_kind, target_id, field, locale)
);

alter table public.content_edits enable row level security;

drop policy if exists "edits: read" on public.content_edits;
create policy "edits: read" on public.content_edits for select to anon, authenticated
  using (public.is_reviewer() or public.is_published(dataset_id));

drop policy if exists "edits: write reviewers" on public.content_edits;
create policy "edits: write reviewers" on public.content_edits for all to authenticated
  using (public.is_reviewer())
  with check (public.is_reviewer());

grant select on public.content_edits to anon, authenticated;
grant insert, update, delete on public.content_edits to authenticated;

-- Who changed what, kept for the scientific review.
create table if not exists public.content_edit_log (
  id          bigint generated always as identity primary key,
  dataset_id  text not null,
  target_kind text not null,
  target_id   text not null,
  field       text not null,
  locale      text not null,
  old_value   text,
  new_value   text,
  changed_by  uuid references auth.users (id) on delete set null,
  changed_at  timestamptz not null default now()
);

alter table public.content_edit_log enable row level security;

drop policy if exists "edit log: reviewers read" on public.content_edit_log;
create policy "edit log: reviewers read" on public.content_edit_log for select to authenticated using (public.is_reviewer());
grant select on public.content_edit_log to authenticated;

create or replace function public.log_content_edit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.content_edit_log (dataset_id, target_kind, target_id, field, locale, old_value, new_value, changed_by)
  values (
    coalesce(new.dataset_id, old.dataset_id), coalesce(new.target_kind, old.target_kind), coalesce(new.target_id, old.target_id),
    coalesce(new.field, old.field), coalesce(new.locale, old.locale),
    case when tg_op = 'INSERT' then null else old.value end,
    case when tg_op = 'DELETE' then null else new.value end,
    auth.uid()
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists content_edits_log on public.content_edits;
create trigger content_edits_log
  after insert or update or delete on public.content_edits
  for each row execute function public.log_content_edit();

-- ---------------------------------------------------------------- photos
-- Photos of features (gills, tubes, ring, volva...) on questions, answers and
-- glossary entries, and of whole mushrooms on groups.
create table if not exists public.content_images (
  id          uuid primary key default gen_random_uuid(),
  dataset_id  text not null,
  target_kind text not null check (target_kind in ('question', 'option', 'group', 'glossary')),
  target_id   text not null,
  path        text not null,
  caption_it  text,
  caption_en  text,
  author      text not null,
  licence     text not null,
  sort        integer not null default 0,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

create index if not exists content_images_target on public.content_images (dataset_id, target_kind, target_id);

alter table public.content_images enable row level security;

drop policy if exists "images: read" on public.content_images;
create policy "images: read" on public.content_images for select to anon, authenticated
  using (public.is_reviewer() or public.is_published(dataset_id));

drop policy if exists "images: write reviewers" on public.content_images;
create policy "images: write reviewers" on public.content_images for all to authenticated
  using (public.is_reviewer())
  with check (public.is_reviewer());

grant select on public.content_images to anon, authenticated;
grant insert, update, delete on public.content_images to authenticated;

-- Storage bucket for the photo files (public read: the files are only listed
-- to users allowed by the policies above; reviewers upload and delete).
insert into storage.buckets (id, name, public)
values ('content-images', 'content-images', true)
on conflict (id) do nothing;

drop policy if exists "content images: reviewers upload" on storage.objects;
create policy "content images: reviewers upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'content-images' and public.is_reviewer());

drop policy if exists "content images: reviewers delete" on storage.objects;
create policy "content images: reviewers delete" on storage.objects for delete to authenticated
  using (bucket_id = 'content-images' and public.is_reviewer());
