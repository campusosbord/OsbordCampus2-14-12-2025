import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SecurityMonitor } from '@/components/SecurityMonitor';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Shield } from 'lucide-react';

export default function SecurityDashboard() {
  return (
    <ProtectedRoute>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Security Dashboard</h1>
            <p className="text-muted-foreground">
              Monitor and manage security events and system health
            </p>
          </div>
        </div>

        <SecurityMonitor />
      </div>
    </ProtectedRoute>
  );
}