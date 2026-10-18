import { pool } from './pool.js';

async function applyP2PMigration() {
  if (!pool) {
    console.error('❌ Cannot run migration: Database pool not initialized.');
    process.exit(1);
  }

  console.log('📦 Applying P2P & Chat updates to Supabase PostgreSQL...');

  const sql = `
    -- 1. Make hospital_id optional on blood_requests and add location_name for independent P2P
    ALTER TABLE blood_requests ALTER COLUMN hospital_id DROP NOT NULL;
    ALTER TABLE blood_requests ADD COLUMN IF NOT EXISTS location_name VARCHAR(255);

    -- 2. Add is_available_p2p flag to users table
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_available_p2p BOOLEAN DEFAULT true;

    -- 3. Create messages table for in-app direct donor <-> requester chat
    CREATE TABLE IF NOT EXISTS messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        request_id UUID NOT NULL REFERENCES blood_requests(id) ON DELETE CASCADE,
        sender_id UUID REFERENCES users(id) ON DELETE SET NULL,
        sender_name VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- 4. Create index on request_id for fast chat history retrieval
    CREATE INDEX IF NOT EXISTS idx_messages_request ON messages(request_id);
  `;

  await pool.query(sql);
  console.log('✅ Supabase PostgreSQL updated successfully with P2P columns and messages table!');
  await pool.end();
}

applyP2PMigration().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
