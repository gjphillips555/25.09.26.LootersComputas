CREATE TABLE IF NOT EXISTS siftah_private_signals (
 id text PRIMARY KEY, sender_id varchar(10) NOT NULL REFERENCES siftah_private_profiles(contact_id) ON DELETE CASCADE,
 recipient_id varchar(10) NOT NULL REFERENCES siftah_private_profiles(contact_id) ON DELETE CASCADE,
 call_id text NOT NULL, kind text NOT NULL CHECK(kind IN ('offer','answer')),
 sdp text NOT NULL CHECK(length(sdp) <= 24000), expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS siftah_signals_recipient ON siftah_private_signals(recipient_id,expires_at);
