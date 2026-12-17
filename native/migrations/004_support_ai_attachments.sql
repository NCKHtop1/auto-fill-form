-- PandaStudy support chat multimedia and AI. Execute after 003_support_chat.sql.
BEGIN;
ALTER TABLE ps_support_messages ALTER COLUMN body TYPE TEXT;
ALTER TABLE ps_support_messages DROP CONSTRAINT IF EXISTS ps_support_messages_sender_role_check;
ALTER TABLE ps_support_messages DROP CONSTRAINT IF EXISTS ps_support_messages_body_check;
DO $upgrade$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_role_v4') THEN
   ALTER TABLE ps_support_messages ADD CONSTRAINT ps_support_role_v4 CHECK(sender_role IN ('user','admin','ai'));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='ps_support_messages'::regclass AND conname='ps_support_body_v4') THEN
   ALTER TABLE ps_support_messages ADD CONSTRAINT ps_support_body_v4 CHECK(length(trim(body)) BETWEEN 1 AND 8000);
 END IF;
END
$upgrade$;
ALTER TABLE ps_support_messages ADD COLUMN IF NOT EXISTS reply_to_message_id BIGINT REFERENCES ps_support_messages(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ps_support_ai_reply_once_idx ON ps_support_messages(reply_to_message_id) WHERE sender_role='ai' AND reply_to_message_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS ps_support_attachments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message_id BIGINT NOT NULL REFERENCES ps_support_messages(id) ON DELETE CASCADE,
  file_name VARCHAR(140) NOT NULL, mime_type VARCHAR(110) NOT NULL,
  size_bytes INTEGER NOT NULL CHECK(size_bytes BETWEEN 1 AND 1250000),
  content BYTEA NOT NULL, preview TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ps_support_attachment_msg_idx ON ps_support_attachments(message_id);
CREATE TABLE IF NOT EXISTS ps_support_ai_jobs (
  message_id BIGINT PRIMARY KEY REFERENCES ps_support_messages(id) ON DELETE CASCADE,
  user_sub VARCHAR(255) NOT NULL, status VARCHAR(12) NOT NULL,
  attempts SMALLINT NOT NULL DEFAULT 1, started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ, reply_message_id BIGINT
);
CREATE INDEX IF NOT EXISTS ps_support_ai_jobs_user_idx ON ps_support_ai_jobs(user_sub,started_at DESC);
COMMIT;