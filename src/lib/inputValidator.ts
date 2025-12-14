/**
 * Input validation utilities for security
 */

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitized?: string;
}

export class InputValidator {
  // Email validation with security considerations
  static validateEmail(email: string): ValidationResult {
    const errors: string[] = [];
    let isValid = true;

    if (!email || typeof email !== 'string') {
      return { isValid: false, errors: ['Email is required'] };
    }

    // Basic format validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      errors.push('Invalid email format');
      isValid = false;
    }

    // Length validation
    if (email.length > 254) {
      errors.push('Email is too long');
      isValid = false;
    }

    // Check for dangerous characters
    const dangerousChars = /[<>'"&]/;
    if (dangerousChars.test(email)) {
      errors.push('Email contains invalid characters');
      isValid = false;
    }

    return { isValid, errors, sanitized: email.toLowerCase().trim() };
  }

  // Password validation with security requirements
  static validatePassword(password: string): ValidationResult {
    const errors: string[] = [];
    let isValid = true;

    if (!password || typeof password !== 'string') {
      return { isValid: false, errors: ['Password is required'] };
    }

    // Length requirements
    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
      isValid = false;
    }

    if (password.length > 128) {
      errors.push('Password is too long');
      isValid = false;
    }

    // Complexity requirements
    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
      isValid = false;
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
      isValid = false;
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password must contain at least one number');
      isValid = false;
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors.push('Password must contain at least one special character');
      isValid = false;
    }

    // Common password checks
    const commonPasswords = [
      'password', '123456', '123456789', 'qwerty', 'abc123',
      'password123', 'admin', 'letmein', 'welcome', 'monkey'
    ];

    if (commonPasswords.includes(password.toLowerCase())) {
      errors.push('Password is too common');
      isValid = false;
    }

    return { isValid, errors };
  }

  // General text input validation
  static validateText(text: string, options: {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    allowHtml?: boolean;
    fieldName?: string;
  } = {}): ValidationResult {
    const { 
      required = false, 
      minLength = 0, 
      maxLength = 1000, 
      allowHtml = false,
      fieldName = 'Field'
    } = options;
    
    const errors: string[] = [];
    let isValid = true;

    // Required check
    if (required && (!text || text.trim().length === 0)) {
      return { isValid: false, errors: [`${fieldName} is required`] };
    }

    // If empty and not required, return valid
    if (!text) {
      return { isValid: true, errors: [] };
    }

    // Type check
    if (typeof text !== 'string') {
      return { isValid: false, errors: [`${fieldName} must be text`] };
    }

    // Length validation
    if (text.length < minLength) {
      errors.push(`${fieldName} must be at least ${minLength} characters long`);
      isValid = false;
    }

    if (text.length > maxLength) {
      errors.push(`${fieldName} must not exceed ${maxLength} characters`);
      isValid = false;
    }

    // HTML validation
    if (!allowHtml) {
      const htmlRegex = /<[^>]*>/;
      if (htmlRegex.test(text)) {
        errors.push(`${fieldName} cannot contain HTML tags`);
        isValid = false;
      }
    }

    // Script injection prevention
    const scriptRegex = /<script|javascript:|onload=|onerror=|onclick=/i;
    if (scriptRegex.test(text)) {
      errors.push(`${fieldName} contains potentially dangerous content`);
      isValid = false;
    }

    // SQL injection basic prevention
    const sqlRegex = /('|(union|select|insert|update|delete|drop|create|alter|exec|execute)\s)/i;
    if (sqlRegex.test(text)) {
      errors.push(`${fieldName} contains potentially harmful content`);
      isValid = false;
    }

    return { isValid, errors, sanitized: text.trim() };
  }

  // URL validation
  static validateUrl(url: string, options: {
    required?: boolean;
    allowedProtocols?: string[];
    fieldName?: string;
  } = {}): ValidationResult {
    const { 
      required = false, 
      allowedProtocols = ['http', 'https'],
      fieldName = 'URL'
    } = options;
    
    const errors: string[] = [];
    let isValid = true;

    if (required && !url) {
      return { isValid: false, errors: [`${fieldName} is required`] };
    }

    if (!url) {
      return { isValid: true, errors: [] };
    }

    try {
      const urlObj = new URL(url);
      
      if (!allowedProtocols.includes(urlObj.protocol.slice(0, -1))) {
        errors.push(`${fieldName} must use one of these protocols: ${allowedProtocols.join(', ')}`);
        isValid = false;
      }

      // Check for dangerous protocols
      const dangerousProtocols = ['javascript', 'data', 'vbscript'];
      if (dangerousProtocols.includes(urlObj.protocol.slice(0, -1))) {
        errors.push(`${fieldName} contains potentially dangerous protocol`);
        isValid = false;
      }

    } catch {
      errors.push(`${fieldName} is not a valid URL`);
      isValid = false;
    }

    return { isValid, errors, sanitized: url.trim() };
  }

  // UUID validation
  static validateUuid(uuid: string, required: boolean = false): ValidationResult {
    if (!required && !uuid) {
      return { isValid: true, errors: [] };
    }

    if (required && !uuid) {
      return { isValid: false, errors: ['UUID is required'] };
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    
    if (!uuidRegex.test(uuid)) {
      return { isValid: false, errors: ['Invalid UUID format'] };
    }

    return { isValid: true, errors: [] };
  }

  // Sanitize HTML content
  static sanitizeHtml(html: string): string {
    // This is a basic sanitizer - the project already has DOMPurify for comprehensive sanitization
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  }

  // Validate and sanitize all form data
  static validateFormData(data: Record<string, any>, schema: Record<string, any>): {
    isValid: boolean;
    errors: Record<string, string[]>;
    sanitizedData: Record<string, any>;
  } {
    const errors: Record<string, string[]> = {};
    const sanitizedData: Record<string, any> = {};
    let isValid = true;

    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];
      let result: ValidationResult;

      switch (rules.type) {
        case 'email':
          result = this.validateEmail(value);
          break;
        case 'password':
          result = this.validatePassword(value);
          break;
        case 'text':
          result = this.validateText(value, { ...rules, fieldName: rules.label || field });
          break;
        case 'url':
          result = this.validateUrl(value, { ...rules, fieldName: rules.label || field });
          break;
        case 'uuid':
          result = this.validateUuid(value, rules.required);
          break;
        default:
          result = { isValid: true, errors: [] };
      }

      if (!result.isValid) {
        errors[field] = result.errors;
        isValid = false;
      }

      sanitizedData[field] = result.sanitized || value;
    }

    return { isValid, errors, sanitizedData };
  }
}