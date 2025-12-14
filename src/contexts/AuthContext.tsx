
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { secureStorage } from '@/lib/secureStorage';
import { authRateLimit } from '@/lib/rateLimiter';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Enhanced security storage cleanup
  const clearDemoDataFromStorage = () => {
    console.log('🧹 Clearing demo data from localStorage due to Supabase session');
    try {
      // Clear demo data
      const demoKeys = [
        'lms_users', 'lms_current_user', 'lms_courses', 'lms_assignments',
        'lms_exam_results', 'lms_notifications', 'lms_course_completions'
      ];
      
      demoKeys.forEach(key => {
        localStorage.removeItem(key);
        secureStorage.remove(key);
      });
      
      // Validate storage integrity
      const stats = secureStorage.validate();
      console.log('✅ Demo data cleared, storage validated:', stats);
    } catch (error) {
      console.warn('⚠️ Error clearing localStorage:', error);
    }
  };

  // Session timeout tracking
  const [lastActivity, setLastActivity] = useState(Date.now());
  const SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours

  const updateActivity = () => {
    setLastActivity(Date.now());
    secureStorage.setUserData('last_activity', Date.now());
  };

  const checkSessionTimeout = () => {
    const now = Date.now();
    const lastSavedActivity = secureStorage.getUserData('last_activity') || lastActivity;
    
    if (now - lastSavedActivity > SESSION_TIMEOUT) {
      console.log('Session expired due to inactivity');
      signOut();
      toast.error('Tu sesión ha expirado por inactividad');
    }
  };

  useEffect(() => {
    let mounted = true;
    
    console.log('=== AuthContext: Initializing auth state ===');
    console.log('🔍 SUPABASE CONNECTION TEST - URL:', 'https://pzljqhgzhbsviskivldx.supabase.co');
    console.log('🔍 SUPABASE CONNECTION TEST - Key starts with:', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...');
    
    // Test basic connectivity first
    const testConnection = async () => {
      try {
        console.log('🔍 Testing Supabase connectivity...');
        const { data, error } = await supabase.from('profiles').select('count').limit(1);
        console.log('✅ Supabase connectivity test result:', { data, error });
      } catch (err) {
        console.error('❌ Supabase connectivity test failed:', err);
      }
    };
    
    testConnection();
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        
        console.log('🔐 Auth state changed:', {
          event,
          userEmail: session?.user?.email || 'no user',
          hasSession: !!session,
          sessionId: session?.access_token ? session.access_token.substring(0, 20) + '...' : 'no token'
        });
        
        setSession(session);
        setUser(session?.user ?? null);
        setError(null);
        
        // Clear demo data when we have a Supabase session
        if (session?.user) {
          clearDemoDataFromStorage();
        }
        
        if (initialized) {
          setLoading(false);
        }
      }
    );

    // THEN get initial session
    const getInitialSession = async () => {
      try {
        console.log('🔐 AuthContext: Getting initial session...');
        
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!mounted) return;
        
        if (error) {
          console.error('❌ Error getting initial session:', error);
          console.error('❌ Error details:', error.message, error.status);
          setError(error.message);
        } else {
          console.log('✅ Initial session retrieved:', {
            hasSession: !!session,
            userEmail: session?.user?.email || 'no session',
            sessionValid: session?.expires_at ? new Date(session.expires_at * 1000) > new Date() : false
          });
          
          setSession(session);
          setUser(session?.user ?? null);
          
          // Clear demo data if we have a session
          if (session?.user) {
            clearDemoDataFromStorage();
          }
        }
      } catch (err) {
        if (!mounted) return;
        console.error('❌ Unexpected error getting session:', err);
        console.error('❌ Network or connectivity issue:', err.message);
        setError('Error de conectividad con el servidor. Verifica tu conexión a internet.');
      } finally {
        if (mounted) {
          setInitialized(true);
          setLoading(false);
          console.log('✅ AuthContext: Initialization complete');
        }
      }
    };

    getInitialSession();

    return () => {
      mounted = false;
      console.log('🔄 AuthContext: Cleaning up auth listener');
      subscription.unsubscribe();
    };
  }, []);

  // Activity monitoring and session timeout
  useEffect(() => {
    if (!user) return;

    // Set up activity tracking
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    const handleActivity = () => {
      updateActivity();
    };

    activityEvents.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Check session timeout every minute
    const timeoutInterval = setInterval(checkSessionTimeout, 60 * 1000);

    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
      clearInterval(timeoutInterval);
    };
  }, [user, lastActivity]);

  const signOut = async () => {
    try {
      console.log('🔐 AuthContext: Signing out user...');
      setLoading(true);
      
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('❌ Error signing out:', error);
        setError(error.message);
      } else {
        console.log('✅ User signed out successfully');
        setUser(null);
        setSession(null);
        setError(null);
        // Clear localStorage on signout
        clearDemoDataFromStorage();
        // Show success toast
        toast.success('Sesión cerrada exitosamente');
      }
    } catch (err) {
      console.error('❌ Unexpected error signing out:', err);
      setError('Error signing out');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      error,
      signOut,
      isAuthenticated: !!user && !!session
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
