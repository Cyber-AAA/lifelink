import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, checkDatabaseConnection } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  console.log('🔄 Checking database connection...');
  const health = await checkDatabaseConnection();

  if (!health.connected) {
    console.error('❌ Cannot run migrations: Database is not connected.');
    console.error('   Reason:', health.error);
    console.error('   Please ensure DATABASE_URL is set in .env (e.g. Supabase connection string)');
    process.exit(1);
  }

  console.log('✅ Connected to PostgreSQL!');

  if (process.argv.includes('--reset')) {
    console.warn('⚠️  --reset flag detected: dropping all existing tables...');
    const dropSql = `
      DROP TABLE IF EXISTS fraud_flags CASCADE;
      DROP TABLE IF EXISTS certificates CASCADE;
      DROP TABLE IF EXISTS camp_registrations CASCADE;
      DROP TABLE IF EXISTS messages CASCADE;
      DROP TABLE IF EXISTS donation_history CASCADE;
      DROP TABLE IF EXISTS request_responses CASCADE;
      DROP TABLE IF EXISTS blood_requests CASCADE;
      DROP TABLE IF EXISTS blood_stock CASCADE;
      DROP TABLE IF EXISTS donation_camps CASCADE;
      DROP TABLE IF EXISTS hospitals CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
    `;
    try {
      await pool!.query(dropSql);
      console.log('🧹 Existing tables dropped.');
    } catch (err: any) {
      console.error('❌ Error dropping tables:', err.message);
      process.exit(1);
    }
  }

  console.log('📦 Executing schema.sql (non-destructive IF NOT EXISTS)...');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  try {
    await pool!.query(schemaSql);
    console.log('🎉 Schema applied successfully! PostGIS extension and all tables created.');
  } catch (err: any) {
    console.error('❌ Error executing schema.sql:', err.message);
    process.exit(1);
  }

  // Check if --seed flag was passed
  if (process.argv.includes('--seed')) {
    console.log('🌱 Executing seeds.sql...');
    const seedPath = path.join(__dirname, 'seeds.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    try {
      await pool!.query(seedSql);
      console.log('🎉 Demo seed data inserted successfully!');
    } catch (err: any) {
      console.error('❌ Error executing seeds.sql:', err.message);
      process.exit(1);
    }
  }

  await pool!.end();
  console.log('👋 Migration complete. Database is ready.');
}

runMigration().catch((err) => {
  console.error('Fatal migration error:', err);
  process.exit(1);
});
