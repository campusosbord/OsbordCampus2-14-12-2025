
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Clock, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimePickerProps {
  value: string; // HH:MM format
  onChange: (time: string) => void;
  className?: string;
  placeholder?: string;
}

export const TimePicker = ({ 
  value, 
  onChange, 
  className, 
  placeholder = "Seleccionar hora" 
}: TimePickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value || "");
  const hourScrollRef = useRef<HTMLDivElement>(null);
  const minuteScrollRef = useRef<HTMLDivElement>(null);

  // Parse current value
  const [hours, minutes] = value ? value.split(':') : ['09', '00'];
  
  // Generate hour options (00-23)
  const hourOptions = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return hour;
  });
  
  // Generate minute options (00-59)
  const minuteOptions = Array.from({ length: 60 }, (_, i) => {
    const minute = i.toString().padStart(2, '0');
    return minute;
  });

  // Update input value when prop value changes
  useEffect(() => {
    setInputValue(value || "");
  }, [value]);

  // Scroll to selected time when popover opens
  useEffect(() => {
    if (isOpen && hours && minutes) {
      setTimeout(() => {
        if (hourScrollRef.current) {
          const hourIndex = parseInt(hours);
          const hourElement = hourScrollRef.current.children[hourIndex] as HTMLElement;
          if (hourElement) {
            hourElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
        
        if (minuteScrollRef.current) {
          const minuteIndex = parseInt(minutes);
          const minuteElement = minuteScrollRef.current.children[minuteIndex] as HTMLElement;
          if (minuteElement) {
            minuteElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }, 100);
    }
  }, [isOpen, hours, minutes]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Validate and parse input
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
    if (timeRegex.test(newValue)) {
      onChange(newValue);
    }
  };

  const handleInputBlur = () => {
    // If input is invalid, revert to previous value
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/;
    if (!timeRegex.test(inputValue) && value) {
      setInputValue(value);
    }
  };

  const handleHourSelect = (hour: string) => {
    const newTime = `${hour}:${minutes}`;
    onChange(newTime);
    setInputValue(newTime);
  };

  const handleMinuteSelect = (minute: string) => {
    const newTime = `${hours}:${minute}`;
    onChange(newTime);
    setInputValue(newTime);
  };

  const incrementHour = () => {
    const currentHour = parseInt(hours) || 0;
    const newHour = (currentHour + 1) % 24;
    handleHourSelect(newHour.toString().padStart(2, '0'));
  };

  const decrementHour = () => {
    const currentHour = parseInt(hours) || 0;
    const newHour = currentHour === 0 ? 23 : currentHour - 1;
    handleHourSelect(newHour.toString().padStart(2, '0'));
  };

  const incrementMinute = () => {
    const currentMinute = parseInt(minutes) || 0;
    const newMinute = (currentMinute + 1) % 60;
    handleMinuteSelect(newMinute.toString().padStart(2, '0'));
  };

  const decrementMinute = () => {
    const currentMinute = parseInt(minutes) || 0;
    const newMinute = currentMinute === 0 ? 59 : currentMinute - 1;
    handleMinuteSelect(newMinute.toString().padStart(2, '0'));
  };

  return (
    <div className={cn("relative", className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !value && "text-muted-foreground"
            )}
          >
            <Clock className="mr-2 h-4 w-4" />
            {value ? value : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <div className="p-4">
            <div className="flex items-center space-x-2 mb-4">
              <Input
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                placeholder="HH:MM"
                className="text-center text-lg font-mono"
                maxLength={5}
              />
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Hours Section */}
              <div className="flex-1">
                <div className="text-center text-sm font-medium mb-2 text-muted-foreground">
                  Hora
                </div>
                <div className="flex flex-col items-center space-y-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={incrementHour}
                    className="h-6 w-8 p-0"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </Button>
                  
                  <ScrollArea className="h-32 w-16">
                    <div ref={hourScrollRef} className="flex flex-col">
                      {hourOptions.map((hour) => (
                        <button
                          key={hour}
                          onClick={() => handleHourSelect(hour)}
                          className={cn(
                            "h-8 text-sm font-mono rounded-md hover:bg-accent hover:text-accent-foreground transition-colors",
                            hour === hours && "bg-primary text-primary-foreground"
                          )}
                        >
                          {hour}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={decrementHour}
                    className="h-6 w-8 p-0"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Separator */}
              <div className="text-2xl font-mono font-bold text-muted-foreground">
                :
              </div>

              {/* Minutes Section */}
              <div className="flex-1">
                <div className="text-center text-sm font-medium mb-2 text-muted-foreground">
                  Minuto
                </div>
                <div className="flex flex-col items-center space-y-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={incrementMinute}
                    className="h-6 w-8 p-0"
                  >
                    <ChevronUp className="h-3 w-3" />
                  </Button>
                  
                  <ScrollArea className="h-32 w-16">
                    <div ref={minuteScrollRef} className="flex flex-col">
                      {minuteOptions.map((minute) => (
                        <button
                          key={minute}
                          onClick={() => handleMinuteSelect(minute)}
                          className={cn(
                            "h-8 text-sm font-mono rounded-md hover:bg-accent hover:text-accent-foreground transition-colors",
                            minute === minutes && "bg-primary text-primary-foreground"
                          )}
                        >
                          {minute}
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={decrementMinute}
                    className="h-6 w-8 p-0"
                  >
                    <ChevronDown className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Quick Time Presets */}
            <div className="mt-4 pt-4 border-t">
              <div className="text-xs font-medium mb-2 text-muted-foreground">
                Horarios comunes
              </div>
              <div className="flex flex-wrap gap-1">
                {['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((preset) => (
                  <Button
                    key={preset}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onChange(preset);
                      setInputValue(preset);
                      setIsOpen(false);
                    }}
                    className="h-7 px-2 text-xs font-mono"
                  >
                    {preset}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
