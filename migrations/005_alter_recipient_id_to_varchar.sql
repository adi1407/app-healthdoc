-- Allow recipient_id to store family member IDs (fm_xxx) from mobile, not just UUIDs
ALTER TABLE health_documents DROP CONSTRAINT IF EXISTS health_documents_recipient_id_fkey;
ALTER TABLE health_documents ALTER COLUMN recipient_id TYPE VARCHAR(64) USING recipient_id::text;
