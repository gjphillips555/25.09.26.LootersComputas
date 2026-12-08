-- Per-message emoji reactions for the site messenger.
-- One row per (message, user, emoji). Toggle by insert/delete.

create table if not exists site_chat_reactions (
  message_id bigint not null references site_chat_messages(id) on delete cascade,
  user_id text not null references "user"("id") on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

create index if not exists site_chat_reactions_message_idx
  on site_chat_reactions (message_id);
