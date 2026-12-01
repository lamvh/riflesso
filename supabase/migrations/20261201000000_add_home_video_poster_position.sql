-- Focus of a homepage Video section's poster: which part of the still stays in
-- frame when the 16:9 player (or the screen-height cap) crops it. Stored as a
-- CSS object-position, "x% y%"; '' means the centre.
--
-- Additive: a column with an empty default, and the publish function learns to
-- write it. Existing sections keep a centred poster and render exactly as before.

alter table public.home_sections
  add column if not exists poster_position text not null default '';

create or replace function private.publish_home_sections(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.home_sections as t (
    id, sort_order, label, layout, source_kind, is_visible, album_id, asset_id,
    poster_asset_id, poster_position
  )
  select r.id, e.ord, r.label, r.layout, r.source_kind, coalesce(r.is_visible, true),
    -- A section pointing at an album that no longer exists falls back to none.
    (select al.id from public.albums al where al.id = r.album_id),
    private.media_asset_id(r.image_url),
    private.media_asset_id(r.poster_url),
    coalesce(r.poster_position, '')
  from jsonb_array_elements(p) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    id uuid, label text, layout text, source_kind text, is_visible boolean,
    album_id uuid, image_url text, poster_url text, poster_position text
  )
  on conflict (id) do update set
    sort_order = excluded.sort_order,
    label = excluded.label,
    layout = excluded.layout,
    source_kind = excluded.source_kind,
    is_visible = excluded.is_visible,
    album_id = excluded.album_id,
    asset_id = excluded.asset_id,
    poster_asset_id = excluded.poster_asset_id,
    poster_position = excluded.poster_position
  where (t.sort_order, t.label, t.layout, t.source_kind, t.is_visible, t.album_id,
         t.asset_id, t.poster_asset_id, t.poster_position)
    is distinct from
        (excluded.sort_order, excluded.label, excluded.layout, excluded.source_kind,
         excluded.is_visible, excluded.album_id, excluded.asset_id,
         excluded.poster_asset_id, excluded.poster_position);

  delete from public.home_sections t
  where not exists (
    select 1 from jsonb_array_elements(p) x where (x ->> 'id')::uuid = t.id
  );
end;
$$;
