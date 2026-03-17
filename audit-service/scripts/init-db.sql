-- Create database
CREATE DATABASE audit_service;

\c audit_service;

-- Create audit_logs table
CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type  VARCHAR(60) NOT NULL,
  actor_id    UUID,
  actor_type  VARCHAR(20) CHECK (actor_type IN ('user', 'system', 'admin')),
  target_id   UUID,
  target_type VARCHAR(50),
  payload     JSONB NOT NULL,
  ip_address  INET,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_payload_gin ON audit_logs USING gin(payload);

-- Create rules to prevent updates/deletes
CREATE RULE no_delete AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;

-- Create a trigger to enforce append-only at database level
CREATE OR REPLACE FUNCTION prevent_update_delete()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'DELETE operations are not allowed on audit_logs table';
  ELSIF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'UPDATE operations are not allowed on audit_logs table';
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_prevent_update_delete
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_update_delete();