create table if not exists siftah_native_approvals(challenge text primary key,user_id text not null references "user"(id) on delete cascade,expires_at timestamptz not null);
create index if not exists siftah_native_approvals_user on siftah_native_approvals(user_id);
create table if not exists siftah_native_sessions(token_hash text primary key,user_id text not null references "user"(id) on delete cascade,expires_at timestamptz not null);
create index if not exists siftah_native_sessions_user on siftah_native_sessions(user_id);
