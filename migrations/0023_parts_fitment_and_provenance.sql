alter table looters_auto_parts
  add column if not exists part_number text,
  add column if not exists vehicle_year_from integer,
  add column if not exists vehicle_year_to integer,
  add column if not exists engine text,
  add column if not exists variant text,
  add column if not exists condition text not null default 'Unknown',
  add column if not exists fitment_notes text,
  add column if not exists source_system text not null default 'Manual',
  add column if not exists source_listing_id text,
  add column if not exists last_seen_at timestamptz,
  add column if not exists source_checked_at timestamptz;

create index if not exists looters_auto_parts_part_number_idx
  on looters_auto_parts (lower(part_number)) where part_number is not null;
create index if not exists looters_auto_parts_fitment_idx
  on looters_auto_parts (lower(make), lower(model), vehicle_year_from, vehicle_year_to);
create unique index if not exists looters_auto_parts_source_listing_uidx
  on looters_auto_parts (lower(source_system), source_listing_id)
  where source_listing_id is not null;
