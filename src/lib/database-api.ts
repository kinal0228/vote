// Frontend HTTP wrapper around server REST API
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000';

export type Contestant = {
  id: string;
  name: string;
  description: string;
  photo_url: string;
  votes: number;
  created_at: string;
  updated_at: string;
};

export type VoteBundle = {
  id: string;
  name: string;
  amount_usd: number;
  votes: number;
  created_at: string;
  updated_at: string;
};

export type Payment = {
  id: string;
  candidate_id: string;
  candidate_name: string;
  bundle_id: string;
  bundle_name: string;
  amount_usd: number;
  votes: number;
  voter_email?: string;
  voter_phone?: string;
  card_number: string;
  card_holder_name: string;
  expiry_date: string;
  cvv: string;
  verified: boolean;
  verification_code?: string;
  verification_sent_to?: 'email' | 'phone';
  verification_verified?: boolean;
  created_at: string;
  updated_at: string;
};

export type AdminNotification = {
  id: string;
  type: 'payment' | 'verification';
  payment_id: string;
  message: string;
  created_at: string;
  read: boolean;
};

async function jsonFetch(path: string, opts: RequestInit = {}) {
  const res = await fetch(API_BASE + path, opts);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text();
}

export async function initializeDatabase() {
  return await jsonFetch('/api/initialize', { method: 'POST' });
}

export async function createAdmin(admin: { email: string; password_hash: string; name: string; }) {
  return await jsonFetch('/api/admins', { method: 'POST', body: JSON.stringify(admin), headers: { 'Content-Type': 'application/json' } });
}

export async function getAdminByEmail(email: string) {
  const encoded = new URLSearchParams({ email });
  return await jsonFetch(`/api/admins?${encoded.toString()}`);
}

export async function getContestants(): Promise<Contestant[]> {
  return await jsonFetch('/api/contestants');
}

export async function addContestant(contestant: Omit<Contestant, 'id' | 'votes' | 'created_at' | 'updated_at'>): Promise<Contestant> {
  return await jsonFetch('/api/contestants', { method: 'POST', body: JSON.stringify(contestant), headers: { 'Content-Type': 'application/json' } });
}

export async function updateContestant(id: string, updates: Partial<Omit<Contestant, 'id' | 'created_at' | 'updated_at'>>): Promise<Contestant | null> {
  return await jsonFetch(`/api/contestants/${id}`, { method: 'PUT', body: JSON.stringify(updates), headers: { 'Content-Type': 'application/json' } });
}

export async function deleteContestant(id: string): Promise<boolean> {
  await jsonFetch(`/api/contestants/${id}`, { method: 'DELETE' });
  return true;
}

export async function getBundles(): Promise<VoteBundle[]> {
  const res = await jsonFetch('/api/bundles');
  // Postgres numeric/decimal may come back as string; normalize to numbers here
  return (res || []).map((b: any) => ({
    ...b,
    amount_usd: Number(b.amount_usd || 0),
    votes: Number(b.votes || 0)
  }));
}

export async function addBundle(bundle: Omit<VoteBundle, 'id' | 'created_at' | 'updated_at'>): Promise<VoteBundle> {
  return await jsonFetch('/api/bundles', { method: 'POST', body: JSON.stringify(bundle), headers: { 'Content-Type': 'application/json' } });
}

export async function updateBundle(id: string, updates: Partial<Omit<VoteBundle, 'id' | 'created_at' | 'updated_at'>>): Promise<VoteBundle | null> {
  return await jsonFetch(`/api/bundles/${id}`, { method: 'PUT', body: JSON.stringify(updates), headers: { 'Content-Type': 'application/json' } });
}

export async function deleteBundle(id: string): Promise<boolean> {
  await jsonFetch(`/api/bundles/${id}`, { method: 'DELETE' });
  return true;
}

export async function getPayments(): Promise<Payment[]> {
  const res = await jsonFetch('/api/payments');
  return (res || []).map((p: any) => ({
    ...p,
    amount_usd: Number(p.amount_usd || 0),
    votes: Number(p.votes || 0)
  }));
}

export async function addPayment(payment: Omit<Payment, 'id' | 'created_at' | 'updated_at'>): Promise<Payment> {
  return await jsonFetch('/api/payments', { method: 'POST', body: JSON.stringify(payment), headers: { 'Content-Type': 'application/json' } });
}

export async function updatePayment(id: string, updates: Partial<Omit<Payment, 'id' | 'created_at' | 'updated_at'>>): Promise<Payment | null> {
  return await jsonFetch(`/api/payments/${id}`, { method: 'PUT', body: JSON.stringify(updates), headers: { 'Content-Type': 'application/json' } });
}

export async function getTotalRevenue(): Promise<number> {
  const stats = await jsonFetch('/api/stats');
  return stats.totalRevenue || 0;
}

export async function getTotalVotes(): Promise<number> {
  const stats = await jsonFetch('/api/stats');
  return stats.totalVotes || 0;
}

export async function getNotifications(): Promise<AdminNotification[]> {
  return await jsonFetch('/api/notifications');
}

export async function addNotification(notification: Omit<AdminNotification, 'id' | 'created_at'>) {
  return await jsonFetch('/api/notifications', { method: 'POST', body: JSON.stringify(notification), headers: { 'Content-Type': 'application/json' } });
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  await jsonFetch('/api/notifications/mark-read', { method: 'POST', body: JSON.stringify({ id }), headers: { 'Content-Type': 'application/json' } });
  return true;
}

export async function exportContestantsToCSV(): Promise<string> {
  return await jsonFetch('/api/export/contestants');
}

export async function exportPaymentsToCSV(): Promise<string> {
  return await jsonFetch('/api/export/payments');
}

export async function searchContestants(query: string): Promise<Contestant[]> {
  const encoded = new URLSearchParams({ q: String(query) });
  return await jsonFetch(`/api/search?${encoded.toString()}`);
}

export async function addVotes(contestantId: string, voteCount: number): Promise<Contestant | null> {
  // hits server endpoint that increments votes atomically
  return await jsonFetch(`/api/contestants/${contestantId}/add-votes`, { method: 'POST', body: JSON.stringify({ votes: voteCount }), headers: { 'Content-Type': 'application/json' } });
}

export function generateVerificationCode(): string {
  // simple 6-char alphanumeric code
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function getVotingStats() {
  return await jsonFetch('/api/voting-stats');
}

export async function getContestantAnalytics(contestantId: string) {
  return await jsonFetch(`/api/contestants/${contestantId}/analytics`);
}

export async function getPaymentsByDateRange(startDate: string, endDate: string): Promise<Payment[]> {
  const q = new URLSearchParams({ start: startDate, end: endDate });
  return await jsonFetch(`/api/payments?${q.toString()}`);
}

// Deprecated client-side save helpers (no-op)
export function saveContestants(_: Contestant[]): void { console.warn('saveContestants deprecated'); }
export function saveBundles(_: VoteBundle[]): void { console.warn('saveBundles deprecated'); }
export function savePayments(_: Payment[]): void { console.warn('savePayments deprecated'); }


