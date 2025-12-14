
/**
 * Client-side rate limiting for authentication and other sensitive operations
 */

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs?: number;
}

interface AttemptRecord {
  count: number;
  firstAttempt: number;
  lastAttempt: number;
  blocked?: boolean;
  blockUntil?: number;
}

export class RateLimiter {
  private static attempts: Map<string, AttemptRecord> = new Map();

  /**
   * Check if operation is rate limited
   */
  static isLimited(key: string, config: RateLimitConfig): {
    limited: boolean;
    remainingAttempts: number;
    resetTime: number;
    blockUntil?: number;
  } {
    const now = Date.now();
    const { maxAttempts, windowMs, blockDurationMs } = config;
    
    let record = this.attempts.get(key);
    
    // Clean up old records
    if (record && now - record.firstAttempt > windowMs) {
      if (!record.blocked || (record.blockUntil && now > record.blockUntil)) {
        this.attempts.delete(key);
        record = undefined;
      }
    }

    // Check if currently blocked
    if (record?.blocked && record.blockUntil && now < record.blockUntil) {
      return {
        limited: true,
        remainingAttempts: 0,
        resetTime: record.blockUntil,
        blockUntil: record.blockUntil
      };
    }

    // Initialize or update record
    if (!record) {
      record = {
        count: 0,
        firstAttempt: now,
        lastAttempt: now
      };
    }

    const remainingAttempts = Math.max(0, maxAttempts - record.count);
    const resetTime = record.firstAttempt + windowMs;

    return {
      limited: record.count >= maxAttempts,
      remainingAttempts,
      resetTime,
      blockUntil: record.blockUntil
    };
  }

  /**
   * Record an attempt
   */
  static recordAttempt(key: string, config: RateLimitConfig): void {
    const now = Date.now();
    const { maxAttempts, windowMs, blockDurationMs } = config;
    
    let record = this.attempts.get(key) || {
      count: 0,
      firstAttempt: now,
      lastAttempt: now
    };

    // Reset if outside window and not blocked
    if (now - record.firstAttempt > windowMs && !record.blocked) {
      record = {
        count: 1,
        firstAttempt: now,
        lastAttempt: now
      };
    } else {
      record.count++;
      record.lastAttempt = now;
    }

    // Apply blocking if exceeded and block duration is set
    if (record.count >= maxAttempts && blockDurationMs) {
      record.blocked = true;
      record.blockUntil = now + blockDurationMs;
    }

    this.attempts.set(key, record);
  }

  /**
   * Reset attempts for a key
   */
  static reset(key: string): void {
    this.attempts.delete(key);
  }

  /**
   * Clear all rate limit records
   */
  static clear(): void {
    this.attempts.clear();
  }

  /**
   * Get current stats for debugging
   */
  static getStats(): { [key: string]: AttemptRecord } {
    const stats: { [key: string]: AttemptRecord } = {};
    
    for (const [key, record] of this.attempts.entries()) {
      stats[key] = { ...record };
    }
    
    return stats;
  }
}

// Predefined rate limit configurations
export const rateLimitConfigs = {
  // Authentication attempts
  auth: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    blockDurationMs: 30 * 60 * 1000 // 30 minutes block
  },
  
  // Password reset attempts
  passwordReset: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000, // 1 hour
    blockDurationMs: 2 * 60 * 60 * 1000 // 2 hours block
  },
  
  // API calls
  api: {
    maxAttempts: 100,
    windowMs: 60 * 1000 // 1 minute
  },
  
  // File uploads
  upload: {
    maxAttempts: 10,
    windowMs: 60 * 1000 // 1 minute
  }
};

// Utility functions
export const authRateLimit = {
  /**
   * Check if authentication is rate limited
   */
  checkAuth: (identifier: string) => 
    RateLimiter.isLimited(`auth:${identifier}`, rateLimitConfigs.auth),
  
  /**
   * Record authentication attempt
   */
  recordAuth: (identifier: string) => 
    RateLimiter.recordAttempt(`auth:${identifier}`, rateLimitConfigs.auth),
  
  /**
   * Reset authentication attempts (on successful login)
   */
  resetAuth: (identifier: string) => 
    RateLimiter.reset(`auth:${identifier}`),
  
  /**
   * Check password reset rate limit
   */
  checkPasswordReset: (email: string) => 
    RateLimiter.isLimited(`reset:${email}`, rateLimitConfigs.passwordReset),
  
  /**
   * Record password reset attempt
   */
  recordPasswordReset: (email: string) => 
    RateLimiter.recordAttempt(`reset:${email}`, rateLimitConfigs.passwordReset),
  
  /**
   * Reset password reset attempts (on successful reset)
   */
  resetPasswordReset: (email: string) => 
    RateLimiter.reset(`reset:${email}`)
};
