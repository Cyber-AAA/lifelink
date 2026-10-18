import { pool } from './pool.js';

async function applyChatPermissionMigration() {
  if (!pool) {
    console.error('❌ Cannot run migration: Database pool not initialized.');
    process.exit(1);
  }

  console.log('📦 Applying Chat Permission updates to Supabase PostgreSQL...');

  const sql = `
    -- Add chat_permission column to blood_requests ('all' or 'accepted_only')
    ALTER TABLE blood_requests ADD COLUMN IF NOT EXISTS chat_permission VARCHAR(50) DEFAULT 'all';

    -- Add chat_permission column to users ('all' or 'accepted_only')
    ALTER TABLE users ADD COLUMN IF NOT EXISTS chat_permission VARCHAR(50) DEFAULT 'all';
  `;

  await pool.query(sql);
  console.log('✅ Supabase PostgreSQL updated with chat_permission columns!');
  await pool.end();
}

applyChatPermissionMigration().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
