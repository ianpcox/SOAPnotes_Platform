-- Agentic Ordering System Database Schema
-- Supports automated product ordering from pharmacy websites

-- ============================================
-- 1. Pharmacy Providers
-- ============================================

CREATE TABLE pharmacy_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE, -- 'CVS', 'Walgreens', 'Amazon Pharmacy'
    website_url VARCHAR(255) NOT NULL,
    login_url VARCHAR(255),
    supports_automation BOOLEAN DEFAULT true,
    api_available BOOLEAN DEFAULT false,
    api_endpoint VARCHAR(255),
    configuration JSONB DEFAULT '{}'::jsonb, -- Pharmacy-specific settings
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 2. Pharmacy Credentials
-- ============================================

CREATE TABLE pharmacy_credentials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_provider_id UUID NOT NULL REFERENCES pharmacy_providers(id) ON DELETE CASCADE,
    username_encrypted TEXT NOT NULL, -- Encrypted username
    password_encrypted TEXT NOT NULL, -- Encrypted password
    two_factor_secret_encrypted TEXT, -- Encrypted 2FA secret
    session_token_encrypted TEXT, -- Cached session token
    session_expires_at TIMESTAMP WITH TIME ZONE,
    last_used TIMESTAMP WITH TIME ZONE,
    last_successful_login TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_provider_username UNIQUE (pharmacy_provider_id, username_encrypted)
);

-- ============================================
-- 3. Orders
-- ============================================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL, -- References SOAP note (may be in different DB)
    patient_id UUID NOT NULL, -- References patient
    provider_id UUID NOT NULL, -- References medical provider
    pharmacy_provider_id UUID NOT NULL REFERENCES pharmacy_providers(id),
    pharmacy_order_id VARCHAR(255), -- Order ID from pharmacy website
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'approved', 'processing', 'confirmed', 
        'shipped', 'delivered', 'cancelled', 'failed', 'escalated'
    )),
    priority VARCHAR(20) DEFAULT 'standard' CHECK (priority IN ('low', 'standard', 'high', 'urgent')),
    total_amount DECIMAL(10, 2),
    currency VARCHAR(3) DEFAULT 'USD',
    shipping_address JSONB NOT NULL,
    payment_method JSONB, -- Encrypted payment information
    tracking_number VARCHAR(255),
    confirmation_number VARCHAR(255),
    estimated_delivery TIMESTAMP WITH TIME ZONE,
    actual_delivery TIMESTAMP WITH TIME ZONE,
    requires_approval BOOLEAN DEFAULT false,
    approval_status VARCHAR(20) CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    approved_by UUID, -- User who approved
    approved_at TIMESTAMP WITH TIME ZONE,
    error_details JSONB, -- Error information if failed
    agent_used VARCHAR(50), -- Which agent was used
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- ============================================
-- 4. Order Items
-- ============================================

CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    quantity INTEGER NOT NULL DEFAULT 1,
    form VARCHAR(50), -- tablet, capsule, liquid, etc.
    strength VARCHAR(100),
    manufacturer VARCHAR(255),
    ndc VARCHAR(20), -- National Drug Code
    unit_price DECIMAL(10, 2),
    total_price DECIMAL(10, 2),
    prescription_required BOOLEAN DEFAULT false,
    prescription_id UUID, -- If prescription exists
    pharmacy_product_id VARCHAR(255), -- Product ID from pharmacy
    pharmacy_product_url VARCHAR(500), -- URL to product on pharmacy site
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN (
        'pending', 'ordered', 'shipped', 'delivered', 'cancelled'
    )),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 5. Order Status History
-- ============================================

CREATE TABLE order_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    previous_status VARCHAR(50),
    notes TEXT,
    changed_by VARCHAR(100), -- 'system', 'agent', 'human', user_id
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 6. Agent Actions Log
-- ============================================

CREATE TABLE agent_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    agent_type VARCHAR(50) NOT NULL, -- 'cvs_agent', 'walgreens_agent', etc.
    action_type VARCHAR(100) NOT NULL, -- 'navigate', 'click', 'fill_form', 'submit', etc.
    action_description TEXT,
    action_details JSONB, -- Detailed action information
    element_selector VARCHAR(500), -- CSS selector or element description
    value_entered TEXT, -- Value that was entered (if applicable)
    success BOOLEAN NOT NULL,
    error_message TEXT,
    screenshot_path VARCHAR(500), -- Path to screenshot if captured
    duration_ms INTEGER, -- How long the action took
    action_time TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 7. Screenshots
-- ============================================

CREATE TABLE screenshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    agent_action_id UUID REFERENCES agent_actions(id),
    step_name VARCHAR(100) NOT NULL, -- 'login', 'search', 'checkout', 'confirmation', etc.
    file_path VARCHAR(500) NOT NULL,
    file_size_bytes INTEGER,
    description TEXT,
    captured_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 8. Order Escalations
-- ============================================

CREATE TABLE order_escalations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    escalation_reason VARCHAR(255) NOT NULL, -- 'login_failed', 'product_not_found', 'captcha', etc.
    escalation_details JSONB,
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'resolved', 'cancelled')),
    assigned_to UUID, -- User assigned to handle escalation
    resolved_by UUID,
    resolution_notes TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 9. Product Matching Cache
-- ============================================

CREATE TABLE product_matching_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_provider_id UUID NOT NULL REFERENCES pharmacy_providers(id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    matched_product_name VARCHAR(255),
    matched_product_id VARCHAR(255),
    matched_product_url VARCHAR(500),
    confidence_score DECIMAL(3, 2), -- 0.00 to 1.00
    match_count INTEGER DEFAULT 1, -- How many times this match was used
    last_matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(pharmacy_provider_id, product_name, dosage)
);

-- ============================================
-- 10. Order Approvals
-- ============================================

CREATE TABLE order_approvals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL, -- System or user who requested approval
    requested_reason TEXT,
    approval_type VARCHAR(50) CHECK (approval_type IN ('manual_review', 'high_value', 'unusual_product', 'error_recovery')),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'modified')),
    reviewed_by UUID,
    review_notes TEXT,
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- 11. Indexes
-- ============================================

-- Orders indexes
CREATE INDEX idx_orders_soap_note ON orders(soap_note_id);
CREATE INDEX idx_orders_patient ON orders(patient_id);
CREATE INDEX idx_orders_provider ON orders(provider_id);
CREATE INDEX idx_orders_pharmacy ON orders(pharmacy_provider_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_pharmacy_order_id ON orders(pharmacy_order_id);

-- Order items indexes
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_status ON order_items(status);

-- Order status history indexes
CREATE INDEX idx_order_status_history_order ON order_status_history(order_id);
CREATE INDEX idx_order_status_history_changed_at ON order_status_history(changed_at DESC);

-- Agent actions indexes
CREATE INDEX idx_agent_actions_order ON agent_actions(order_id);
CREATE INDEX idx_agent_actions_time ON agent_actions(action_time DESC);
CREATE INDEX idx_agent_actions_success ON agent_actions(success) WHERE success = false;

-- Screenshots indexes
CREATE INDEX idx_screenshots_order ON screenshots(order_id);
CREATE INDEX idx_screenshots_step ON screenshots(step_name);

-- Escalations indexes
CREATE INDEX idx_escalations_order ON order_escalations(order_id);
CREATE INDEX idx_escalations_status ON order_escalations(status) WHERE status = 'pending';
CREATE INDEX idx_escalations_priority ON order_escalations(priority, created_at DESC);

-- Product matching cache indexes
CREATE INDEX idx_product_cache_pharmacy ON product_matching_cache(pharmacy_provider_id);
CREATE INDEX idx_product_cache_product ON product_matching_cache(product_name, dosage);

-- ============================================
-- 12. Functions and Triggers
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
CREATE TRIGGER update_pharmacy_providers_updated_at
    BEFORE UPDATE ON pharmacy_providers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_pharmacy_credentials_updated_at
    BEFORE UPDATE ON pharmacy_credentials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_order_items_updated_at
    BEFORE UPDATE ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_order_escalations_updated_at
    BEFORE UPDATE ON order_escalations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to log order status changes
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO order_status_history (
            order_id,
            status,
            previous_status,
            changed_by,
            notes
        ) VALUES (
            NEW.id,
            NEW.status,
            OLD.status,
            'system',
            'Status changed from ' || OLD.status || ' to ' || NEW.status
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER log_order_status
    AFTER UPDATE OF status ON orders
    FOR EACH ROW
    EXECUTE FUNCTION log_order_status_change();

-- Function to update order completed_at
CREATE OR REPLACE FUNCTION update_order_completed_at()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status IN ('delivered', 'cancelled', 'failed') AND OLD.status NOT IN ('delivered', 'cancelled', 'failed') THEN
        NEW.completed_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_order_completed
    BEFORE UPDATE OF status ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_order_completed_at();

-- ============================================
-- 13. Views
-- ============================================

-- View for active orders with details
CREATE OR REPLACE VIEW active_orders_view AS
SELECT 
    o.id,
    o.soap_note_id,
    o.patient_id,
    o.provider_id,
    o.status,
    o.priority,
    o.total_amount,
    o.tracking_number,
    o.confirmation_number,
    o.estimated_delivery,
    o.created_at,
    pp.name as pharmacy_name,
    COUNT(oi.id) as item_count,
    STRING_AGG(oi.product_name, ', ') as products
FROM orders o
JOIN pharmacy_providers pp ON o.pharmacy_provider_id = pp.id
LEFT JOIN order_items oi ON o.id = oi.order_id
WHERE o.status NOT IN ('delivered', 'cancelled', 'failed')
GROUP BY o.id, o.soap_note_id, o.patient_id, o.provider_id, o.status, 
         o.priority, o.total_amount, o.tracking_number, o.confirmation_number,
         o.estimated_delivery, o.created_at, pp.name;

-- View for order statistics
CREATE OR REPLACE VIEW order_statistics AS
SELECT 
    pp.name as pharmacy_name,
    COUNT(*) as total_orders,
    COUNT(*) FILTER (WHERE o.status = 'delivered') as delivered_orders,
    COUNT(*) FILTER (WHERE o.status = 'failed') as failed_orders,
    COUNT(*) FILTER (WHERE o.status = 'escalated') as escalated_orders,
    AVG(o.total_amount) FILTER (WHERE o.status = 'delivered') as avg_order_value,
    COUNT(*) FILTER (WHERE o.created_at >= NOW() - INTERVAL '30 days') as orders_last_30_days
FROM orders o
JOIN pharmacy_providers pp ON o.pharmacy_provider_id = pp.id
GROUP BY pp.name;

-- View for pending escalations
CREATE OR REPLACE VIEW pending_escalations_view AS
SELECT 
    oe.id,
    oe.order_id,
    oe.escalation_reason,
    oe.priority,
    oe.created_at,
    o.soap_note_id,
    o.patient_id,
    pp.name as pharmacy_name,
    o.status as order_status
FROM order_escalations oe
JOIN orders o ON oe.order_id = o.id
JOIN pharmacy_providers pp ON o.pharmacy_provider_id = pp.id
WHERE oe.status = 'pending'
ORDER BY 
    CASE oe.priority
        WHEN 'urgent' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
    END,
    oe.created_at ASC;

-- ============================================
-- 14. Sample Data (for testing)
-- ============================================

-- Insert sample pharmacy providers
INSERT INTO pharmacy_providers (id, name, website_url, login_url, supports_automation) VALUES
    ('111e8400-e29b-41d4-a716-446655440000', 'CVS', 'https://www.cvs.com', 'https://www.cvs.com/account/login', true),
    ('222e8400-e29b-41d4-a716-446655440000', 'Walgreens', 'https://www.walgreens.com', 'https://www.walgreens.com/login', true),
    ('333e8400-e29b-41d4-a716-446655440000', 'Amazon Pharmacy', 'https://www.amazon.com/pharmacy', 'https://www.amazon.com/ap/signin', true)
ON CONFLICT (name) DO NOTHING;
