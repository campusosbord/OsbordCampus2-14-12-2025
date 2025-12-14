
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Image, AlertCircle } from "lucide-react";
import { convertGoogleDriveUrl, isGoogleDriveUrl } from "@/lib/googleDriveUtils";

interface ImageInsertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (imageHtml: string) => void;
}

export const ImageInsertDialog = ({
  open,
  onOpenChange,
  onInsert
}: ImageInsertDialogProps) => {
  const [altText, setAltText] = useState("");
  const [url, setUrl] = useState("");
  const [convertedUrl, setConvertedUrl] = useState("");
  const [previewError, setPreviewError] = useState(false);

  useEffect(() => {
    if (url.trim()) {
      const converted = convertGoogleDriveUrl(url.trim());
      setConvertedUrl(converted);
      setPreviewError(false);
    } else {
      setConvertedUrl("");
      setPreviewError(false);
    }
  }, [url]);

  const handleInsert = () => {
    if (!altText.trim() || !convertedUrl.trim()) return;

    const imageHtml = `<img src="${convertedUrl}" alt="${altText.trim()}" style="max-width: 100%; height: auto; border-radius: 8px; margin: 16px 0;" />`;
    onInsert(imageHtml);
    
    // Reset form
    setAltText("");
    setUrl("");
    setConvertedUrl("");
    setPreviewError(false);
    onOpenChange(false);
  };

  const handleClose = () => {
    setAltText("");
    setUrl("");
    setConvertedUrl("");
    setPreviewError(false);
    onOpenChange(false);
  };

  const handleImageError = () => {
    setPreviewError(true);
  };

  const isGoogleDrive = isGoogleDriveUrl(url);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            Insertar Imagen
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="image-alt">Texto alternativo</Label>
            <Input
              id="image-alt"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="Descripción de la imagen"
            />
          </div>
          
          <div>
            <Label htmlFor="image-url">URL de la imagen</Label>
            <Input
              id="image-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://ejemplo.com/imagen.jpg o enlace de Google Drive"
              type="url"
            />
            
            {isGoogleDrive && (
              <p className="text-xs text-blue-600 mt-1">
                ✓ Enlace de Google Drive detectado - se convertirá automáticamente
              </p>
            )}
          </div>

          {convertedUrl && (
            <div className="space-y-2">
              <Label>Vista previa</Label>
              <div className="border rounded-lg p-4 bg-gray-50">
                {!previewError ? (
                  <img
                    src={convertedUrl}
                    alt={altText || "Vista previa"}
                    className="max-w-full h-auto max-h-48 mx-auto rounded"
                    onError={handleImageError}
                  />
                ) : (
                  <div className="flex items-center justify-center p-8 text-gray-500">
                    <div className="text-center">
                      <AlertCircle className="h-8 w-8 mx-auto mb-2" />
                      <p className="text-sm">No se pudo cargar la imagen</p>
                      <p className="text-xs">Verifica que la URL sea correcta</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleInsert}
            disabled={!altText.trim() || !convertedUrl.trim()}
          >
            Insertar Imagen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
