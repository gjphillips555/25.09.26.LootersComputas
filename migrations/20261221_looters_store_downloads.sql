-- Additive owner-managed store and public download catalog; existing listings are untouched.
create table if not exists looters_store_media (
 id text primary key, owner_id text not null, content_type text not null
 check (content_type in ('image/jpeg','image/png','image/webp','application/pdf')),
 data bytea not null, created_at timestamptz not null default now()
);
create table if not exists looters_store_products (
 id text primary key, owner_id text not null, title text not null,
 description text not null, category text not null, condition text not null,
 price_nzd numeric(12,2) not null check (price_nzd > 0),
 quantity int not null check (quantity between 1 and 99),
 photo_ids text[] not null,
 status text not null default 'published' check (status in ('published','withdrawn','sold')),
 created_at timestamptz not null default now()
);
create table if not exists looters_misc_downloads (
 id text primary key, owner_id text not null, title text not null, description text not null,
 pdf_id text not null references looters_store_media(id),
 thumbnail_id text not null references looters_store_media(id),
 status text not null default 'published' check (status in ('published','withdrawn')),
 created_at timestamptz not null default now()
);
create index if not exists looters_store_products_status_idx on looters_store_products(status,created_at desc);
create index if not exists looters_misc_downloads_status_idx on looters_misc_downloads(status,created_at desc);
