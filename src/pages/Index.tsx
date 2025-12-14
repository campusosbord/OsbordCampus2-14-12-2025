
import { LMSLayout } from "@/components/LMSLayout";
import { DashboardNavigation } from "@/components/DashboardNavigation";
import { StatsSection } from "@/components/dashboard/StatsSection";
import { KPISection } from "@/components/dashboard/KPISection";
import { NotificationSection } from "@/components/dashboard/NotificationSection";
import { CoursesSection } from "@/components/dashboard/CoursesSection";
import { InstructorStudentsSection } from "@/components/dashboard/InstructorStudentsSection";
import { LiveClassesCalendar } from "@/components/dashboard/LiveClassesCalendar";
import { useLMS } from "@/contexts/LMSContext";
import { useSupabaseLMS } from "@/contexts/SupabaseLMSContext";
import { useParallelDataLoader } from "@/hooks/useParallelDataLoader";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const Index = () => {
  const { currentUser } = useLMS();
  const { isInitialLoadComplete, isFullyLoaded } = useSupabaseLMS();
  const { isStatsLoaded } = useParallelDataLoader();

  const LoadingSkeleton = ({ title }: { title: string }) => (
    <Card className="w-full">
      <CardContent className="p-6">
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </CardContent>
    </Card>
  );

  return (
    <LMSLayout title="Dashboard">
      <div className="space-y-6">
        <DashboardNavigation />
        
        {/* Stats load first and fastest - show immediately */}
        <StatsSection />
        
        {/* Show KPI section for admin/instructor when stats are loaded */}
        {(currentUser?.role === 'admin' || currentUser?.role === 'instructor') && (
          <>
            {isStatsLoaded && isInitialLoadComplete ? (
              <KPISection />
            ) : (
              <LoadingSkeleton title="Indicadores de Rendimiento" />
            )}
          </>
        )}
        
        {/* Lightweight components load immediately */}
        <LiveClassesCalendar />
        <NotificationSection />
        
        {/* Heavy sections - show when fully loaded */}
        {currentUser?.role === 'instructor' && (
          <>
            {isFullyLoaded ? (
              <InstructorStudentsSection />
            ) : (
              <LoadingSkeleton title="Mis Estudiantes" />
            )}
          </>
        )}
        
        {currentUser?.role === 'admin' && (
          <>
            {isFullyLoaded ? (
              <CoursesSection />
            ) : (
              <LoadingSkeleton title="Gestión de Cursos" />
            )}
          </>
        )}
      </div>
    </LMSLayout>
  );
};

export default Index;
