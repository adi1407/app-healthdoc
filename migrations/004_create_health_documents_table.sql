CREATE TABLE IF NOT EXISTS health_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES users(id) ON DELETE SET NULL,
  object_key VARCHAR(512) NOT NULL,
  file_url TEXT NOT NULL,
  file_type VARCHAR(20) NOT NULL,
  file_size_bytes BIGINT,
  category VARCHAR(32) NOT NULL,
  title VARCHAR(200),
  doctor_or_hospital VARCHAR(200),
  document_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_health_documents_user_id ON health_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_health_documents_recipient_id ON health_documents(recipient_id);
CREATE INDEX IF NOT EXISTS idx_health_documents_created_at ON health_documents(created_at DESC);
