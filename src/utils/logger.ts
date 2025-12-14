
// Enhanced production-safe logging utility with complete silence in production
const isDevelopment = import.meta.env.DEV;

export const devLog = {
  // Completely silent in production and development
  info: (message: string, data?: any) => {
    // Completely silent
  },
  
  success: (message: string, data?: any) => {
    // Completely silent
  },
  
  warning: (message: string, data?: any) => {
    // Completely silent
  },
  
  error: (message: string, data?: any) => {
    // Only critical errors are shown in development
    if (isDevelopment) {
      console.error(`❌ ${message}`, data || '');
    }
  },
  
  debug: (message: string, data?: any) => {
    // Completely silent
  }
};
