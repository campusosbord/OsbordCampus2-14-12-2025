
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Maximize,
  Minimize,
  Square,
  X
} from 'lucide-react';

interface FloatingImageToolbarProps {
  imageId: string;
  onImageResize: (size: 'small' | 'medium' | 'large') => void;
  onImageAlign: (align: 'left' | 'center' | 'right') => void;
  onDeselectImage: () => void;
}

export const FloatingImageToolbar = ({
  imageId,
  onImageResize,
  onImageAlign,
  onDeselectImage
}: FloatingImageToolbarProps) => {
  const [toolbarPosition, setToolbarPosition] = useState({ top: 0, left: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const updatePosition = () => {
      const imageElement = document.getElementById(imageId);
      if (!imageElement) return;

      const imageRect = imageElement.getBoundingClientRect();
      const toolbar = document.getElementById('floating-image-toolbar');
      if (!toolbar) return;

      const toolbarRect = toolbar.getBoundingClientRect();
      const viewportWidth = window.innerWidth;

      // Position toolbar above the image, centered
      let top = imageRect.top - toolbarRect.height - 10; // 10px gap above image
      let left = imageRect.left + imageRect.width / 2 - toolbarRect.width / 2;

      // If toolbar would be above viewport, place it below image
      if (top < 10) {
        top = imageRect.bottom + 10;
      }

      // Keep toolbar within viewport horizontally
      if (left < 10) left = 10;
      if (left + toolbarRect.width > viewportWidth - 10) {
        left = viewportWidth - toolbarRect.width - 10;
      }

      setToolbarPosition({ top, left });
      setIsVisible(true);
    };

    // Update position initially and on scroll/resize
    updatePosition();

    const handleScroll = () => updatePosition();
    const handleResize = () => updatePosition();

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [imageId]);

  const handleResizeClick = (size: 'small' | 'medium' | 'large', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onImageResize(size);
  };

  const handleAlignClick = (align: 'left' | 'center' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onImageAlign(align);
  };

  const handleDeselectClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDeselectImage();
  };

  return createPortal(
    <div
      id="floating-image-toolbar"
      data-floating-image-toolbar="true"
      className={`fixed z-[60] bg-white border border-gray-200 rounded-lg shadow-lg p-2 transition-all duration-200 ${
        isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
      }`}
      style={{
        top: toolbarPosition.top,
        left: toolbarPosition.left,
        transform: isVisible ? 'none' : 'scale(0.95)'
      }}
      onMouseDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="flex items-center gap-1">
        <span className="text-xs text-gray-600 px-2">Imagen:</span>
        
        {/* Size controls */}
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleResizeClick('small', e)}
          className="h-8 px-2 text-xs"
          title="Pequeña"
        >
          <Minimize className="h-3 w-3 mr-1" />
          S
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleResizeClick('medium', e)}
          className="h-8 px-2 text-xs"
          title="Mediana"
        >
          <Square className="h-3 w-3 mr-1" />
          M
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleResizeClick('large', e)}
          className="h-8 px-2 text-xs"
          title="Grande"
        >
          <Maximize className="h-3 w-3 mr-1" />
          L
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Alignment controls */}
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleAlignClick('left', e)}
          className="h-8 w-8 p-0"
          title="Alinear izquierda"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleAlignClick('center', e)}
          className="h-8 w-8 p-0"
          title="Centrar"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleAlignClick('right', e)}
          className="h-8 w-8 p-0"
          title="Alinear derecha"
        >
          <AlignRight className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Close button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDeselectClick}
          className="h-8 w-8 p-0"
          title="Deseleccionar"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>,
    document.body
  );
};
