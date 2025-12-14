/**
 * Secure storage utility with encryption for sensitive data
 */

interface StorageData {
  value: any;
  timestamp: number;
  encrypted?: boolean;
}

// Simple XOR encryption for localStorage (basic protection)
const encryptData = (data: string, key: string): string => {
  let result = '';
  for (let i = 0; i < data.length; i++) {
    result += String.fromCharCode(data.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
};

const decryptData = (encryptedData: string, key: string): string => {
  const data = atob(encryptedData);
  let result = '';
  for (let i = 0; i < data.length; i++) {
    result += String.fromCharCode(data.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
};

// Generate a session-based encryption key
const getEncryptionKey = (): string => {
  const sessionKey = sessionStorage.getItem('__session_key');
  if (sessionKey) return sessionKey;
  
  const newKey = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  sessionStorage.setItem('__session_key', newKey);
  return newKey;
};

export class SecureStorage {
  private static readonly ENCRYPTION_KEY = getEncryptionKey();
  private static readonly MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours

  /**
   * Store data securely with optional encryption
   */
  static setItem(key: string, value: any, encrypt: boolean = false): void {
    try {
      const storageData: StorageData = {
        value,
        timestamp: Date.now(),
        encrypted: encrypt
      };

      let serializedData = JSON.stringify(storageData);
      
      if (encrypt) {
        serializedData = encryptData(serializedData, this.ENCRYPTION_KEY);
        storageData.encrypted = true;
      }

      localStorage.setItem(key, encrypt ? serializedData : JSON.stringify(storageData));
    } catch (error) {
      console.warn('SecureStorage: Failed to store item', { key, error });
    }
  }

  /**
   * Retrieve data securely with automatic decryption
   */
  static getItem<T = any>(key: string): T | null {
    try {
      const storedValue = localStorage.getItem(key);
      if (!storedValue) return null;

      let storageData: StorageData;

      // Try to parse as encrypted data first
      try {
        if (storedValue.includes('{')) {
          // Unencrypted data
          storageData = JSON.parse(storedValue);
        } else {
          // Encrypted data
          const decrypted = decryptData(storedValue, this.ENCRYPTION_KEY);
          storageData = JSON.parse(decrypted);
        }
      } catch {
        // Fallback for legacy data
        return JSON.parse(storedValue);
      }

      // Check if data has expired
      if (storageData.timestamp && (Date.now() - storageData.timestamp > this.MAX_AGE)) {
        this.removeItem(key);
        return null;
      }

      return storageData.value;
    } catch (error) {
      console.warn('SecureStorage: Failed to retrieve item', { key, error });
      return null;
    }
  }

  /**
   * Remove item from storage
   */
  static removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('SecureStorage: Failed to remove item', { key, error });
    }
  }

  /**
   * Clear all stored data
   */
  static clear(): void {
    try {
      localStorage.clear();
      sessionStorage.removeItem('__session_key');
    } catch (error) {
      console.warn('SecureStorage: Failed to clear storage', error);
    }
  }

  /**
   * Get all keys in storage (for debugging)
   */
  static keys(): string[] {
    try {
      return Object.keys(localStorage);
    } catch (error) {
      console.warn('SecureStorage: Failed to get keys', error);
      return [];
    }
  }

  /**
   * Validate storage data integrity
   */
  static validateStorage(): { valid: number; invalid: number; expired: number } {
    const stats = { valid: 0, invalid: 0, expired: 0 };
    
    try {
      const keys = this.keys();
      
      for (const key of keys) {
        try {
          const value = this.getItem(key);
          if (value === null) {
            stats.expired++;
          } else {
            stats.valid++;
          }
        } catch {
          stats.invalid++;
          // Remove invalid entries
          this.removeItem(key);
        }
      }
    } catch (error) {
      console.warn('SecureStorage: Failed to validate storage', error);
    }

    return stats;
  }
}

// Utility functions for common use cases
export const secureStorage = {
  // For sensitive user data
  setUserData: (key: string, data: any) => SecureStorage.setItem(key, data, true),
  getUserData: <T = any>(key: string): T | null => SecureStorage.getItem<T>(key),
  
  // For regular app data
  setAppData: (key: string, data: any) => SecureStorage.setItem(key, data, false),
  getAppData: <T = any>(key: string): T | null => SecureStorage.getItem<T>(key),
  
  // Cleanup utilities
  remove: (key: string) => SecureStorage.removeItem(key),
  clear: () => SecureStorage.clear(),
  validate: () => SecureStorage.validateStorage()
};