
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface ImageControlsProps {
  selectedImageId: string;
  onImageResize: (size: 'small' | 'medium' | 'large') => void;
  onImageAlign: (align: 'left' | 'center' | 'right') => void;
  onDeselectImage: () => void;
}

export const ImageControls = ({
  selectedImageId,
  onImageResize,
  onImageAlign,
  onDeselectImage
}: ImageControlsProps) => {
  if (!selectedImageId) return null;

  return (
    <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-blue-50">
      <span className="text-sm text-blue-700 font-medium self-center">Imagen seleccionada:</span>
      
      <div className="flex gap-1">
        <span className="text-xs text-gray-600 self-center mr-2">Tamaño:</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageResize('small')}
          className="h-7 text-xs"
        >
          Pequeña
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageResize('medium')}
          className="h-7 text-xs"
        >
          Mediana
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageResize('large')}
          className="h-7 text-xs"
        >
          Grande
        </Button>
      </div>
      
      <Separator orientation="vertical" className="h-6" />
      
      <div className="flex gap-1">
        <span className="text-xs text-gray-600 self-center mr-2">Alineación:</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageAlign('left')}
          className="h-7 text-xs"
        >
          Izquierda
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageAlign('center')}
          className="h-7 text-xs"
        >
          Centro
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onImageAlign('right')}
          className="h-7 text-xs"
        >
          Derecha
        </Button>
      </div>
      
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onDeselectImage}
        className="h-7 text-xs ml-auto"
      >
        Deseleccionar
      </Button>
    </div>
  );
};
