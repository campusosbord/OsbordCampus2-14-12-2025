
import { useState, useRef } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Image, Upload, Link, AlertCircle } from "lucide-react";
import { convertGoogleDriveUrl, isGoogleDriveUrl } from "@/lib/googleDriveUtils";
import { normalizeUrl } from "@/lib/urlUtils";

interface ImageUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (imageHtml: string) => void;
}

export const ImageUploadDialog = ({
  open,
  onOpenChange,
  onInsert
}: ImageUploadDialogProps) => {
  const [altText, setAltText] = useState("");
  const [url, setUrl] = useState("");
  const [convertedUrl, setConvertedUrl] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>("");
  const [activeTab, setActiveTab] = useState("url");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    setPreviewError(false);
    
    if (value.trim()) {
      let processedUrl = value.trim();
      
      if (isGoogleDriveUrl(processedUrl)) {
        processedUrl = convertGoogleDriveUrl(processedUrl);
      } else {
        processedUrl = normalizeUrl(processedUrl);
      }
      
      setConvertedUrl(processedUrl);
    } else {
      setConvertedUrl("");
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setFilePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      
      // Auto-fill alt text with filename if empty
      if (!altText) {
        const fileName = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
        setAltText(fileName);
      }
    }
  };

  const handleInsert = () => {
    if (!altText.trim()) return;

    let imageHtml = "";
    
    if (activeTab === "upload" && filePreview) {
      imageHtml = `<img src="${filePreview}" alt="${altText.trim()}" style="max-width: 400px; height: auto; border-radius: 8px; margin: 16px 0; display: block;" />`;
    } else if (activeTab === "url" && convertedUrl.trim()) {
      imageHtml = `<img src="${convertedUrl}" alt="${altText.trim()}" style="max-width: 400px; height: auto; border-radius: 8px; margin: 16px 0; display: block;" />`;
    }
    
    if (imageHtml) {
      onInsert(imageHtml);
      handleClose();
    }
  };

  const handleClose = () => {
    setAltText("");
    setUrl("");
    setConvertedUrl("");
    setPreviewError(false);
    setSelectedFile(null);
    setFilePreview("");
    setActiveTab("url");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onOpenChange(false);
  };

  const handleImageError = () => {
    setPreviewError(true);
  };

  const isGoogleDrive = isGoogleDriveUrl(url);
  const canInsert = altText.trim() && (
    (activeTab === "url" && convertedUrl.trim()) ||
    (activeTab === "upload" && filePreview)
  );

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

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url" className="flex items-center gap-2">
                <Link className="h-4 w-4" />
                URL
              </TabsTrigger>
              <TabsTrigger value="upload" className="flex items-center gap-2">
                <Upload className="h-4 w-4" />  
                Subir
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="url" className="space-y-3">
              <div>
                <Label htmlFor="image-url">URL de la imagen</Label>
                <Input
                  id="image-url"
                  value={url}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  placeholder="https://ejemplo.com/imagen.jpg o enlace de Google Drive"
                  type="url"
                />
                
                {isGoogleDrive && (
                  <p className="text-xs text-blue-600 mt-1">
                    ✓ Enlace de Google Drive detectado - se convertirá automáticamente
                  </p>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="upload" className="space-y-3">
              <div>
                <Label htmlFor="image-file">Seleccionar imagen</Label>
                <Input
                  id="image-file"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  ref={fileInputRef}
                />
                {selectedFile && (
                  <p className="text-xs text-green-600 mt-1">
                    ✓ Archivo seleccionado: {selectedFile.name}
                  </p>
                )}
              </div>
            </TabsContent>
          </Tabs>

          {((activeTab === "url" && convertedUrl) || (activeTab === "upload" && filePreview)) && (
            <div className="space-y-2">
              <Label>Vista previa</Label>
              <div className="border rounded-lg p-4 bg-gray-50">
                {!previewError ? (
                  <img
                    src={activeTab === "url" ? convertedUrl : filePreview}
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
            disabled={!canInsert}
          >
            Insertar Imagen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
