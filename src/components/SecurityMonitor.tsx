import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle, Clock, User, Database } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { RateLimiter } from '@/lib/rateLimiter';

interface SecurityEvent {
  id: string;
  event_type: string;
  timestamp: string;
  user_id?: string;
  details: any;
}

interface SecurityStats {
  totalEvents: number;
  criticalEvents: number;
  activeRateLimits: number;
  lastSecurityCheck: string;
}

export const SecurityMonitor = () => {
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [stats, setStats] = useState<SecurityStats>({
    totalEvents: 0,
    criticalEvents: 0,
    activeRateLimits: 0,
    lastSecurityCheck: new Date().toISOString()
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSecurityEvents();
    loadSecurityStats();
    
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      loadSecurityEvents();
      loadSecurityStats();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadSecurityEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .like('key', 'security_log_%')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      const events = data?.map(item => {
        const value = item.value as any;
        return {
          id: item.id,
          event_type: value?.event_type || 'unknown',
          timestamp: value?.timestamp || new Date().toISOString(),
          user_id: value?.user_id,
          details: value
        };
      }) || [];

      setSecurityEvents(events);
    } catch (error) {
      console.error('Error loading security events:', error);
    }
  };

  const loadSecurityStats = () => {
    try {
      const rateLimitStats = RateLimiter.getStats();
      const activeRateLimits = Object.keys(rateLimitStats).length;
      
      setStats(prev => ({
        ...prev,
        activeRateLimits,
        totalEvents: securityEvents.length,
        criticalEvents: securityEvents.filter(e => 
          e.event_type === 'role_change_attempt' || 
          e.event_type === 'failed_auth_attempt'
        ).length,
        lastSecurityCheck: new Date().toISOString()
      }));
    } catch (error) {
      console.error('Error loading security stats:', error);
    }
  };

  const clearRateLimits = () => {
    try {
      RateLimiter.clear();
      toast.success('Rate limits cleared successfully');
      loadSecurityStats();
    } catch (error) {
      console.error('Error clearing rate limits:', error);
      toast.error('Failed to clear rate limits');
    }
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'role_change_attempt':
        return <User className="h-4 w-4" />;
      case 'failed_auth_attempt':
        return <AlertTriangle className="h-4 w-4" />;
      case 'database_access':
        return <Database className="h-4 w-4" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  const getEventSeverity = (eventType: string) => {
    switch (eventType) {
      case 'role_change_attempt':
        return 'destructive';
      case 'failed_auth_attempt':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Monitor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">Loading security data...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Security Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEvents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Critical Events</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.criticalEvents}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Rate Limits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeRateLimits}</div>
            {stats.activeRateLimits > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={clearRateLimits}
                className="mt-2"
              >
                Clear All
              </Button>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Last Check</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm">
              {new Date(stats.lastSecurityCheck).toLocaleTimeString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Events */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Recent Security Events
          </CardTitle>
        </CardHeader>
        <CardContent>
          {securityEvents.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No security events recorded
            </div>
          ) : (
            <div className="space-y-3">
              {securityEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    {getEventIcon(event.event_type)}
                    <div>
                      <div className="font-medium">{event.event_type}</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(event.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getEventSeverity(event.event_type) as any}>
                      {event.event_type.replace('_', ' ')}
                    </Badge>
                    {event.user_id && (
                      <Badge variant="outline">
                        User: {event.user_id.slice(0, 8)}...
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Security Alerts */}
      {stats.criticalEvents > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {stats.criticalEvents} critical security events detected. Please review immediately.
          </AlertDescription>
        </Alert>
      )}

      {stats.activeRateLimits > 5 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            High number of active rate limits detected. Consider reviewing authentication patterns.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};