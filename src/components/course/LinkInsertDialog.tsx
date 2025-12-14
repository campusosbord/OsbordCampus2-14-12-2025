
import { useState } from "react";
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
import { Link, AlertCircle } from "lucide-react";
import { normalizeUrl } from "@/lib/urlUtils";

interface LinkInsertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (linkHtml: string) => void;
}

export const LinkInsertDialog = ({
  open,
  onOpenChange,
  onInsert
}: LinkInsertDialogProps) => {
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [urlError, setUrlError] = useState("");

  const validateUrl = (urlToValidate: string): boolean => {
    if (!urlToValidate.trim()) return false;
    
    try {
      const normalizedUrl = normalizeUrl(urlToValidate);
      new URL(normalizedUrl);
      return true;
    } catch {
      return false;
    }
  };

  const handleUrlChange = (value: string) => {
    setUrl(value);
    setUrlError("");
    
    if (value.trim() && !validateUrl(value)) {
      setUrlError("URL no válida");
    }
  };

  const handleInsert = () => {
    if (!text.trim() || !url.trim()) return;
    
    if (!validateUrl(url)) {
      setUrlError("Por favor, ingresa una URL válida");
      return;
    }

    const normalizedUrl = normalizeUrl(url.trim());
    const linkHtml = `<a href="${normalizedUrl}" target="_blank" rel="noopener noreferrer">${text.trim()}</a>`;
    onInsert(linkHtml);
    
    // Reset form
    setText("");
    setUrl("");
    setUrlError("");
    onOpenChange(false);
  };

  const handleClose = () => {
    setText("");
    setUrl("");
    setUrlError("");
    onOpenChange(false);
  };

  const normalizedUrl = url.trim() ? normalizeUrl(url.trim()) : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="h-4 w-4" />
            Insertar Enlace
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="link-text">Texto del enlace</Label>
            <Input
              id="link-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escriba el texto que se mostrará"
            />
          </div>
          
          <div>
            <Label htmlFor="link-url">URL</Label>
            <Input
              id="link-url"
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="ejemplo.com o https://ejemplo.com"
              type="url"
              className={urlError ? "border-red-500" : ""}
            />
            {urlError && (
              <div className="flex items-center gap-1 mt-1 text-sm text-red-600">
                <AlertCircle className="h-3 w-3" />
                {urlError}
              </div>
            )}
            {url.trim() && !urlError && normalizedUrl !== url.trim() && (
              <p className="text-xs text-blue-600 mt-1">
                ✓ Se añadirá automáticamente: {normalizedUrl}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleInsert}
            disabled={!text.trim() || !url.trim() || !!urlError}
          >
            Insertar Enlace
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
