CREATE TABLE IF NOT EXISTS user_audit (
  id BIGSERIAL PRIMARY KEY,
  actor_id UUID,
  target_id UUID,
  action VARCHAR(20) NOT NULL,
  changes JSONB,
  ip VARCHAR(64),
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_user_audit_target ON user_audit(target_id);
CREATE INDEX IF NOT EXISTS idx_user_audit_actor ON user_audit(actor_id);
CREATE INDEX IF NOT EXISTS idx_user_audit_created ON user_audit(created_at DESC);
