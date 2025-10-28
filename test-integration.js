// Simple integration test to verify database connection
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('❌ DATABASE_URL not found in environment variables');
  console.log('Make sure you have a .env file with DATABASE_URL set');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function testConnection() {
  try {
    console.log('🧪 Testing Neon database connection...');
    
    // Test basic connection
    const result = await sql`SELECT NOW() as current_time`;
    console.log('✅ Database connection successful!');
    console.log('Current time:', result[0].current_time);
    
    // Test table existence
    const tables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    
    console.log('📋 Available tables:');
    tables.forEach(table => {
      console.log(`  - ${table.table_name}`);
    });
    
    // Test contestants table
    const contestants = await sql`SELECT COUNT(*) as count FROM contestants`;
    console.log(`👥 Contestants in database: ${contestants[0].count}`);
    
    // Test vote bundles table
    const bundles = await sql`SELECT COUNT(*) as count FROM vote_bundles`;
    console.log(`📦 Vote bundles in database: ${bundles[0].count}`);
    
    console.log('🎉 All tests passed! Your database is ready.');
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('1. Check your DATABASE_URL in .env file');
    console.log('2. Ensure your Neon database is active');
    console.log('3. Run: npm run setup-db');
    process.exit(1);
  }
}

testConnection();
