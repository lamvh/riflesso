-- Poster image for homepage Video sections: an uploaded still shown, sharp and
-- responsive, until the visitor presses play. Without one, a YouTube section
-- falls back to YouTube's own thumbnail and a file section to its first frame.
--
-- Additive: a nullable column, and the publish function learns to write it.
-- Existing sections keep no poster and render exactly as before.

alter table public.home_sections
  add column if not exists poster_asset_id uuid
    references public.media_assets (id) on delete set null;

create index if not exists home_sections_poster_asset_idx
  on public.home_sections (poster_asset_id);

create or replace function private.publish_home_sections(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.home_sections as t (
    id, sort_order, label, layout, source_kind, is_visible, album_id, asset_id,
    poster_asset_id
  )
  select r.id, e.ord, r.label, r.layout, r.source_kind, coalesce(r.is_visible, true),
    -- A section pointing at an album that no longer exists falls back to none.
    (select al.id from public.albums al where al.id = r.album_id),
    private.media_asset_id(r.image_url),
    private.media_asset_id(r.poster_url)
  from jsonb_array_elements(p) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    id uuid, label text, layout text, source_kind text, is_visible boolean,
    album_id uuid, image_url text, poster_url text
  )
  on conflict (id) do update set
    sort_order = excluded.sort_order,
    label = excluded.label,
    layout = excluded.layout,
    source_kind = excluded.source_kind,
    is_visible = excluded.is_visible,
    album_id = excluded.album_id,
    asset_id = excluded.asset_id,
    poster_asset_id = excluded.poster_asset_id
  where (t.sort_order, t.label, t.layout, t.source_kind, t.is_visible, t.album_id,
         t.asset_id, t.poster_asset_id)
    is distinct from
        (excluded.sort_order, excluded.label, excluded.layout, excluded.source_kind,
         excluded.is_visible, excluded.album_id, excluded.asset_id,
         excluded.poster_asset_id);

  delete from public.home_sections t
  where not exists (
    select 1 from jsonb_array_elements(p) x where (x ->> 'id')::uuid = t.id
  );
end;
$$;
