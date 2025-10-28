// Authentication utilities with proper password hashing
import bcrypt from 'bcryptjs';
import { createAdmin, getAdminByEmail } from './database-api';

// Password hashing configuration
const SALT_ROUNDS = 12;

// Hash a password
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, SALT_ROUNDS);
}

// Verify a password against its hash
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

// Create a new admin with hashed password
export async function createAdminWithHashedPassword(adminData: {
  email: string;
  password: string;
  name: string;
}): Promise<{ success: boolean; admin?: any; error?: string }> {
  try {
    // Check if admin already exists
    const existingAdmin = await getAdminByEmail(adminData.email);
    if (existingAdmin) {
      return {
        success: false,
        error: 'An admin with this email already exists'
      };
    }

    // Hash the password
    const hashedPassword = await hashPassword(adminData.password);

    // Create admin with hashed password
    const admin = await createAdmin({
      email: adminData.email,
      password_hash: hashedPassword,
      name: adminData.name
    });

    return {
      success: true,
      admin
    };
  } catch (error) {
    console.error('Error creating admin:', error);
    return {
      success: false,
      error: typeof error === 'string' ? error : ((error as any)?.message || 'Failed to create admin account')
    };
  }
}

// Authenticate admin login
export async function authenticateAdmin(email: string, password: string): Promise<{
  success: boolean;
  admin?: any;
  error?: string;
}> {
  try {
    // Get admin from database
    const admin = await getAdminByEmail(email);
    if (!admin) {
      return {
        success: false,
        error: 'Invalid email or password'
      };
    }

    // Verify password
    const isValidPassword = await verifyPassword(password, admin.password_hash);
    if (!isValidPassword) {
      return {
        success: false,
        error: 'Invalid email or password'
      };
    }

    return {
      success: true,
      admin
    };
  } catch (error) {
    console.error('Error authenticating admin:', error);
    return {
      success: false,
      error: 'Authentication failed'
    };
  }
}

// Generate a secure session token
export function generateSessionToken(): string {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2);
  return btoa(`${timestamp}-${random}`).replace(/[^a-zA-Z0-9]/g, '');
}

// Validate session token
export function validateSessionToken(token: string): boolean {
  try {
    const decoded = atob(token);
    const [timestamp] = decoded.split('-');
    const tokenTime = parseInt(timestamp);
    const now = Date.now();
    
    // Token expires after 24 hours
    const maxAge = 24 * 60 * 60 * 1000;
    return (now - tokenTime) < maxAge;
  } catch {
    return false;
  }
}

// Create admin session
export function createAdminSession(admin: any): string {
  const token = generateSessionToken();
  const sessionData = {
    adminId: admin.id,
    email: admin.email,
    name: admin.name,
    token,
    loggedIn: true,
    timestamp: Date.now()
  };
  
  localStorage.setItem('admin_session', JSON.stringify(sessionData));
  return token;
}

// Get current admin session
export function getCurrentAdminSession(): any | null {
  try {
    const sessionData = localStorage.getItem('admin_session');
    if (!sessionData) return null;
    
    const session = JSON.parse(sessionData);
    
    // Validate session token
    if (!validateSessionToken(session.token)) {
      localStorage.removeItem('admin_session');
      return null;
    }
    
    return session;
  } catch {
    localStorage.removeItem('admin_session');
    return null;
  }
}

// Clear admin session
export function clearAdminSession(): void {
  localStorage.removeItem('admin_session');
}

// Check if admin is logged in
export function isAdminLoggedIn(): boolean {
  const session = getCurrentAdminSession();
  return session && session.loggedIn === true;
}

// Require authentication for protected routes
export function requireAuth(): boolean {
  if (!isAdminLoggedIn()) {
    window.location.href = '/admin/login';
    return false;
  }
  return true;
}

// Password strength validation
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  score: number;
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;

  if (password.length < 8) {
    feedback.push('Password must be at least 8 characters long');
  } else {
    score += 1;
  }

  if (!/[a-z]/.test(password)) {
    feedback.push('Password must contain at least one lowercase letter');
  } else {
    score += 1;
  }

  if (!/[A-Z]/.test(password)) {
    feedback.push('Password must contain at least one uppercase letter');
  } else {
    score += 1;
  }

  if (!/\d/.test(password)) {
    feedback.push('Password must contain at least one number');
  } else {
    score += 1;
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    feedback.push('Password must contain at least one special character');
  } else {
    score += 1;
  }

  return {
    isValid: score >= 4,
    score,
    feedback
  };
}

// Email validation
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Input sanitization
export function sanitizeInput(input: string): string {
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 255); // Limit length
}



