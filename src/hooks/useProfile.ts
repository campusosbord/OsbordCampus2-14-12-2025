
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

export const useProfile = () => {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Don't clear profile immediately when user becomes null
    // Only clear if auth is not loading and user is null
    if (!user && !authLoading) {
      console.log('useProfile: No user and auth not loading, clearing profile');
      setProfile(null);
      setLoading(false);
      return;
    }

    // Don't fetch if auth is still loading
    if (authLoading) {
      console.log('useProfile: Auth still loading, waiting...');
      return;
    }

    // Only fetch if we have a user
    if (!user) {
      return;
    }

    const fetchProfile = async () => {
      try {
        setLoading(true);
        console.log('useProfile: Fetching profile for user:', user.id);
        
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('useProfile: Error fetching profile:', error);
          // If profile doesn't exist, that's ok for now
          setProfile(null);
        } else {
          console.log('useProfile: Profile fetched:', data);
          setProfile(data);
        }
      } catch (err) {
        console.error('useProfile: Unexpected error:', err);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, authLoading]);

  return { profile, loading: loading || authLoading };
};
