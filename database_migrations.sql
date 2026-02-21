-- SOAP Notes Cross-Team Communication System
-- Database Migration Scripts

-- ============================================
-- 1. Core Tables
-- ============================================

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('medical_provider', 'wellness_advisor', 'patient', 'admin')),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    active BOOLEAN DEFAULT true
);

-- Patients table
CREATE TABLE IF NOT EXISTS patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    date_of_birth DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    active BOOLEAN DEFAULT true
);

-- SOAP Notes table
CREATE TABLE soap_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'final', 'archived')),
    version INTEGER NOT NULL DEFAULT 1,
    parent_note_id UUID REFERENCES soap_notes(id), -- For versioning
    soap_data JSONB NOT NULL,
    sharing_config JSONB DEFAULT '{"visibility": "private", "sharedWith": []}'::jsonb,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT valid_version CHECK (version > 0)
);

-- Sharing permissions table
CREATE TABLE soap_note_sharing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id) ON DELETE CASCADE,
    shared_with_user_id UUID NOT NULL REFERENCES users(id),
    permissions TEXT[] NOT NULL DEFAULT ARRAY['read']::TEXT[],
    shared_by UUID NOT NULL REFERENCES users(id),
    shared_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    viewed_at TIMESTAMP WITH TIME ZONE,
    last_accessed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(soap_note_id, shared_with_user_id),
    CONSTRAINT valid_permissions CHECK (
        array_length(permissions, 1) > 0 AND
        permissions <@ ARRAY['read', 'comment', 'view_history']::TEXT[]
    )
);

-- Task assignments from SOAP notes
CREATE TABLE soap_note_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id) ON DELETE CASCADE,
    task_description TEXT NOT NULL,
    assigned_to UUID NOT NULL REFERENCES users(id),
    assigned_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')),
    priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    due_date DATE,
    completed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Comments on SOAP notes
CREATE TABLE soap_note_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    comment_text TEXT NOT NULL,
    parent_comment_id UUID REFERENCES soap_note_comments(id), -- For threaded comments
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

-- ============================================
-- 2. Audit and Logging Tables
-- ============================================

-- Comprehensive audit log
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL CHECK (action IN ('create', 'read', 'update', 'delete', 'share', 'unshare', 'comment', 'task_create', 'task_update')),
    user_id UUID NOT NULL REFERENCES users(id),
    user_role VARCHAR(50) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    request_id UUID,
    changes JSONB,
    previous_values JSONB,
    new_values JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Access log for HIPAA compliance
CREATE TABLE access_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id),
    user_role VARCHAR(50) NOT NULL,
    access_type VARCHAR(20) NOT NULL CHECK (access_type IN ('view', 'edit', 'share', 'download', 'print')),
    ip_address INET,
    user_agent TEXT,
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    duration_seconds INTEGER, -- How long they viewed the note
    data_accessed JSONB -- What sections were accessed (for filtered views)
);

-- ============================================
-- 3. Indexes for Performance
-- ============================================

-- SOAP Notes indexes
CREATE INDEX idx_soap_notes_patient ON soap_notes(patient_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_notes_created_by ON soap_notes(created_by) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_notes_status ON soap_notes(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_notes_created_at ON soap_notes(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_notes_parent ON soap_notes(parent_note_id) WHERE parent_note_id IS NOT NULL;
CREATE INDEX idx_soap_notes_tags ON soap_notes USING GIN(tags);

-- Full-text search index on SOAP data
CREATE INDEX idx_soap_notes_search ON soap_notes 
    USING GIN (to_tsvector('english', 
        COALESCE(soap_data->>'subjective', '') || ' ' ||
        COALESCE(soap_data->>'objective', '') || ' ' ||
        COALESCE(soap_data->>'assessment', '') || ' ' ||
        COALESCE(soap_data->>'plan', '')
    )) WHERE deleted_at IS NULL;

-- JSONB indexes for common queries
CREATE INDEX idx_soap_notes_encounter_date ON soap_notes 
    USING BTREE ((metadata->>'encounterDate')) WHERE deleted_at IS NULL;

-- Sharing indexes
CREATE INDEX idx_soap_note_sharing_note ON soap_note_sharing(soap_note_id);
CREATE INDEX idx_soap_note_sharing_user ON soap_note_sharing(shared_with_user_id);
CREATE INDEX idx_soap_note_sharing_viewed ON soap_note_sharing(shared_with_user_id, viewed_at) 
    WHERE viewed_at IS NULL;

-- Task indexes
CREATE INDEX idx_soap_note_tasks_note ON soap_note_tasks(soap_note_id);
CREATE INDEX idx_soap_note_tasks_assigned ON soap_note_tasks(assigned_to, status);
CREATE INDEX idx_soap_note_tasks_due_date ON soap_note_tasks(due_date) WHERE status IN ('pending', 'in_progress');

-- Comment indexes
CREATE INDEX idx_soap_note_comments_note ON soap_note_comments(soap_note_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_note_comments_user ON soap_note_comments(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_soap_note_comments_parent ON soap_note_comments(parent_comment_id) WHERE parent_comment_id IS NOT NULL;

-- Audit log indexes
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action, timestamp DESC);

-- Access log indexes
CREATE INDEX idx_access_logs_note ON access_logs(soap_note_id);
CREATE INDEX idx_access_logs_user ON access_logs(user_id);
CREATE INDEX idx_access_logs_accessed_at ON access_logs(accessed_at DESC);
CREATE INDEX idx_access_logs_note_user ON access_logs(soap_note_id, user_id);

-- ============================================
-- 4. Functions and Triggers
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_soap_notes_updated_at
    BEFORE UPDATE ON soap_notes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_soap_note_tasks_updated_at
    BEFORE UPDATE ON soap_note_tasks
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_soap_note_comments_updated_at
    BEFORE UPDATE ON soap_note_comments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to log SOAP note access
CREATE OR REPLACE FUNCTION log_soap_note_access()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO access_logs (
        soap_note_id,
        user_id,
        user_role,
        access_type,
        accessed_at
    ) VALUES (
        NEW.id,
        NEW.created_by,
        (SELECT role FROM users WHERE id = NEW.created_by),
        'view',
        NOW()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to create audit log entry
CREATE OR REPLACE FUNCTION create_audit_log(
    p_entity_type VARCHAR,
    p_entity_id UUID,
    p_action VARCHAR,
    p_user_id UUID,
    p_changes JSONB DEFAULT NULL,
    p_previous_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    v_audit_id UUID;
    v_user_role VARCHAR;
BEGIN
    SELECT role INTO v_user_role FROM users WHERE id = p_user_id;
    
    INSERT INTO audit_logs (
        entity_type,
        entity_id,
        action,
        user_id,
        user_role,
        changes,
        previous_values,
        new_values
    ) VALUES (
        p_entity_type,
        p_entity_id,
        p_action,
        p_user_id,
        v_user_role,
        p_changes,
        p_previous_values,
        p_new_values
    ) RETURNING id INTO v_audit_id;
    
    RETURN v_audit_id;
END;
$$ LANGUAGE plpgsql;

-- Trigger to audit SOAP note changes
CREATE OR REPLACE FUNCTION audit_soap_note_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM create_audit_log(
            'soap_note',
            NEW.id,
            'create',
            NEW.created_by,
            NULL,
            NULL,
            row_to_json(NEW)::jsonb
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        PERFORM create_audit_log(
            'soap_note',
            NEW.id,
            'update',
            NEW.created_by,
            jsonb_build_object(
                'status', jsonb_build_object('old', OLD.status, 'new', NEW.status),
                'version', jsonb_build_object('old', OLD.version, 'new', NEW.version)
            ),
            row_to_json(OLD)::jsonb,
            row_to_json(NEW)::jsonb
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM create_audit_log(
            'soap_note',
            OLD.id,
            'delete',
            OLD.created_by,
            NULL,
            row_to_json(OLD)::jsonb,
            NULL
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_soap_notes
    AFTER INSERT OR UPDATE OR DELETE ON soap_notes
    FOR EACH ROW
    EXECUTE FUNCTION audit_soap_note_changes();

-- Trigger to audit sharing changes
CREATE OR REPLACE FUNCTION audit_sharing_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM create_audit_log(
            'soap_note_sharing',
            NEW.soap_note_id,
            'share',
            NEW.shared_by,
            jsonb_build_object(
                'shared_with', NEW.shared_with_user_id,
                'permissions', NEW.permissions
            ),
            NULL,
            row_to_json(NEW)::jsonb
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM create_audit_log(
            'soap_note_sharing',
            OLD.soap_note_id,
            'unshare',
            (SELECT created_by FROM soap_notes WHERE id = OLD.soap_note_id),
            jsonb_build_object('shared_with', OLD.shared_with_user_id),
            row_to_json(OLD)::jsonb,
            NULL
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_sharing
    AFTER INSERT OR DELETE ON soap_note_sharing
    FOR EACH ROW
    EXECUTE FUNCTION audit_sharing_changes();

-- ============================================
-- 5. Views for Common Queries
-- ============================================

-- View for wellness advisors to see their assigned tasks
CREATE OR REPLACE VIEW wellness_advisor_tasks AS
SELECT 
    t.id,
    t.soap_note_id,
    t.task_description,
    t.status,
    t.priority,
    t.due_date,
    t.notes,
    t.created_at,
    t.updated_at,
    sn.patient_id,
    p.user_id as patient_user_id,
    sn.created_at as soap_note_created_at,
    u.first_name || ' ' || u.last_name as assigned_to_name,
    CASE 
        WHEN t.due_date < CURRENT_DATE AND t.status NOT IN ('completed', 'cancelled') 
        THEN true 
        ELSE false 
    END as overdue
FROM soap_note_tasks t
JOIN soap_notes sn ON t.soap_note_id = sn.id
JOIN patients p ON sn.patient_id = p.id
JOIN users u ON t.assigned_to = u.id
WHERE sn.deleted_at IS NULL
    AND t.status != 'cancelled';

-- View for shared notes with wellness advisors
CREATE OR REPLACE VIEW shared_notes_summary AS
SELECT 
    sn.id as soap_note_id,
    sn.patient_id,
    sn.created_by,
    sn.status,
    sn.created_at,
    sn.updated_at,
    s.shared_with_user_id,
    s.permissions,
    s.shared_at,
    s.viewed_at,
    u.first_name || ' ' || u.last_name as shared_with_name,
    u.role as shared_with_role,
    CASE 
        WHEN s.viewed_at IS NULL THEN true 
        ELSE false 
    END as is_unread
FROM soap_notes sn
JOIN soap_note_sharing s ON sn.id = s.soap_note_id
JOIN users u ON s.shared_with_user_id = u.id
WHERE sn.deleted_at IS NULL;

-- ============================================
-- 6. Row Level Security (Optional - PostgreSQL 9.5+)
-- ============================================

-- Enable RLS on sensitive tables
ALTER TABLE soap_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE soap_note_sharing ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Medical providers can see all notes they created or are shared with them
CREATE POLICY soap_notes_provider_policy ON soap_notes
    FOR ALL
    USING (
        created_by = current_setting('app.current_user_id')::UUID
        OR id IN (
            SELECT soap_note_id FROM soap_note_sharing 
            WHERE shared_with_user_id = current_setting('app.current_user_id')::UUID
        )
    );

-- Policy: Wellness advisors can only see notes shared with them
CREATE POLICY soap_notes_wellness_advisor_policy ON soap_notes
    FOR SELECT
    USING (
        id IN (
            SELECT soap_note_id FROM soap_note_sharing 
            WHERE shared_with_user_id = current_setting('app.current_user_id')::UUID
        )
    );

-- ============================================
-- 7. Sample Data (for testing)
-- ============================================

-- Note: In production, remove or comment out this section

-- Insert sample users
INSERT INTO users (id, email, role, first_name, last_name) VALUES
    ('880e8400-e29b-41d4-a716-446655440003', 'doctor@lifepact.com', 'medical_provider', 'Jane', 'Smith'),
    ('660e8400-e29b-41d4-a716-446655440001', 'advisor@lifepact.com', 'wellness_advisor', 'John', 'Doe'),
    ('550e8400-e29b-41d4-a716-446655440000', 'patient@example.com', 'patient', 'Test', 'Patient')
ON CONFLICT (id) DO NOTHING;

-- Insert sample patient
INSERT INTO patients (id, user_id, date_of_birth) VALUES
    ('550e8400-e29b-41d4-a716-446655440000', '550e8400-e29b-41d4-a716-446655440000', '1980-01-01')
ON CONFLICT (id) DO NOTHING;
