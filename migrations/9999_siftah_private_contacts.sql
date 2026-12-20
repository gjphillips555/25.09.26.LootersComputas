CREATE TABLE IF NOT EXISTS siftah_private_profiles (
 user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
 contact_id varchar(10) UNIQUE NOT NULL CHECK(contact_id ~ '^[A-Za-z0-9]{10}$'),
 display_name text NOT NULL CHECK(length(display_name) BETWEEN 1 AND 60),
 search_name text UNIQUE NOT NULL CHECK(length(search_name) BETWEEN 3 AND 60),
 discoverable boolean NOT NULL DEFAULT false,
 avatar text
);
CREATE TABLE IF NOT EXISTS siftah_private_contacts (
 owner_id varchar(10) REFERENCES siftah_private_profiles(contact_id) ON DELETE CASCADE,
 peer_id varchar(10) REFERENCES siftah_private_profiles(contact_id) ON DELETE CASCADE,
 PRIMARY KEY(owner_id,peer_id), CHECK(owner_id <> peer_id)
);
CREATE TABLE IF NOT EXISTS siftah_private_search_limits (
 user_id text PRIMARY KEY, bucket bigint NOT NULL, hits integer NOT NULL
);
