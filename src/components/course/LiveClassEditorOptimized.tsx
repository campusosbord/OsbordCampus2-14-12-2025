
import { useState, useEffect, memo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TimePicker } from "@/components/ui/time-picker";
import { CalendarIcon, Save, X, Trash2, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";
import { useToast } from "@/hooks/use-toast";
import type { LiveClass } from "@/contexts/LMSContext";

interface LiveClassEditorOptimizedProps {
  liveClass: LiveClass;
  onUpdate: (updates: Partial<LiveClass>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

export const LiveClassEditorOptimized = memo(({
  liveClass,
  onUpdate,
  onSave,
  onCancel,
  onDelete
}: LiveClassEditorOptimizedProps) => {
  const { toast } = useToast();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  
  // Local state for immediate UI updates
  const [localTitle, setLocalTitle] = useState(liveClass.title);
  const [localDescription, setLocalDescription] = useState(liveClass.description);
  const [localMeetingLink, setLocalMeetingLink] = useState(liveClass.meetingLink);
  const [localNotes, setLocalNotes] = useState(liveClass.notes || '');
  const [localCustomPlatformName, setLocalCustomPlatformName] = useState(liveClass.customPlatformName || '');

  // Sync with external changes
  useEffect(() => {
    setLocalTitle(liveClass.title);
    setLocalDescription(liveClass.description);
    setLocalMeetingLink(liveClass.meetingLink);
    setLocalNotes(liveClass.notes || '');
    setLocalCustomPlatformName(liveClass.customPlatformName || '');
  }, [liveClass.title, liveClass.description, liveClass.meetingLink, liveClass.notes, liveClass.customPlatformName]);

  // Reduced debounced updates to 3 seconds
  const { debouncedUpdate, updateNow } = useDebounceUpdate({
    delay: 3000, // Reduced from 10 seconds to 3 seconds
    onUpdate: (updates) => {
      if (process.env.NODE_ENV === 'development') {
        console.log('LiveClass debounced update:', updates);
      }
      onUpdate(updates);
    }
  });

  const handleTitleChange = (value: string) => {
    setLocalTitle(value);
    debouncedUpdate({ title: value });
  };

  const handleDescriptionChange = (value: string) => {
    setLocalDescription(value);
    debouncedUpdate({ description: value });
  };

  const handleMeetingLinkChange = (value: string) => {
    setLocalMeetingLink(value);
    debouncedUpdate({ meetingLink: value });
  };

  const handleNotesChange = (value: string) => {
    setLocalNotes(value);
    debouncedUpdate({ notes: value });
  };

  const handleCustomPlatformNameChange = (value: string) => {
    setLocalCustomPlatformName(value);
    debouncedUpdate({ customPlatformName: value });
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      onUpdate({ scheduledDate: date }); // Immediate update for date picker
    }
  };

  const handleTimeChange = (value: string) => {
    onUpdate({ scheduledTime: value }); // Immediate update for time input
  };

  const handlePlatformChange = (value: 'zoom' | 'google-meet' | 'discord' | 'other') => {
    onUpdate({ 
      platform: value, 
      customPlatformName: value === 'other' ? liveClass.customPlatformName : undefined 
    }); // Immediate update for select
  };

  // Helper function to check if date is before today (ignoring time)
  const isDateBeforeToday = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to midnight
    const compareDate = new Date(date);
    compareDate.setHours(0, 0, 0, 0); // Reset time to midnight
    return compareDate < today; // Only disable dates before today
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Force immediate update of all current values
      await updateNow({
        title: localTitle,
        description: localDescription,
        meetingLink: localMeetingLink,
        notes: localNotes,
        customPlatformName: localCustomPlatformName
      });
      
      // Call the parent save handler
      onSave();
      
      // Show success feedback
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
      
      toast({
        title: "Guardado",
        description: "Clase en vivo guardada exitosamente",
      });
    } catch (error) {
      console.error('Error saving live class:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar la clase en vivo",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (showDeleteConfirm) {
      onDelete();
    } else {
      setShowDeleteConfirm(true);
      setTimeout(() => setShowDeleteConfirm(false), 3000);
    }
  };

  return (
    <Card className="border-purple-200 bg-purple-50">
      <CardHeader className="pb-3 sm:pb-4">
        <div className="flex flex-col space-y-3 sm:space-y-4">
          <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <h4 className="font-medium text-purple-800 text-sm sm:text-base">Editar Clase en Vivo</h4>
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
              <Button 
                size="sm" 
                onClick={handleSave} 
                className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto text-sm"
                disabled={isSaving}
              >
                {justSaved ? (
                  <CheckCircle className="h-4 w-4 mr-2 text-green-600" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {isSaving ? 'Guardando...' : justSaved ? 'Guardado' : 'Guardar'}
              </Button>
              <Button size="sm" variant="outline" onClick={onCancel} className="w-full sm:w-auto text-sm">
                <X className="h-4 w-4 mr-2 sm:mr-0" />
                <span className="sm:hidden">Cancelar</span>
              </Button>
              <Button 
                size="sm" 
                variant={showDeleteConfirm ? "destructive" : "outline"}
                onClick={handleDelete}
                className="w-full sm:w-auto text-sm"
              >
                <Trash2 className="h-4 w-4 mr-2 sm:mr-0" />
                {showDeleteConfirm ? 'Confirmar' : 'Eliminar'}
              </Button>
            </div>
          </div>
          {justSaved && (
            <div className="text-xs text-green-600 flex items-center gap-1 mt-2">
              <CheckCircle className="h-3 w-3" />
              Cambios guardados exitosamente
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium block">Título</label>
            <Input
              value={localTitle}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Título de la clase en vivo"
              className="text-sm"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium block">Fecha</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal text-sm",
                    !liveClass.scheduledDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {liveClass.scheduledDate ? format(liveClass.scheduledDate, "PPP") : "Seleccionar fecha"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={liveClass.scheduledDate}
                  onSelect={handleDateSelect}
                  disabled={isDateBeforeToday}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium block">Hora</label>
            <TimePicker
              value={liveClass.scheduledTime}
              onChange={handleTimeChange}
              placeholder="Seleccionar hora"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium block">Plataforma</label>
            <Select
              value={liveClass.platform}
              onValueChange={handlePlatformChange}
            >
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="Seleccionar plataforma" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="zoom">Zoom</SelectItem>
                <SelectItem value="google-meet">Google Meet</SelectItem>
                <SelectItem value="discord">Discord</SelectItem>
                <SelectItem value="other">Otro</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {liveClass.platform === 'other' && (
          <div className="space-y-2">
            <label className="text-sm font-medium block">Nombre de la plataforma</label>
            <Input
              value={localCustomPlatformName}
              onChange={(e) => handleCustomPlatformNameChange(e.target.value)}
              placeholder="Nombre de la plataforma personalizada"
              className="text-sm"
            />
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium block">Link de la reunión</label>
          <Input
            value={localMeetingLink}
            onChange={(e) => handleMeetingLinkChange(e.target.value)}
            placeholder="https://..."
            type="url"
            className="text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium block">Descripción</label>
          <Textarea
            value={localDescription}
            onChange={(e) => handleDescriptionChange(e.target.value)}
            placeholder="Descripción de la clase"
            rows={3}
            className="text-sm resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium block">Notas adicionales</label>
          <Textarea
            value={localNotes}
            onChange={(e) => handleNotesChange(e.target.value)}
            placeholder="ID de la sala, contraseña, u otros comentarios..."
            rows={2}
            className="text-sm resize-none"
          />
        </div>
      </CardContent>
    </Card>
  );
});

LiveClassEditorOptimized.displayName = 'LiveClassEditorOptimized';
