-- Add notifications table if not exists
-- This is a duplicate check in case 001 wasn't run

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'notifications') THEN
        CREATE TABLE notifications (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            type VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            message TEXT NOT NULL,
            data JSONB,
            read BOOLEAN DEFAULT false,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX idx_notifications_user ON notifications(user_id);
        CREATE INDEX idx_notifications_read ON notifications(user_id, read) WHERE read = false;
        CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
    END IF;
END $$;
