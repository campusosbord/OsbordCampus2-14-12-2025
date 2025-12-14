
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { 
  Bold, 
  Italic, 
  Link, 
  Image, 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Heading1,
  Heading2,
  Heading3,
  Type,
  Underline
} from "lucide-react";

interface TextFormattingToolbarProps {
  onBold: () => void;
  onItalic: () => void;
  onUnderline: () => void;
  onAlignLeft: () => void;
  onAlignCenter: () => void;
  onAlignRight: () => void;
  onHeading: (level: string) => void;
  onFontSize: (size: string) => void;
  onLinkClick: () => void;
  onImageClick: () => void;
}

export const TextFormattingToolbar = ({
  onBold,
  onItalic,
  onUnderline,
  onAlignLeft,
  onAlignCenter,
  onAlignRight,
  onHeading,
  onFontSize,
  onLinkClick,
  onImageClick
}: TextFormattingToolbarProps) => {
  return (
    <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-gray-50">
      {/* Text Formatting */}
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onBold}
          className="h-8"
        >
          <Bold className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onItalic}
          className="h-8"
        >
          <Italic className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onUnderline}
          className="h-8"
        >
          <Underline className="h-3 w-3" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Headings */}
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onHeading('1')}
          className="h-8"
        >
          <Heading1 className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onHeading('2')}
          className="h-8"
        >
          <Heading2 className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onHeading('3')}
          className="h-8"
        >
          <Heading3 className="h-3 w-3" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Text Alignment */}
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAlignLeft}
          className="h-8"
        >
          <AlignLeft className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAlignCenter}
          className="h-8"
        >
          <AlignCenter className="h-3 w-3" />
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAlignRight}
          className="h-8"
        >
          <AlignRight className="h-3 w-3" />
        </Button>
      </div>

      <Separator orientation="vertical" className="h-6" />

      {/* Font Size */}
      <Select onValueChange={onFontSize}>
        <SelectTrigger className="w-20 h-8">
          <SelectValue placeholder={<Type className="h-3 w-3" />} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1">Pequeño</SelectItem>
          <SelectItem value="3">Normal</SelectItem>
          <SelectItem value="4">Grande</SelectItem>
          <SelectItem value="5">Muy Grande</SelectItem>
        </SelectContent>
      </Select>

      <Separator orientation="vertical" className="h-6" />
      
      {/* Media Tools */}
      <div className="flex gap-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onLinkClick}
          className="h-8"
        >
          <Link className="h-3 w-3 mr-1" />
          <span className="hidden sm:inline">Enlace</span>
        </Button>
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onImageClick}
          className="h-8"
        >
          <Image className="h-3 w-3 mr-1" />
          <span className="hidden sm:inline">Imagen</span>
        </Button>
      </div>
    </div>
  );
};
