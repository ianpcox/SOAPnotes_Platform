-- Canonical structure version tracking
CREATE TABLE IF NOT EXISTS canonical_structure_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version VARCHAR(20) NOT NULL UNIQUE, -- e.g., "1.0.0", "1.1.0"
    changes TEXT NOT NULL, -- Description of changes in this version
    updated_by VARCHAR(255) NOT NULL, -- User ID or system identifier
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'deprecated', 'draft')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_canonical_structure_versions_status ON canonical_structure_versions(status);
CREATE INDEX idx_canonical_structure_versions_created ON canonical_structure_versions(created_at DESC);

-- Insert initial version
INSERT INTO canonical_structure_versions (version, changes, updated_by, status)
VALUES (
    '1.0.0',
    'Initial canonical data structure definition',
    'system',
    'active'
) ON CONFLICT (version) DO NOTHING;
