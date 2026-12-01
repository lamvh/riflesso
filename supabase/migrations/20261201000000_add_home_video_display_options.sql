-- Display options for homepage Video sections:
--   poster_position  which part of the poster stays in frame when the 16:9
--                    player (or the screen-height cap) crops it, as a CSS
--                    object-position "x% y%"; '' means the centre.
--   autoplay         plays by itself, muted and looping, while on screen.
--
-- Additive: two columns with neutral defaults, and the publish function learns
-- to write them. Existing sections keep a centred poster, press-to-play, and
-- render exactly as before.

alter table public.home_sections
  add column if not exists poster_position text not null default '',
  add column if not exists autoplay boolean not null default false;

create or replace function private.publish_home_sections(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.home_sections as t (
    id, sort_order, label, layout, source_kind, is_visible, album_id, asset_id,
    poster_asset_id, poster_position, autoplay
  )
  select r.id, e.ord, r.label, r.layout, r.source_kind, coalesce(r.is_visible, true),
    -- A section pointing at an album that no longer exists falls back to none.
    (select al.id from public.albums al where al.id = r.album_id),
    private.media_asset_id(r.image_url),
    private.media_asset_id(r.poster_url),
    coalesce(r.poster_position, ''),
    coalesce(r.autoplay, false)
  from jsonb_array_elements(p) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    id uuid, label text, layout text, source_kind text, is_visible boolean,
    album_id uuid, image_url text, poster_url text, poster_position text, autoplay boolean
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
    poster_position = excluded.poster_position,
    autoplay = excluded.autoplay
  where (t.sort_order, t.label, t.layout, t.source_kind, t.is_visible, t.album_id,
         t.asset_id, t.poster_asset_id, t.poster_position, t.autoplay)
    is distinct from
        (excluded.sort_order, excluded.label, excluded.layout, excluded.source_kind,
         excluded.is_visible, excluded.album_id, excluded.asset_id,
         excluded.poster_asset_id, excluded.poster_position, excluded.autoplay);

  delete from public.home_sections t
  where not exists (
    select 1 from jsonb_array_elements(p) x where (x ->> 'id')::uuid = t.id
  );
end;
$$;
