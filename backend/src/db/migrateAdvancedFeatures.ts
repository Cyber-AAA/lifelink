import { pool } from './pool.js';

async function applyAdvancedFeaturesMigration() {
  if (!pool) {
    console.warn('⚠️ Database pool not initialized, skipping DB schema alter (in-memory fallbacks active).');
    return;
  }

  console.log('📦 Applying Advanced Features migration (Push Tokens, Certificates, Camp Registrations)...');

  const sql = `
    -- 1. Push Token & nullable contact support (allows Phone-OTP-only and Email-only accounts)
    ALTER TABLE users ADD COLUMN IF NOT EXISTS push_token VARCHAR(255);
    ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
    ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;

    -- 2. Digital Certificates & Verification Hashes
    CREATE TABLE IF NOT EXISTS certificates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        hash VARCHAR(64) UNIQUE NOT NULL,
        request_id UUID REFERENCES blood_requests(id) ON DELETE SET NULL,
        donor_id UUID REFERENCES users(id) ON DELETE CASCADE,
        donor_name VARCHAR(255) NOT NULL,
        blood_group VARCHAR(10) NOT NULL,
        hospital_name VARCHAR(255) NOT NULL,
        units INT DEFAULT 1,
        donation_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_certificates_hash ON certificates(hash);

    -- 3. Camp Registrations & Roster Booking
    CREATE TABLE IF NOT EXISTS camp_registrations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        camp_id UUID REFERENCES donation_camps(id) ON DELETE CASCADE,
        donor_id UUID REFERENCES users(id) ON DELETE SET NULL,
        donor_name VARCHAR(255) NOT NULL,
        donor_phone VARCHAR(50) NOT NULL,
        blood_group VARCHAR(10) NOT NULL,
        slot_time VARCHAR(50) NOT NULL,
        pass_code VARCHAR(100),
        status VARCHAR(30) DEFAULT 'registered',
        created_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE camp_registrations ADD COLUMN IF NOT EXISTS pass_code VARCHAR(100);
    CREATE INDEX IF NOT EXISTS idx_camp_reg_camp ON camp_registrations(camp_id);
  `;

  try {
    await pool.query(sql);
    console.log('✅ Advanced Features tables and columns successfully applied to PostgreSQL!');
  } catch (err: any) {
    console.error('❌ Migration error:', err.message);
  } finally {
    await pool.end();
  }
}

applyAdvancedFeaturesMigration().catch((err) => {
  console.error('❌ Fatal migration error:', err);
});
