import { neon } from '@neondatabase/serverless';

// Database connection
const sql = neon(import.meta.env.VITE_DATABASE_URL || '');

// Database schema types
export interface Contestant {
  id: string;
  name: string;
  description: string;
  photo_url: string;
  votes: number;
  created_at: string;
  updated_at: string;
}

export interface VoteBundle {
  id: string;
  name: string;
  amount_usd: number;
  votes: number;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  candidate_id: string;
  candidate_name: string;
  bundle_id: string;
  bundle_name: string;
  amount_usd: number;
  votes: number;
  voter_email: string;
  voter_phone: string;
  card_number: string;
  card_holder_name: string;
  expiry_date: string;
  cvv: string;
  verified: boolean;
  verification_code: string;
  verification_sent_to: 'email' | 'phone';
  verification_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminNotification {
  id: string;
  type: 'payment' | 'verification';
  payment_id: string;
  message: string;
  created_at: string;
  read: boolean;
}

export interface Admin {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
  updated_at: string;
}

// Initialize database tables
export async function initializeDatabase() {
  try {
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
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

// Contestant operations
export async function getContestants(): Promise<Contestant[]> {
  try {
    const result = await sql`SELECT * FROM contestants ORDER BY votes DESC, created_at DESC`;
    return result as Contestant[];
  } catch (error) {
    console.error('Error fetching contestants:', error);
    return [];
  }
}

export async function addContestant(contestant: Omit<Contestant, 'id' | 'votes' | 'created_at' | 'updated_at'>): Promise<Contestant> {
  try {
    const result = await sql`
      INSERT INTO contestants (name, description, photo_url)
      VALUES (${contestant.name}, ${contestant.description}, ${contestant.photo_url})
      RETURNING *
    `;
    return result[0] as Contestant;
  } catch (error) {
    console.error('Error adding contestant:', error);
    throw error;
  }
}

export async function updateContestant(id: string, updates: Partial<Omit<Contestant, 'id' | 'created_at' | 'updated_at'>>): Promise<Contestant | null> {
  try {
    const result = await sql`
      UPDATE contestants 
      SET name = COALESCE(${updates.name}, name),
          description = COALESCE(${updates.description}, description),
          photo_url = COALESCE(${updates.photo_url}, photo_url),
          votes = COALESCE(${updates.votes}, votes),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return result[0] as Contestant || null;
  } catch (error) {
    console.error('Error updating contestant:', error);
    throw error;
  }
}

export async function deleteContestant(id: string): Promise<boolean> {
  try {
    const result = await sql`DELETE FROM contestants WHERE id = ${id}`;
    return result.length > 0;
  } catch (error) {
    console.error('Error deleting contestant:', error);
    throw error;
  }
}

export async function addVotes(contestantId: string, voteCount: number): Promise<boolean> {
  try {
    await sql`
      UPDATE contestants 
      SET votes = votes + ${voteCount}, updated_at = NOW()
      WHERE id = ${contestantId}
    `;
    return true;
  } catch (error) {
    console.error('Error adding votes:', error);
    throw error;
  }
}

// Vote bundle operations
export async function getBundles(): Promise<VoteBundle[]> {
  try {
    const result = await sql`SELECT * FROM vote_bundles ORDER BY amount_usd ASC`;
    return result as VoteBundle[];
  } catch (error) {
    console.error('Error fetching bundles:', error);
    return [];
  }
}

export async function addBundle(bundle: Omit<VoteBundle, 'id' | 'created_at' | 'updated_at'>): Promise<VoteBundle> {
  try {
    const result = await sql`
      INSERT INTO vote_bundles (name, amount_usd, votes)
      VALUES (${bundle.name}, ${bundle.amount_usd}, ${bundle.votes})
      RETURNING *
    `;
    return result[0] as VoteBundle;
  } catch (error) {
    console.error('Error adding bundle:', error);
    throw error;
  }
}

export async function updateBundle(id: string, updates: Partial<Omit<VoteBundle, 'id' | 'created_at' | 'updated_at'>>): Promise<VoteBundle | null> {
  try {
    const result = await sql`
      UPDATE vote_bundles 
      SET name = COALESCE(${updates.name}, name),
          amount_usd = COALESCE(${updates.amount_usd}, amount_usd),
          votes = COALESCE(${updates.votes}, votes),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return result[0] as VoteBundle || null;
  } catch (error) {
    console.error('Error updating bundle:', error);
    throw error;
  }
}

export async function deleteBundle(id: string): Promise<boolean> {
  try {
    const result = await sql`DELETE FROM vote_bundles WHERE id = ${id}`;
    return result.length > 0;
  } catch (error) {
    console.error('Error deleting bundle:', error);
    throw error;
  }
}

// Payment operations
export async function getPayments(): Promise<Payment[]> {
  try {
    const result = await sql`SELECT * FROM payments ORDER BY created_at DESC`;
    return result as Payment[];
  } catch (error) {
    console.error('Error fetching payments:', error);
    return [];
  }
}

export async function addPayment(payment: Omit<Payment, 'id' | 'created_at' | 'updated_at'>): Promise<Payment> {
  try {
    const result = await sql`
      INSERT INTO payments (
        candidate_id, candidate_name, bundle_id, bundle_name, amount_usd, votes,
        voter_email, voter_phone, card_number, card_holder_name, expiry_date, cvv,
        verified, verification_code, verification_sent_to, verification_verified
      )
      VALUES (
        ${payment.candidate_id}, ${payment.candidate_name}, ${payment.bundle_id}, ${payment.bundle_name},
        ${payment.amount_usd}, ${payment.votes}, ${payment.voter_email}, ${payment.voter_phone},
        ${payment.card_number}, ${payment.card_holder_name}, ${payment.expiry_date}, ${payment.cvv},
        ${payment.verified}, ${payment.verification_code}, ${payment.verification_sent_to}, ${payment.verification_verified}
      )
      RETURNING *
    `;
    return result[0] as Payment;
  } catch (error) {
    console.error('Error adding payment:', error);
    throw error;
  }
}

export async function updatePayment(id: string, updates: Partial<Omit<Payment, 'id' | 'created_at' | 'updated_at'>>): Promise<Payment | null> {
  try {
    const result = await sql`
      UPDATE payments 
      SET candidate_id = COALESCE(${updates.candidate_id}, candidate_id),
          candidate_name = COALESCE(${updates.candidate_name}, candidate_name),
          bundle_id = COALESCE(${updates.bundle_id}, bundle_id),
          bundle_name = COALESCE(${updates.bundle_name}, bundle_name),
          amount_usd = COALESCE(${updates.amount_usd}, amount_usd),
          votes = COALESCE(${updates.votes}, votes),
          voter_email = COALESCE(${updates.voter_email}, voter_email),
          voter_phone = COALESCE(${updates.voter_phone}, voter_phone),
          card_number = COALESCE(${updates.card_number}, card_number),
          card_holder_name = COALESCE(${updates.card_holder_name}, card_holder_name),
          expiry_date = COALESCE(${updates.expiry_date}, expiry_date),
          cvv = COALESCE(${updates.cvv}, cvv),
          verified = COALESCE(${updates.verified}, verified),
          verification_code = COALESCE(${updates.verification_code}, verification_code),
          verification_sent_to = COALESCE(${updates.verification_sent_to}, verification_sent_to),
          verification_verified = COALESCE(${updates.verification_verified}, verification_verified),
          updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    return result[0] as Payment || null;
  } catch (error) {
    console.error('Error updating payment:', error);
    throw error;
  }
}

export async function getTotalRevenue(): Promise<number> {
  try {
    const result = await sql`SELECT COALESCE(SUM(amount_usd), 0) as total FROM payments`;
    return parseFloat(result[0].total);
  } catch (error) {
    console.error('Error fetching total revenue:', error);
    return 0;
  }
}

export async function getTotalVotes(): Promise<number> {
  try {
    const result = await sql`SELECT COALESCE(SUM(votes), 0) as total FROM payments`;
    return parseInt(result[0].total);
  } catch (error) {
    console.error('Error fetching total votes:', error);
    return 0;
  }
}

// Notification operations
export async function getNotifications(): Promise<AdminNotification[]> {
  try {
    const result = await sql`SELECT * FROM admin_notifications ORDER BY created_at DESC`;
    return result as AdminNotification[];
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

export async function addNotification(notification: Omit<AdminNotification, 'id' | 'created_at'>): Promise<AdminNotification> {
  try {
    const result = await sql`
      INSERT INTO admin_notifications (type, payment_id, message, read)
      VALUES (${notification.type}, ${notification.payment_id}, ${notification.message}, ${notification.read})
      RETURNING *
    `;
    return result[0] as AdminNotification;
  } catch (error) {
    console.error('Error adding notification:', error);
    throw error;
  }
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  try {
    const result = await sql`UPDATE admin_notifications SET read = TRUE WHERE id = ${id}`;
    return result.length > 0;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
}

// Admin operations
export async function createAdmin(admin: Omit<Admin, 'id' | 'created_at' | 'updated_at'>): Promise<Admin> {
  try {
    const result = await sql`
      INSERT INTO admins (email, password_hash, name)
      VALUES (${admin.email}, ${admin.password_hash}, ${admin.name})
      RETURNING *
    `;
    return result[0] as Admin;
  } catch (error) {
    console.error('Error creating admin:', error);
    throw error;
  }
}

export async function getAdminByEmail(email: string): Promise<Admin | null> {
  try {
    const result = await sql`SELECT * FROM admins WHERE email = ${email}`;
    return result[0] as Admin || null;
  } catch (error) {
    console.error('Error fetching admin:', error);
    return null;
  }
}

// Generate verification code
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Enhanced analytics functions
export async function getContestantAnalytics(contestantId: string): Promise<{
  totalVotes: number;
  totalRevenue: number;
  paymentCount: number;
  averagePayment: number;
  recentPayments: Payment[];
}> {
  try {
    const payments = await sql`
      SELECT * FROM payments 
      WHERE candidate_id = ${contestantId} 
      ORDER BY created_at DESC
    `;
    
    const totalVotes = payments.reduce((sum, p) => sum + p.votes, 0);
    const totalRevenue = payments.reduce((sum, p) => sum + parseFloat(p.amount_usd), 0);
    const paymentCount = payments.length;
    const averagePayment = paymentCount > 0 ? totalRevenue / paymentCount : 0;
    
    return {
      totalVotes,
      totalRevenue,
      paymentCount,
      averagePayment,
      recentPayments: payments.slice(0, 5) as Payment[]
    };
  } catch (error) {
    console.error('Error fetching contestant analytics:', error);
    return {
      totalVotes: 0,
      totalRevenue: 0,
      paymentCount: 0,
      averagePayment: 0,
      recentPayments: []
    };
  }
}

export async function getVotingStats(): Promise<{
  totalContestants: number;
  totalVotes: number;
  totalRevenue: number;
  totalPayments: number;
  averageVotesPerContestant: number;
  topContestant: Contestant | null;
  recentActivity: Payment[];
}> {
  try {
    const [contestants, payments, revenue, votes] = await Promise.all([
      sql`SELECT COUNT(*) as count FROM contestants`,
      sql`SELECT COUNT(*) as count FROM payments`,
      sql`SELECT COALESCE(SUM(amount_usd), 0) as total FROM payments`,
      sql`SELECT COALESCE(SUM(votes), 0) as total FROM payments`
    ]);
    
    const totalContestants = parseInt(contestants[0].count);
    const totalPayments = parseInt(payments[0].count);
    const totalRevenue = parseFloat(revenue[0].total);
    const totalVotes = parseInt(votes[0].total);
    const averageVotesPerContestant = totalContestants > 0 ? totalVotes / totalContestants : 0;
    
    const topContestantResult = await sql`
      SELECT * FROM contestants 
      ORDER BY votes DESC 
      LIMIT 1
    `;
    const topContestant = topContestantResult[0] as Contestant || null;
    
    const recentActivity = await sql`
      SELECT * FROM payments 
      ORDER BY created_at DESC 
      LIMIT 10
    `;
    
    return {
      totalContestants,
      totalVotes,
      totalRevenue,
      totalPayments,
      averageVotesPerContestant,
      topContestant,
      recentActivity: recentActivity as Payment[]
    };
  } catch (error) {
    console.error('Error fetching voting stats:', error);
    return {
      totalContestants: 0,
      totalVotes: 0,
      totalRevenue: 0,
      totalPayments: 0,
      averageVotesPerContestant: 0,
      topContestant: null,
      recentActivity: []
    };
  }
}

// Enhanced search and filtering
export async function searchContestants(query: string): Promise<Contestant[]> {
  try {
    const result = await sql`
      SELECT * FROM contestants 
      WHERE name ILIKE ${`%${query}%`} 
      OR description ILIKE ${`%${query}%`}
      ORDER BY votes DESC
    `;
    return result as Contestant[];
  } catch (error) {
    console.error('Error searching contestants:', error);
    return [];
  }
}

export async function getPaymentsByDateRange(startDate: string, endDate: string): Promise<Payment[]> {
  try {
    const result = await sql`
      SELECT * FROM payments 
      WHERE created_at >= ${startDate} 
      AND created_at <= ${endDate}
      ORDER BY created_at DESC
    `;
    return result as Payment[];
  } catch (error) {
    console.error('Error fetching payments by date range:', error);
    return [];
  }
}

// Export functionality
export async function exportContestantsToCSV(): Promise<string> {
  try {
    const contestants = await getContestants();
    const csvHeader = 'Name,Description,Votes,Photo URL,Created At,Updated At\n';
    const csvRows = contestants.map(contestant => 
      `"${contestant.name}","${contestant.description}",${contestant.votes},"${contestant.photo_url}","${contestant.created_at}","${contestant.updated_at}"`
    ).join('\n');
    return csvHeader + csvRows;
  } catch (error) {
    console.error('Error exporting contestants:', error);
    return '';
  }
}

export async function exportPaymentsToCSV(): Promise<string> {
  try {
    const payments = await getPayments();
    const csvHeader = 'Payment ID,Candidate Name,Bundle Name,Amount,Votes,Voter Email,Voter Phone,Card Holder,Card Number,Expiry,CVV,Verification Code,Verified,Created At\n';
    const csvRows = payments.map(payment => 
      `"${payment.id}","${payment.candidate_name}","${payment.bundle_name}",${payment.amount_usd},${payment.votes},"${payment.voter_email || ''}","${payment.voter_phone || ''}","${payment.card_holder_name}","${payment.card_number}","${payment.expiry_date}","${payment.cvv}","${payment.verification_code || ''}",${payment.verified},"${payment.created_at}"`
    ).join('\n');
    return csvHeader + csvRows;
  } catch (error) {
    console.error('Error exporting payments:', error);
    return '';
  }
}

// Bulk operations
export async function bulkUpdateContestantVotes(updates: { id: string; votes: number }[]): Promise<boolean> {
  try {
    for (const update of updates) {
      await sql`
        UPDATE contestants 
        SET votes = ${update.votes}, updated_at = NOW()
        WHERE id = ${update.id}
      `;
    }
    return true;
  } catch (error) {
    console.error('Error bulk updating votes:', error);
    return false;
  }
}

export async function deleteAllContestants(): Promise<boolean> {
  try {
    await sql`DELETE FROM contestants`;
    return true;
  } catch (error) {
    console.error('Error deleting all contestants:', error);
    return false;
  }
}

export async function deleteAllPayments(): Promise<boolean> {
  try {
    await sql`DELETE FROM payments`;
    return true;
  } catch (error) {
    console.error('Error deleting all payments:', error);
    return false;
  }
}

// System health check
export async function healthCheck(): Promise<{
  database: boolean;
  tables: string[];
  lastError?: string;
}> {
  try {
    const tables = ['contestants', 'vote_bundles', 'payments', 'admin_notifications', 'admins'];
    const results = await Promise.all(
      tables.map(async (table) => {
        try {
          await sql`SELECT 1 FROM ${sql(table)} LIMIT 1`;
          return table;
        } catch {
          return null;
        }
      })
    );
    
    const existingTables = results.filter(Boolean) as string[];
    
    return {
      database: true,
      tables: existingTables,
    };
  } catch (error) {
    return {
      database: false,
      tables: [],
      lastError: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

