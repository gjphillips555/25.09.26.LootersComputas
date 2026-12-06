-- Looters Autoparts: Wellington catalogue and private Parts Wanted inbox.
create table if not exists looters_parts_wanted (
 id text primary key, customer_name text not null, email text not null, phone text,
 vehicle_make text not null, vehicle_model text not null, vehicle_year integer, engine text,
 part_name text not null, part_details text, condition_preference text not null default 'either',
 budget_nzd numeric(12,2), delivery_postcode text,
 status text not null default 'new' check(status in ('new','in_progress','quoted','fulfilled','closed')),
 admin_note text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists looters_parts_wanted_inbox_idx on looters_parts_wanted(status,created_at desc);
create table if not exists looters_auto_parts (
 id text primary key, title text not null, make text, model text, description text not null default '',
 image_url text, image_permission boolean not null default false, supplier_name text not null, supplier_url text,
 supplier_cost numeric(12,2) not null check(supplier_cost>=0), delivery_cost numeric(12,2) not null default 0 check(delivery_cost>=0),
 stock_checked_at timestamptz, status text not null default 'draft' check(status in ('draft','active','paused','sold')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists looters_auto_parts_public_idx on looters_auto_parts(status,created_at desc);
