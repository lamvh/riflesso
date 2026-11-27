-- Video sections on the homepage (Dashboard → Homepage → Add video section).
--
-- A Video section plays one file stored on R2 (mp4 / webm), with controls and
-- sound. It reuses the existing columns: the file sits in `asset_id`, exactly
-- where a Banner keeps its picture, so the only change is letting the layout
-- check accept the new value. Additive: existing sections are untouched.

alter table public.home_sections
  drop constraint if exists home_sections_layout_check;

alter table public.home_sections
  add constraint home_sections_layout_check
  check (layout in ('Scroll row', 'Full-bleed', 'Banner', 'Video'));
