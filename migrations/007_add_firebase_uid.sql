-- Firebase Auth: add firebase_uid for users signing in via Firebase (e.g. Google through Firebase)
ALTER TABLE users ADD COLUMN IF NOT EXISTS firebase_uid VARCHAR(128) UNIQUE;
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);
