import { pool } from './pool.js';

async function applyAdminFeaturesMigration() {
  if (!pool) {
    console.warn('⚠️ Database pool not initialized, skipping DB schema alter (in-memory fallbacks active).');
    return;
  }

  console.log('📦 Applying Admin Features migration (users.is_banned, hospitals verification, fraud_flags)...');

  const sql = `
    -- 1. User ban status
    ALTER TABLE users ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT false;

    -- 2. Hospital verification tracking (keep is_verified in sync with verification_status)
    ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) NOT NULL DEFAULT 'pending';
    ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
    ALTER TABLE hospitals ALTER COLUMN is_verified SET DEFAULT false;

    -- Backfill existing verified hospitals to approved
    UPDATE hospitals
    SET verification_status = 'approved',
        verified_at = COALESCE(verified_at, created_at, NOW())
    WHERE is_verified = true AND verification_status = 'pending';

    CREATE INDEX IF NOT EXISTS idx_hospitals_verification ON hospitals(verification_status, is_verified);

    -- 3. Fraud & Abuse Flags table
    CREATE TABLE IF NOT EXISTS fraud_flags (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        rule VARCHAR(255) NOT NULL,
        severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
        subject VARCHAR(255) NOT NULL,
        detail TEXT NOT NULL,
        flagged_at TIMESTAMPTZ DEFAULT NOW(),
        dismissed BOOLEAN NOT NULL DEFAULT false
    );
    CREATE INDEX IF NOT EXISTS idx_fraud_flags_dismissed ON fraud_flags(dismissed);
  `;

  try {
    await pool.query(sql);
    console.log('✅ Admin Features tables and columns successfully applied to PostgreSQL!');
  } catch (err: any) {
    console.error('❌ Admin migration error:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

applyAdminFeaturesMigration().catch((err) => {
  console.error('❌ Fatal admin migration error:', err);
  process.exit(1);
});
