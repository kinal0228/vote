// Security utilities and validation functions
import { sanitizeInput } from './auth';

// Input validation patterns
export const ValidationPatterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[\+]?[1-9][\d]{0,15}$/,
  cardNumber: /^[0-9\s]{13,19}$/,
  expiryDate: /^(0[1-9]|1[0-2])\/([0-9]{2})$/,
  cvv: /^[0-9]{3,4}$/,
  name: /^[a-zA-Z\s]{2,50}$/,
  url: /^https?:\/\/.+/,
  alphanumeric: /^[a-zA-Z0-9\s]+$/,
  currency: /^\d+(\.\d{1,2})?$/
};

// XSS prevention
export function sanitizeHtml(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

// SQL injection prevention (basic)
export function sanitizeSql(input: string): string {
  return input
    .replace(/['"\\]/g, '')
    .replace(/;/g, '')
    .replace(/--/g, '')
    .replace(/\/\*/g, '')
    .replace(/\*\//g, '');
}

// CSRF token generation
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Rate limiting (client-side)
class RateLimiter {
  private attempts: Map<string, { count: number; resetTime: number }> = new Map();
  private readonly maxAttempts: number;
  private readonly windowMs: number;

  constructor(maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const attempt = this.attempts.get(key);

    if (!attempt || now > attempt.resetTime) {
      this.attempts.set(key, { count: 1, resetTime: now + this.windowMs });
      return true;
    }

    if (attempt.count >= this.maxAttempts) {
      return false;
    }

    attempt.count++;
    return true;
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }
}

export const rateLimiter = new RateLimiter();

// File upload security
export function validateFileUpload(file: File): {
  isValid: boolean;
  error?: string;
} {
  const maxSize = 5 * 1024 * 1024; // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];

  // Check file size
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'File size must be less than 5MB'
    };
  }

  // Check MIME type
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: 'File type not allowed. Please upload JPEG, PNG, or WebP images only.'
    };
  }

  // Check file extension
  const fileName = file.name.toLowerCase();
  const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
  if (!hasValidExtension) {
    return {
      isValid: false,
      error: 'Invalid file extension. Please use .jpg, .jpeg, .png, or .webp files.'
    };
  }

  // Check for suspicious file names
  if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return {
      isValid: false,
      error: 'Invalid file name. Please use a simple file name without special characters.'
    };
  }

  return { isValid: true };
}

// Payment data validation
export function validatePaymentData(data: {
  cardNumber: string;
  cardHolderName: string;
  expiryDate: string;
  cvv: string;
  amount: number;
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Card number validation
  const cleanCardNumber = data.cardNumber.replace(/\s/g, '');
  if (!ValidationPatterns.cardNumber.test(data.cardNumber)) {
    errors.push('Invalid card number format');
  } else if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
    errors.push('Card number must be between 13 and 19 digits');
  }

  // Card holder name validation
  if (!ValidationPatterns.name.test(data.cardHolderName)) {
    errors.push('Card holder name must be 2-50 characters and contain only letters and spaces');
  }

  // Expiry date validation
  if (!ValidationPatterns.expiryDate.test(data.expiryDate)) {
    errors.push('Invalid expiry date format (MM/YY)');
  } else {
    const [month, year] = data.expiryDate.split('/');
    const expiryDate = new Date(2000 + parseInt(year), parseInt(month) - 1);
    const now = new Date();
    if (expiryDate < now) {
      errors.push('Card has expired');
    }
  }

  // CVV validation
  if (!ValidationPatterns.cvv.test(data.cvv)) {
    errors.push('CVV must be 3 or 4 digits');
  }

  // Amount validation
  if (!ValidationPatterns.currency.test(data.amount.toString()) || data.amount <= 0) {
    errors.push('Invalid amount');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// Contestant data validation
export function validateContestantData(data: {
  name: string;
  description: string;
  photo_url: string;
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Name validation
  if (!data.name || data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  } else if (data.name.length > 100) {
    errors.push('Name must be less than 100 characters');
  }

  // Description validation
  if (!data.description || data.description.trim().length < 10) {
    errors.push('Description must be at least 10 characters long');
  } else if (data.description.length > 1000) {
    errors.push('Description must be less than 1000 characters');
  }

  // Photo URL validation
  if (!data.photo_url) {
    errors.push('Photo URL is required');
  } else if (!ValidationPatterns.url.test(data.photo_url)) {
    errors.push('Invalid photo URL format');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// Bundle data validation
export function validateBundleData(data: {
  name: string;
  amount_usd: number;
  votes: number;
}): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Name validation
  if (!data.name || data.name.trim().length < 2) {
    errors.push('Bundle name must be at least 2 characters long');
  } else if (data.name.length > 100) {
    errors.push('Bundle name must be less than 100 characters');
  }

  // Amount validation
  if (!ValidationPatterns.currency.test(data.amount_usd.toString()) || data.amount_usd <= 0) {
    errors.push('Amount must be a positive number');
  } else if (data.amount_usd > 10000) {
    errors.push('Amount cannot exceed $10,000');
  }

  // Votes validation
  if (!Number.isInteger(data.votes) || data.votes <= 0) {
    errors.push('Votes must be a positive integer');
  } else if (data.votes > 1000) {
    errors.push('Votes cannot exceed 1000');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

// Content Security Policy helpers
export function getCSPNonce(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Session security
export function validateSession(sessionData: any): boolean {
  if (!sessionData || typeof sessionData !== 'object') {
    return false;
  }

  const requiredFields = ['adminId', 'email', 'name', 'loggedIn', 'timestamp'];
  for (const field of requiredFields) {
    if (!(field in sessionData)) {
      return false;
    }
  }

  // Check if session is expired (24 hours)
  const sessionAge = Date.now() - sessionData.timestamp;
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  if (sessionAge > maxAge) {
    return false;
  }

  return true;
}

// Audit logging
export function logSecurityEvent(event: {
  type: 'login' | 'logout' | 'payment' | 'upload' | 'error' | 'access';
  userId?: string;
  details: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    type: event.type,
    userId: event.userId || 'anonymous',
    details: sanitizeInput(event.details),
    severity: event.severity,
    userAgent: navigator.userAgent,
    url: window.location.href
  };

  // In production, this would be sent to a logging service
  console.log('Security Event:', logEntry);
  
  // Store in localStorage for demo purposes
  const logs = JSON.parse(localStorage.getItem('security_logs') || '[]');
  logs.push(logEntry);
  
  // Keep only last 100 logs
  if (logs.length > 100) {
    logs.splice(0, logs.length - 100);
  }
  
  localStorage.setItem('security_logs', JSON.stringify(logs));
}

// Data encryption (basic)
export function encryptSensitiveData(data: string): string {
  // In production, use proper encryption
  return btoa(data);
}

export function decryptSensitiveData(encryptedData: string): string {
  // In production, use proper decryption
  try {
    return atob(encryptedData);
  } catch {
    return '';
  }
}

// Input sanitization for all user inputs
export function sanitizeUserInput(input: any): any {
  if (typeof input === 'string') {
    return sanitizeInput(input);
  }
  
  if (Array.isArray(input)) {
    return input.map(item => sanitizeUserInput(item));
  }
  
  if (input && typeof input === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeUserInput(value);
    }
    return sanitized;
  }
  
  return input;
}



