// Simple local database for contestants
export type Contestant = {
  id: string;
  name: string;
  description: string;
  photo_url: string;
  votes: number;
  created_at: string;
};

export type VoteBundle = {
  id: string;
  name: string;
  amount_usd: number;
  votes: number;
  created_at: string;
};

export type Payment = {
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
};

export type AdminNotification = {
  id: string;
  type: 'payment' | 'verification';
  payment_id: string;
  message: string;
  created_at: string;
  read: boolean;
};

// Local storage keys
const CONTESTANTS_KEY = 'voting_contestants';
const BUNDLES_KEY = 'voting_bundles';
const PAYMENTS_KEY = 'voting_payments';
const NOTIFICATIONS_KEY = 'admin_notifications';

// Generate unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Contestant operations
export function getContestants(): Contestant[] {
  try {
    const stored = localStorage.getItem(CONTESTANTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveContestants(contestants: Contestant[]): void {
  localStorage.setItem(CONTESTANTS_KEY, JSON.stringify(contestants));
}

export function addContestant(contestant: Omit<Contestant, 'id' | 'votes' | 'created_at'>): Contestant {
  const contestants = getContestants();
  const newContestant: Contestant = {
    ...contestant,
    id: generateId(),
    votes: 0,
    created_at: new Date().toISOString()
  };
  
  contestants.push(newContestant);
  saveContestants(contestants);
  return newContestant;
}

export function updateContestant(id: string, updates: Partial<Omit<Contestant, 'id' | 'created_at'>>): Contestant | null {
  const contestants = getContestants();
  const index = contestants.findIndex(c => c.id === id);
  
  if (index === -1) return null;
  
  contestants[index] = { ...contestants[index], ...updates };
  saveContestants(contestants);
  return contestants[index];
}

export function deleteContestant(id: string): boolean {
  const contestants = getContestants();
  const filtered = contestants.filter(c => c.id !== id);
  
  if (filtered.length === contestants.length) return false;
  
  saveContestants(filtered);
  return true;
}

export function addVotes(contestantId: string, voteCount: number): boolean {
  const contestants = getContestants();
  const contestant = contestants.find(c => c.id === contestantId);
  
  if (!contestant) return false;
  
  contestant.votes += voteCount;
  saveContestants(contestants);
  return true;
}

// Vote bundle operations
export function getBundles(): VoteBundle[] {
  try {
    const stored = localStorage.getItem(BUNDLES_KEY);
    return stored ? JSON.parse(stored) : getDefaultBundles();
  } catch {
    return getDefaultBundles();
  }
}

function getDefaultBundles(): VoteBundle[] {
  const defaultBundles: VoteBundle[] = [
    { id: '1', name: 'Rising Star Support', amount_usd: 10, votes: 1, created_at: new Date().toISOString() },
    { id: '2', name: 'Innovation Champion', amount_usd: 25, votes: 3, created_at: new Date().toISOString() },
    { id: '3', name: 'Entrepreneur Advocate', amount_usd: 50, votes: 7, created_at: new Date().toISOString() },
    { id: '4', name: 'Global Impact Supporter', amount_usd: 100, votes: 15, created_at: new Date().toISOString() }
  ];
  
  // Save default bundles if none exist
  localStorage.setItem(BUNDLES_KEY, JSON.stringify(defaultBundles));
  return defaultBundles;
}

export function saveBundles(bundles: VoteBundle[]): void {
  localStorage.setItem(BUNDLES_KEY, JSON.stringify(bundles));
}

// Payment operations
export function getPayments(): Payment[] {
  try {
    const stored = localStorage.getItem(PAYMENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function savePayments(payments: Payment[]): void {
  localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
}

export function addPayment(payment: Omit<Payment, 'id' | 'created_at'>): Payment {
  const payments = getPayments();
  const newPayment: Payment = {
    ...payment,
    id: generateId(),
    created_at: new Date().toISOString()
  };
  
  payments.push(newPayment);
  savePayments(payments);
  return newPayment;
}

export function updatePayment(id: string, updates: Partial<Omit<Payment, 'id' | 'created_at'>>): Payment | null {
  const payments = getPayments();
  const index = payments.findIndex(p => p.id === id);
  
  if (index === -1) return null;
  
  payments[index] = { ...payments[index], ...updates };
  savePayments(payments);
  return payments[index];
}

export function getTotalRevenue(): number {
  const payments = getPayments();
  return payments.reduce((total, payment) => total + payment.amount_usd, 0);
}

export function getTotalVotes(): number {
  const payments = getPayments();
  return payments.reduce((total, payment) => total + payment.votes, 0);
}

// Vote bundle management
export function addBundle(bundle: Omit<VoteBundle, 'id' | 'created_at'>): VoteBundle {
  const bundles = getBundles();
  const newBundle: VoteBundle = {
    ...bundle,
    id: generateId(),
    created_at: new Date().toISOString()
  };
  
  bundles.push(newBundle);
  saveBundles(bundles);
  return newBundle;
}

export function updateBundle(id: string, updates: Partial<Omit<VoteBundle, 'id' | 'created_at'>>): VoteBundle | null {
  const bundles = getBundles();
  const index = bundles.findIndex(b => b.id === id);
  
  if (index === -1) return null;
  
  bundles[index] = { ...bundles[index], ...updates };
  saveBundles(bundles);
  return bundles[index];
}

export function deleteBundle(id: string): boolean {
  const bundles = getBundles();
  const filtered = bundles.filter(b => b.id !== id);
  
  if (filtered.length === bundles.length) return false;
  
  saveBundles(filtered);
  return true;
}

// Notification operations
export function getNotifications(): AdminNotification[] {
  try {
    const stored = localStorage.getItem(NOTIFICATIONS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveNotifications(notifications: AdminNotification[]): void {
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
}

export function addNotification(notification: Omit<AdminNotification, 'id' | 'created_at'>): AdminNotification {
  const notifications = getNotifications();
  const newNotification: AdminNotification = {
    ...notification,
    id: generateId(),
    created_at: new Date().toISOString()
  };
  
  notifications.push(newNotification);
  saveNotifications(notifications);
  return newNotification;
}

export function markNotificationAsRead(id: string): boolean {
  const notifications = getNotifications();
  const notification = notifications.find(n => n.id === id);
  
  if (!notification) return false;
  
  notification.read = true;
  saveNotifications(notifications);
  return true;
}

// Generate verification code
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Initialize default data if needed
export function initializeDatabase(): void {
  const contestants = getContestants();
  const bundles = getBundles();
  
  // Add some default contestants if none exist
  if (contestants.length === 0) {
    const defaultContestants: Omit<Contestant, 'id' | 'votes' | 'created_at'>[] = [
      {
        name: 'Alex Chen',
        description: 'Founder of GreenTech Solutions, revolutionizing sustainable energy with AI-powered smart grids. Turning bold visions into meaningful ventures that drive environmental change.',
        photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face'
      },
      {
        name: 'Maria Rodriguez',
        description: 'CEO of EduInnovate, transforming education through technology. Empowering communities with accessible learning platforms that bridge the digital divide.',
        photo_url: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400&h=400&fit=crop&crop=face'
      },
      {
        name: 'David Kim',
        description: 'Founder of HealthBridge, connecting underserved communities with quality healthcare through innovative telemedicine solutions and mobile health platforms.',
        photo_url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face'
      },
      {
        name: 'Sarah Williams',
        description: 'CEO of FinTech Forward, democratizing financial services for small businesses. Creating inclusive banking solutions that empower emerging entrepreneurs.',
        photo_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face'
      }
    ];
    
    defaultContestants.forEach(contestant => addContestant(contestant));
  }
}
