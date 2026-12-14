-- PandaStudy support chat v3. Additive and independent from billing.
CREATE TABLE IF NOT EXISTS ps_support_conversations (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_sub VARCHAR(255) NOT NULL UNIQUE,
 user_email VARCHAR(254) NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 last_admin_read_at TIMESTAMPTZ,
 last_user_read_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS ps_support_messages (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 conversation_id BIGINT NOT NULL REFERENCES ps_support_conversations(id) ON DELETE CASCADE,
 sender_sub VARCHAR(255) NOT NULL,
 sender_role VARCHAR(8) NOT NULL CHECK (sender_role IN ('user','admin')),
 body VARCHAR(3000) NOT NULL CHECK (length(trim(body)) BETWEEN 1 AND 3000),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ps_support_messages_room_idx ON ps_support_messages(conversation_id,id DESC);
CREATE INDEX IF NOT EXISTS ps_support_messages_sender_idx ON ps_support_messages(sender_sub,created_at DESC);
CREATE INDEX IF NOT EXISTS ps_support_conversations_recent_idx ON ps_support_conversations(last_message_at DESC);
CREATE TABLE IF NOT EXISTS ps_support_admin_tabs (
 tab_id VARCHAR(64) PRIMARY KEY,
 admin_sub VARCHAR(255) NOT NULL,
 heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ps_support_admin_tabs_active_idx ON ps_support_admin_tabs(heartbeat_at DESC);
