/**
 * Migration: Add UNIQUE(request_id, donor_id) to request_responses
 *
 * This enables the ON CONFLICT (request_id, donor_id) UPSERT in
 * POST /api/requests/:id/respond — preventing duplicate response rows
 * when a donor accepts the same request more than once.
 *
 * Safe to run multiple times (idempotent DO $$ block).
 */

import { pool } from './pool.js';

async function migrate() {
  if (!pool) {
    console.error('❌ No database connection — set DATABASE_URL in .env');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    console.log('🔄 Running migration: UNIQUE(request_id, donor_id) on request_responses...');

    await client.query(`
      DO $$
      BEGIN
        -- Step 1: Remove duplicate (request_id, donor_id) rows introduced by the
        -- old ON CONFLICT (id) DO NOTHING bug — keep only the latest row per pair.
        DELETE FROM request_responses
        WHERE id NOT IN (
          SELECT DISTINCT ON (request_id, donor_id) id
          FROM request_responses
          ORDER BY request_id, donor_id, created_at DESC
        );

        -- Step 2: Add unique constraint if it doesn't already exist
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'request_responses_request_id_donor_id_key'
            AND conrelid = 'request_responses'::regclass
        ) THEN
          ALTER TABLE request_responses
          ADD CONSTRAINT request_responses_request_id_donor_id_key
          UNIQUE (request_id, donor_id);
          RAISE NOTICE 'Constraint added.';
        ELSE
          RAISE NOTICE 'Constraint already exists — skipping.';
        END IF;
      END;
      $$;
    `);

    console.log('✅ Migration complete: UNIQUE(request_id, donor_id) ensured on request_responses');
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});
