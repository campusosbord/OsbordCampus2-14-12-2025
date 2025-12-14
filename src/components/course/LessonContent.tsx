import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import type { Lesson } from "@/contexts/LMSContext";
import { devLog } from "@/utils/logger";
import { shouldAllowLessonCompletion, getReadOnlyMessage } from "@/utils/courseInteractionUtils";
import { createSafeHtml } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";
import Prism from "prismjs";
import "prismjs/themes/prism.css";

interface LessonContentProps {
  lesson: Lesson;
  isCompleted: boolean;
  onMarkComplete: () => void;
  onPrevious: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
  isCourseCompleted?: boolean;
}

export const LessonContent = ({
  lesson,
  isCompleted,
  onMarkComplete,
  onPrevious,
  onNext,
  canGoPrevious,
  canGoNext,
  isCourseCompleted = false
}: LessonContentProps) => {
  const [isMarking, setIsMarking] = useState(false);

  const handleMarkComplete = async () => {
    devLog.debug('User clicked mark complete for lesson', {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      currentlyCompleted: isCompleted
    });
    
    if (isCompleted) {
      devLog.debug('Lesson already marked as completed, skipping');
      return;
    }
    
    setIsMarking(true);
    
    try {
      await onMarkComplete();
      devLog.success('Lesson marked complete successfully from UI');
    } catch (error) {
      devLog.error('Error marking lesson complete from UI', error);
    } finally {
      setIsMarking(false);
    }
  };

  // Highlight code blocks when text content changes
  useEffect(() => {
    if (lesson.type === 'text') {
      Prism.highlightAll();
    }
  }, [lesson.type, lesson.content]);

  const getYouTubeEmbedUrl = (url: string) => {
    console.log('🎥 Processing video URL:', url);
    
    // Handle different YouTube URL formats
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    
    if (match && match[2].length === 11) {
      const embedUrl = `https://www.youtube.com/embed/${match[2]}?rel=0&modestbranding=1&showinfo=0`;
      console.log('✅ YouTube URL converted to embed:', embedUrl);
      return embedUrl;
    }
    
    // If it's already an embed URL, add parameters
    if (url.includes('youtube.com/embed/')) {
      const separator = url.includes('?') ? '&' : '?';
      const embedUrl = `${url}${separator}rel=0&modestbranding=1&showinfo=0`;
      console.log('✅ YouTube embed URL enhanced:', embedUrl);
      return embedUrl;
    }
    
    console.log('⚠️ URL not recognized as YouTube, using original:', url);
    return url;
  };

  return (
    <Card id="lesson-content" className="constrain-width w-full max-w-full overflow-hidden">
      <CardHeader className="p-3 md:p-6 w-full max-w-full overflow-hidden">
        <div className="flex flex-col gap-3 w-full max-w-full overflow-hidden">
          <div className="min-w-0 w-full max-w-full overflow-hidden">
            <CardTitle className="responsive-subtitle break-anywhere w-full max-w-full overflow-hidden">{lesson.title}</CardTitle>
            <p className="text-muted-foreground mt-1 responsive-body break-anywhere w-full max-w-full overflow-hidden">{lesson.description}</p>
            <div className="flex gap-2 mt-2 flex-wrap">
              <Badge variant="outline" className="text-xs">{lesson.type}</Badge>
              <Badge variant="secondary" className="gap-1 text-xs">
                <Clock className="h-3 w-3" />
                {lesson.duration}
              </Badge>
              {isCompleted && (
                <Badge variant="default" className="gap-1 text-xs bg-green-600">
                  <CheckCircle className="h-3 w-3" />
                  Completada
                </Badge>
              )}
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
            {!isCompleted && shouldAllowLessonCompletion(isCourseCompleted) && (
              <Button 
                onClick={handleMarkComplete}
                disabled={isMarking}
                size="sm"
                className="mobile-full"
              >
                {isMarking ? (
                  <>
                    <Loader2 className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2 animate-spin" />
                    <span className="text-xs md:text-sm">Guardando...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-3 w-3 md:h-4 md:w-4 mr-1 md:mr-2" />
                    <span className="text-xs md:text-sm">Marcar como Completada</span>
                  </>
                )}
              </Button>
            )}
            {isCourseCompleted && (
              <div className="mobile-full">
                <div className="bg-blue-100 text-blue-800 px-3 py-2 rounded text-xs md:text-sm mobile-center">
                  Curso completado - Solo lectura
                </div>
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 w-full max-w-full overflow-hidden">
        {lesson.type === 'text' && (
          <div className="prose max-w-none responsive-body constrain-width w-full max-w-full overflow-hidden">
            <div 
              className="rich-text-content break-anywhere w-full max-w-full overflow-hidden"
              style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
              dangerouslySetInnerHTML={createSafeHtml(lesson.content || '<p>No hay contenido disponible.</p>')}
            />
          </div>
        )}
        
        {lesson.type === 'video' && lesson.videoUrl && (
          <div className="aspect-video constrain-width w-full max-w-full overflow-hidden">
            <iframe
              src={getYouTubeEmbedUrl(lesson.videoUrl)}
              className="w-full h-full rounded-lg max-w-full"
              allowFullScreen
              title={lesson.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            />
          </div>
        )}
        
        {lesson.type === 'image' && lesson.imageUrl && (
          <div className="text-center constrain-width w-full max-w-full overflow-hidden">
            <img
              src={lesson.imageUrl}
              alt={lesson.title}
              className="max-w-full h-auto rounded-lg mx-auto w-full"
              style={{ maxWidth: '100%', height: 'auto' }}
            />
          </div>
        )}

        <div className="mobile-stack justify-between mt-4 md:mt-6 gap-3">
          <Button
            variant="outline"
            disabled={!canGoPrevious}
            onClick={onPrevious}
            size="sm"
            className="mobile-full text-xs md:text-sm"
          >
            Lección Anterior
          </Button>

          <Button
            disabled={!canGoNext}
            onClick={onNext}
            size="sm"
            className="mobile-full text-xs md:text-sm"
          >
            Siguiente Lección
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
