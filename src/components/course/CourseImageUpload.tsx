import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Upload, Image, X, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CourseImageUploadProps {
  currentImageUrl?: string;
  onImageChange: (url: string) => void;
  label?: string;
}

export const CourseImageUpload = ({ 
  currentImageUrl, 
  onImageChange,
  label = "Imagen de Portada"
}: CourseImageUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error("Por favor selecciona un archivo de imagen válido");
      return;
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB
      toast.error("El archivo es demasiado grande. Máximo 50MB");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Create unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `covers/${fileName}`;

      // Upload file to Supabase Storage
      const { data, error } = await supabase.storage
        .from('course-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        toast.error("Error al subir la imagen: " + error.message);
        return;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('course-images')
        .getPublicUrl(filePath);

      onImageChange(publicUrl);
      toast.success("Imagen subida correctamente");
      
    } catch (error) {
      console.error('Upload error:', error);
      toast.error("Error al subir la imagen");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileUpload(files[0]);
    }
  };

  const handleUrlSubmit = () => {
    if (urlValue.trim()) {
      onImageChange(urlValue.trim());
      setUrlValue("");
      setShowUrlInput(false);
      toast.success("URL de imagen actualizada");
    }
  };

  const handleRemoveImage = () => {
    onImageChange("");
    toast.success("Imagen removida");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>{label}</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-xs"
          >
            <ExternalLink className="h-3 w-3 mr-1" />
            URL
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="text-xs"
          >
            <Upload className="h-3 w-3 mr-1" />
            Subir
          </Button>
        </div>
      </div>

      {/* URL Input */}
      {showUrlInput && (
        <Card className="p-3">
          <div className="flex gap-2">
            <Input
              value={urlValue}
              onChange={(e) => setUrlValue(e.target.value)}
              placeholder="https://ejemplo.com/imagen.jpg"
              className="flex-1"
            />
            <Button 
              type="button"
              size="sm" 
              onClick={handleUrlSubmit}
              disabled={!urlValue.trim()}
            >
              Usar URL
            </Button>
          </div>
        </Card>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Upload progress */}
      {isUploading && (
        <div className="space-y-2">
          <Progress value={uploadProgress} className="w-full" />
          <p className="text-sm text-muted-foreground text-center">
            Subiendo imagen...
          </p>
        </div>
      )}

      {/* Current image preview */}
      {currentImageUrl && !isUploading && (
        <Card className="p-3">
          <div className="flex items-start gap-3">
            <div className="relative">
              <img
                src={currentImageUrl}
                alt="Vista previa"
                className="w-20 h-20 object-cover rounded-lg border"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-muted-foreground truncate">
                {currentImageUrl.length > 50 
                  ? `${currentImageUrl.substring(0, 50)}...` 
                  : currentImageUrl
                }
              </p>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleRemoveImage}
                className="mt-2 h-7 text-xs"
              >
                <X className="h-3 w-3 mr-1" />
                Remover
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Placeholder when no image */}
      {!currentImageUrl && !isUploading && (
        <Card 
          className={`p-6 border-dashed transition-colors cursor-pointer ${
            isDragOver 
              ? 'border-primary bg-primary/5 border-2' 
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          }`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="text-center text-muted-foreground">
            <Image className={`h-8 w-8 mx-auto mb-2 transition-opacity ${
              isDragOver ? 'opacity-75' : 'opacity-50'
            }`} />
            <p className="text-sm">
              {isDragOver ? 'Suelta la imagen aquí' : 'No hay imagen seleccionada'}
            </p>
            <p className="text-xs mt-1">
              {isDragOver ? '' : 'Arrastra una imagen, sube un archivo o usa una URL'}
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};