-- Google Sign-In: add google_id and allow phone to be null for Google-only users
ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;
