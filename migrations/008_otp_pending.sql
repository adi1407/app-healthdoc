-- Persist OTP verification state across server restarts (dev + Message Central).
CREATE TABLE IF NOT EXISTS otp_pending (
  phone_key VARCHAR(32) PRIMARY KEY,
  verification_id VARCHAR(512) NOT NULL,
  dev_otp VARCHAR(12),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_otp_pending_expires ON otp_pending(expires_at);
