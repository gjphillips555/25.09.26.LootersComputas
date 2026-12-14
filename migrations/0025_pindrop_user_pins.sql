-- PinDrop pins are private to the authenticated member and sync across devices.
create table if not exists pindrop_user_pins (
  user_id text primary key references "user"("id") on delete cascade,
  pins jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint pindrop_user_pins_array check (jsonb_typeof(pins) = 'array')
);
