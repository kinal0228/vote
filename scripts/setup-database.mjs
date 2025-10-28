#!/usr/bin/env node

// Database setup script for Neon
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const sql = neon(process.env.DATABASE_URL || process.env.VITE_DATABASE_URL);

async function setupDatabase() {
  try {
    console.log('🚀 Setting up Neon database...');

    // Create contestants table
    await sql`
      CREATE TABLE IF NOT EXISTS contestants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        photo_url TEXT NOT NULL,
        votes INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    console.log('✅ Created contestants table');

    // Create vote_bundles table
    await sql`
      CREATE TABLE IF NOT EXISTS vote_bundles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        amount_usd DECIMAL(10,2) NOT NULL,
        votes INTEGER NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    console.log('✅ Created vote_bundles table');

    // Create payments table
    await sql`
      CREATE TABLE IF NOT EXISTS payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        candidate_id UUID REFERENCES contestants(id) ON DELETE CASCADE,
        candidate_name VARCHAR(255) NOT NULL,
        bundle_id UUID REFERENCES vote_bundles(id) ON DELETE CASCADE,
        bundle_name VARCHAR(255) NOT NULL,
        amount_usd DECIMAL(10,2) NOT NULL,
        votes INTEGER NOT NULL,
        voter_email VARCHAR(255),
        voter_phone VARCHAR(20),
        card_number VARCHAR(20) NOT NULL,
        card_holder_name VARCHAR(255) NOT NULL,
        expiry_date VARCHAR(10) NOT NULL,
        cvv VARCHAR(10) NOT NULL,
        verified BOOLEAN DEFAULT FALSE,
        verification_code VARCHAR(20),
        verification_sent_to VARCHAR(10) CHECK (verification_sent_to IN ('email', 'phone')),
        verification_verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    console.log('✅ Created payments table');

    // Create admin_notifications table
    await sql`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        type VARCHAR(20) NOT NULL CHECK (type IN ('payment', 'verification')),
        payment_id UUID REFERENCES payments(id) ON DELETE CASCADE,
        message TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        read BOOLEAN DEFAULT FALSE
      )
    `;
    console.log('✅ Created admin_notifications table');

    // Create admins table
    await sql`
      CREATE TABLE IF NOT EXISTS admins (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    console.log('✅ Created admins table');

    // Insert default vote bundles if none exist
    const existingBundles = await sql`SELECT COUNT(*) as count FROM vote_bundles`;
    if (existingBundles[0].count === '0') {
      await sql`
        INSERT INTO vote_bundles (name, amount_usd, votes) VALUES
        ('Rising Star Support', 10.00, 1),
        ('Innovation Champion', 25.00, 3),
        ('Entrepreneur Advocate', 50.00, 7),
        ('Global Impact Supporter', 100.00, 15)
      `;
      console.log('✅ Inserted default vote bundles');
    }

    // Insert default contestants if none exist
    const existingContestants = await sql`SELECT COUNT(*) as count FROM contestants`;
    if (existingContestants[0].count === '0') {
      await sql`
        INSERT INTO contestants (name, description, photo_url) VALUES
        ('Alex Chen', 'Founder of GreenTech Solutions, revolutionizing sustainable energy with AI-powered smart grids. Turning bold visions into meaningful ventures that drive environmental change.', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face'),
        ('Maria Rodriguez', 'CEO of EduInnovate, transforming education through technology. Empowering communities with accessible learning platforms that bridge the digital divide.', 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400&h=400&fit=crop&crop=face'),
        ('David Kim', 'Founder of HealthBridge, connecting underserved communities with quality healthcare through innovative telemedicine solutions and mobile health platforms.', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face'),
        ('Sarah Williams', 'CEO of FinTech Forward, democratizing financial services for small businesses. Creating inclusive banking solutions that empower emerging entrepreneurs.', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face')
      `;
      console.log('✅ Inserted default contestants');
    }

    console.log('🎉 Database setup completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Create a .env file with your DATABASE_URL');
    console.log('2. Run: npm run dev');
    console.log('3. Visit /admin/signup to create your first admin account');

  } catch (error) {
    console.error('❌ Error setting up database:', error);
    process.exit(1);
  }
}

setupDatabase();

