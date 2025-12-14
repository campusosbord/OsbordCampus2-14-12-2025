import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Calendar, Clock, Video, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { normalizeUrl } from "@/lib/urlUtils";
import { formatDateForSupabase } from "@/hooks/utils/dateUtils";
import { LiveClassEditorOptimized } from "./LiveClassEditorOptimized";
import { useSupabaseLiveClasses } from "@/hooks/supabase/useSupabaseLiveClasses";
import { scrollToElement } from "@/utils/scrollUtils";
import { devLog } from "@/utils/logger";
import type { Course, Module, LiveClass } from "@/contexts/LMSContext";

interface LiveClassesListProps {
  module: Module;
  courseData: Course;
  setCourseData: (data: Course) => void;
  editingLiveClass: string | null;
  setEditingLiveClass: (id: string | null) => void;
}

export const LiveClassesList = ({
  module,
  courseData,
  setCourseData,
  editingLiveClass,
  setEditingLiveClass
}: LiveClassesListProps) => {
  const { updateLiveClass, deleteLiveClass } = useSupabaseLiveClasses();

  const updateLiveClassData = async (moduleId: string, liveClassId: string, updates: Partial<LiveClass>) => {
    devLog.debug('Updating live class', { liveClassId, updates });
    
    // Prepare updates for Supabase format
    const supabaseUpdates: any = {};
    if (updates.title !== undefined) supabaseUpdates.title = updates.title;
    if (updates.description !== undefined) supabaseUpdates.description = updates.description;
    if (updates.scheduledDate !== undefined) supabaseUpdates.scheduled_date = formatDateForSupabase(updates.scheduledDate);
    if (updates.scheduledTime !== undefined) supabaseUpdates.scheduled_time = updates.scheduledTime;
    if (updates.platform !== undefined) supabaseUpdates.platform = updates.platform;
    if (updates.meetingLink !== undefined) supabaseUpdates.meeting_link = updates.meetingLink;
    if (updates.notes !== undefined) supabaseUpdates.notes = updates.notes;
    if (updates.customPlatformName !== undefined) supabaseUpdates.custom_platform_name = updates.customPlatformName;

    // Update in Supabase
    const result = await updateLiveClass(liveClassId, supabaseUpdates);
    if (result.error) {
      devLog.error('Error updating live class in Supabase:', result.error);
      return;
    }

    // Update local state immediately for better UX
    setCourseData({
      ...courseData,
      modules: courseData.modules.map(mod =>
        mod.id === moduleId 
          ? {
              ...mod,
              liveClasses: mod.liveClasses.map(liveClass =>
                liveClass.id === liveClassId ? { ...liveClass, ...updates } : liveClass
              )
            }
          : mod
      )
    });
  };

  const deleteLiveClassData = async (moduleId: string, liveClassId: string) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar esta clase en vivo?')) {
      devLog.debug('Deleting live class', { liveClassId });
      
      // Delete from Supabase
      const result = await deleteLiveClass(liveClassId);
      if (result.error) {
        devLog.error('Error deleting live class from Supabase:', result.error);
        return;
      }

      // Update local state
      setCourseData({
        ...courseData,
        modules: courseData.modules.map(mod =>
          mod.id === moduleId 
            ? {
                ...mod,
                liveClasses: mod.liveClasses.filter(liveClass => liveClass.id !== liveClassId)
              }
            : mod
        )
      });
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'zoom':
        return '🎥';
      case 'google-meet':
        return '📹';
      case 'discord':
        return '🎮';
      default:
        return '💻';
    }
  };

  const getPlatformName = (liveClass: LiveClass) => {
    if (liveClass.platform === 'other') {
      return liveClass.customPlatformName || 'Otro';
    }
    switch (liveClass.platform) {
      case 'zoom':
        return 'Zoom';
      case 'google-meet':
        return 'Google Meet';
      case 'discord':
        return 'Discord';
      default:
        return 'Desconocido';
    }
  };

  // New function to handle opening live class for editing with automatic scroll
  const handleEditLiveClass = (liveClassId: string) => {
    setEditingLiveClass(liveClassId);
    // Add automatic scroll to the live class when opening for editing
    scrollToElement(`live-class-${liveClassId}`, 80);
  };

  // FIXED: Ensure module.liveClasses exists and is an array
  const liveClasses = module.liveClasses || [];
  
  if (liveClasses.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm text-gray-700">Clases en Vivo</h4>
      {liveClasses.map((liveClass) => (
        <Card key={liveClass.id} id={`live-class-${liveClass.id}`} className="p-4 border-purple-200 transition-all duration-200">
          {editingLiveClass === liveClass.id ? (
            <LiveClassEditorOptimized
              liveClass={liveClass}
              onUpdate={(updates) => updateLiveClassData(module.id, liveClass.id, updates)}
              onSave={() => {
                setEditingLiveClass(null);
                scrollToElement(`live-class-${liveClass.id}`);
              }}
              onCancel={() => setEditingLiveClass(null)}
              onDelete={() => {
                deleteLiveClassData(module.id, liveClass.id);
                setEditingLiveClass(null);
              }}
            />
          ) : (
            <div className="space-y-2">
              {/* Mobile-first layout: Stack elements vertically on small screens */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-purple-100 text-purple-700 shrink-0">
                    <Video className="h-3 w-3 mr-1" />
                    Clase en Vivo
                  </Badge>
                  <span className="font-medium text-sm">{liveClass.title}</span>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditLiveClass(liveClass.id)}
                  className="sm:ml-auto shrink-0 self-start sm:self-center"
                >
                  <Edit className="h-4 w-4" />
                </Button>
              </div>
              
              {/* Info details - better spacing for mobile */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-1 shrink-0">
                  <Calendar className="h-3 w-3" />
                  <span className="truncate">{format(liveClass.scheduledDate, "PPP", { locale: es })}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Clock className="h-3 w-3" />
                  <span>{liveClass.scheduledTime}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span>{getPlatformIcon(liveClass.platform)}</span>
                  <span className="truncate">{getPlatformName(liveClass)}</span>
                </div>
              </div>

              {liveClass.description && (
                <p className="text-xs text-gray-600 leading-relaxed">{liveClass.description}</p>
              )}

              {liveClass.meetingLink && (
                <div className="flex items-start mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(normalizeUrl(liveClass.meetingLink), '_blank')}
                    className="text-xs shrink-0"
                  >
                    <ExternalLink className="h-3 w-3 mr-1" />
                    Acceder a la reunión
                  </Button>
                </div>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};
