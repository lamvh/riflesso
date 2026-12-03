-- Scroll past a full-screen homepage film in one go (Dashboard → Homepage → a
-- full-screen Video section → Scroll past in one go): when the film opens the
-- page, a light scroll glides to the next section, and back up to the top.
--
-- Additive: one column defaulting to off, and the publish function learns to
-- write it. Existing sections behave exactly as before.

alter table public.home_sections
  add column if not exists scroll_past boolean not null default false;

create or replace function private.publish_home_sections(p jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  insert into public.home_sections as t (
    id, sort_order, label, layout, source_kind, is_visible, album_id, asset_id,
    poster_asset_id, poster_position, autoplay, fullscreen, scroll_past
  )
  select r.id, e.ord, r.label, r.layout, r.source_kind, coalesce(r.is_visible, true),
    -- A section pointing at an album that no longer exists falls back to none.
    (select al.id from public.albums al where al.id = r.album_id),
    private.media_asset_id(r.image_url),
    private.media_asset_id(r.poster_url),
    coalesce(r.poster_position, ''),
    coalesce(r.autoplay, false),
    coalesce(r.fullscreen, false),
    coalesce(r.scroll_past, false)
  from jsonb_array_elements(p) with ordinality as e(item, ord)
  cross join lateral jsonb_to_record(e.item) as r(
    id uuid, label text, layout text, source_kind text, is_visible boolean,
    album_id uuid, image_url text, poster_url text, poster_position text, autoplay boolean,
    fullscreen boolean, scroll_past boolean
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
    fullscreen = excluded.fullscreen,
    scroll_past = excluded.scroll_past
  where (t.sort_order, t.label, t.layout, t.source_kind, t.is_visible, t.album_id,
         t.asset_id, t.poster_asset_id, t.poster_position, t.autoplay, t.fullscreen, t.scroll_past)
    is distinct from
        (excluded.sort_order, excluded.label, excluded.layout, excluded.source_kind,
         excluded.is_visible, excluded.album_id, excluded.asset_id,
         excluded.poster_asset_id, excluded.poster_position, excluded.autoplay,
         excluded.fullscreen, excluded.scroll_past);

  delete from public.home_sections t
  where not exists (
    select 1 from jsonb_array_elements(p) x where (x ->> 'id')::uuid = t.id
  );
end;
$$;
