-- Full-screen homepage Video sections (Dashboard → Homepage → a Video
-- section → Full screen): the film fills the whole screen, muted and looping,
-- and at the top of the page the masthead floats over it like over the hero.
--
-- Additive: one column defaulting to off, and the publish function learns to
-- write it. Existing sections render exactly as before.

alter table public.home_sections
  add column if not exists fullscreen boolean not null default false;

create or replace function private.publish_home_sections(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.home_sections as t (
    id, sort_order, label, layout, source_kind, is_visible, album_id, asset_id,
    poster_asset_id, poster_position, autoplay, fullscreen
  )
  select r.id, e.ord, r.label, r.layout, r.source_kind, coalesce(r.is_visible, true),
    -- A section pointing at an album that no longer exists falls back to none.
    (select al.id from public.albums al where al.id = r.album_id),
    private.media_asset_id(r.image_url),
    private.media_asset_id(r.poster_url),
    coalesce(r.poster_position, ''),
    coalesce(r.autoplay, false),
    coalesce(r.fullscreen, false)
  from jsonb_array_elements(p) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    id uuid, label text, layout text, source_kind text, is_visible boolean,
    album_id uuid, image_url text, poster_url text, poster_position text, autoplay boolean,
    fullscreen boolean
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
    autoplay = excluded.autoplay,
    fullscreen = excluded.fullscreen
  where (t.sort_order, t.label, t.layout, t.source_kind, t.is_visible, t.album_id,
         t.asset_id, t.poster_asset_id, t.poster_position, t.autoplay, t.fullscreen)
    is distinct from
        (excluded.sort_order, excluded.label, excluded.layout, excluded.source_kind,
         excluded.is_visible, excluded.album_id, excluded.asset_id,
         excluded.poster_asset_id, excluded.poster_position, excluded.autoplay,
         excluded.fullscreen);

  delete from public.home_sections t
  where not exists (
    select 1 from jsonb_array_elements(p) x where (x ->> 'id')::uuid = t.id
  );
end;
$$;
