
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Clock, Video, ExternalLink } from "lucide-react";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { normalizeUrl } from "@/lib/urlUtils";
import { useLMS } from "@/contexts/LMSContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import type { LiveClass } from "@/contexts/LMSContext";

export const LiveClassesCalendar = () => {
  const { courses, currentUser } = useLMS();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  if (!currentUser) return null;

  // Get all live classes based on user role
  const getAllLiveClasses = (): (LiveClass & { courseName: string })[] => {
    let relevantCourses = courses;

    // Filter courses based on user role
    if (currentUser.role === 'student') {
      relevantCourses = courses.filter(course => course.students.includes(currentUser.id));
    } else if (currentUser.role === 'instructor') {
      relevantCourses = courses.filter(course => course.instructor === currentUser.id);
    }
    // Admin sees all courses

    const allLiveClasses: (LiveClass & { courseName: string })[] = [];
    
    relevantCourses.forEach(course => {
      course.modules.forEach(module => {
        if (module.liveClasses) {
          module.liveClasses.forEach(liveClass => {
            allLiveClasses.push({
              ...liveClass,
              courseName: course.title
            });
          });
        }
      });
    });

    return allLiveClasses.sort((a, b) => 
      new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()
    );
  };

  const liveClasses = getAllLiveClasses();
  
  // Get live classes for selected date
  const selectedDateClasses = selectedDate 
    ? liveClasses.filter(lc => isSameDay(new Date(lc.scheduledDate), selectedDate))
    : [];

  // Get dates that have live classes for calendar highlighting
  const datesWithClasses = liveClasses.map(lc => new Date(lc.scheduledDate));

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'zoom': return '🎥';
      case 'google-meet': return '📹';
      case 'discord': return '🎮';
      default: return '💻';
    }
  };

  const getPlatformName = (liveClass: LiveClass) => {
    if (liveClass.platform === 'other') {
      return liveClass.customPlatformName || 'Otro';
    }
    switch (liveClass.platform) {
      case 'zoom': return 'Zoom';
      case 'google-meet': return 'Google Meet';
      case 'discord': return 'Discord';
      default: return 'Desconocido';
    }
  };

  const handleCourseClick = (courseId: string) => {
    navigate(`/courses/${courseId}/view`);
  };

  if (liveClasses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Clases en Vivo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 text-center py-8">
            No hay clases en vivo programadas
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarIcon className="h-5 w-5" />
          Clases en Vivo ({liveClasses.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calendar */}
          <div>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
              modifiers={{
                hasClass: datesWithClasses
              }}
              modifiersStyles={{
                hasClass: { 
                  backgroundColor: '#e0e7ff', 
                  color: '#3730a3',
                  fontWeight: 'bold'
                }
              }}
            />
          </div>

          {/* Classes for selected date */}
          <div className="space-y-4">
            {selectedDate && (
              <div>
                <h4 className="font-medium mb-3">
                  {format(selectedDate, "EEEE, d 'de' MMMM", { locale: es })}
                </h4>
                
                {selectedDateClasses.length === 0 ? (
                  <p className="text-sm text-gray-500">No hay clases programadas para este día</p>
                ) : (
                  <div className="space-y-3">
                    {selectedDateClasses.map((liveClass) => (
                      <Card key={liveClass.id} className="p-4 border-purple-200 bg-purple-50">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h5 className="font-medium text-sm">{liveClass.title}</h5>
                              <p className="text-xs text-gray-600">{liveClass.courseName}</p>
                            </div>
                            <Badge variant="secondary" className="bg-purple-100 text-purple-700">
                              <Video className="h-3 w-3 mr-1" />
                              En Vivo
                            </Badge>
                          </div>
                          
                          <div className="flex items-center gap-4 text-xs text-gray-600">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {liveClass.scheduledTime}
                            </div>
                            <div className="flex items-center gap-1">
                              <span>{getPlatformIcon(liveClass.platform)}</span>
                              {getPlatformName(liveClass)}
                            </div>
                          </div>

                          {liveClass.description && (
                            <p className="text-xs text-gray-600">{liveClass.description}</p>
                          )}

                          <div className="flex gap-2 pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCourseClick(liveClass.courseId)}
                              className="text-xs"
                            >
                              Ver Curso
                            </Button>
                            {liveClass.meetingLink && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => window.open(normalizeUrl(liveClass.meetingLink), '_blank')}
                                className="text-xs"
                              >
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Unirse
                              </Button>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
