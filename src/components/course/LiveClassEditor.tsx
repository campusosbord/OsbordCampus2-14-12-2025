
import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TimePicker } from "@/components/ui/time-picker";
import { CalendarIcon, Save, X, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { LiveClass } from "@/contexts/LMSContext";

interface LiveClassEditorProps {
  liveClass: LiveClass;
  onUpdate: (updates: Partial<LiveClass>) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete: () => void;
}

export const LiveClassEditor = ({
  liveClass,
  onUpdate,
  onSave,
  onCancel,
  onDelete
}: LiveClassEditorProps) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      onUpdate({ scheduledDate: date });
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

  // Helper function to check if date is before today (ignoring time)
  const isDateBeforeToday = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to midnight
    const compareDate = new Date(date);
    compareDate.setHours(0, 0, 0, 0); // Reset time to midnight
    return compareDate < today; // Only disable dates before today
  };

  return (
    <Card className="border-purple-200 bg-purple-50">
      <CardHeader className="pb-3 sm:pb-4">
        <div className="flex flex-col space-y-3 sm:space-y-4">
          <h4 className="font-medium text-purple-800 text-sm sm:text-base">Editar Clase en Vivo</h4>
          <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
            <Button size="sm" onClick={onSave} className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto text-sm">
              <Save className="h-4 w-4 mr-2" />
              Guardar
            </Button>
            <Button size="sm" variant="outline" onClick={onCancel} className="w-full sm:w-auto text-sm">
              <X className="h-4 w-4 mr-2" />
              Cancelar
            </Button>
            <Button 
              size="sm" 
              variant={showDeleteConfirm ? "destructive" : "outline"}
              onClick={handleDelete}
              className="w-full sm:w-auto text-sm"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {showDeleteConfirm ? 'Confirmar' : 'Eliminar'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium block">Título</label>
            <Input
              value={liveClass.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium block">Hora</label>
            <TimePicker
              value={liveClass.scheduledTime}
              onChange={(time) => onUpdate({ scheduledTime: time })}
              placeholder="Seleccionar hora"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium block">Plataforma</label>
            <Select
              value={liveClass.platform}
              onValueChange={(value: 'zoom' | 'google-meet' | 'discord' | 'other') => 
                onUpdate({ platform: value, customPlatformName: value === 'other' ? liveClass.customPlatformName : undefined })
              }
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
              value={liveClass.customPlatformName || ''}
              onChange={(e) => onUpdate({ customPlatformName: e.target.value })}
              placeholder="Nombre de la plataforma personalizada"
              className="text-sm"
            />
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium block">Link de la reunión</label>
          <Input
            value={liveClass.meetingLink}
            onChange={(e) => onUpdate({ meetingLink: e.target.value })}
            placeholder="https://..."
            type="url"
            className="text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium block">Descripción</label>
          <Textarea
            value={liveClass.description}
            onChange={(e) => onUpdate({ description: e.target.value })}
            placeholder="Descripción de la clase"
            rows={3}
            className="text-sm resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium block">Notas adicionales</label>
          <Textarea
            value={liveClass.notes || ''}
            onChange={(e) => onUpdate({ notes: e.target.value })}
            placeholder="ID de la sala, contraseña, u otros comentarios..."
            rows={2}
            className="text-sm resize-none"
          />
        </div>
      </CardContent>
    </Card>
  );
};
