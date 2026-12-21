create table if not exists siftah_room_sessions(id uuid primary key,user_id text not null unique,expires_at timestamptz not null);
create table if not exists siftah_room_signals(sender uuid not null references siftah_room_sessions(id) on delete cascade on update cascade,recipient uuid not null references siftah_room_sessions(id) on delete cascade on update cascade,kind text not null check(kind in ('offer','answer')),sdp text not null check(length(sdp)<=24000),expires_at timestamptz not null);
create index if not exists siftah_room_signal_recipient on siftah_room_signals(recipient);
