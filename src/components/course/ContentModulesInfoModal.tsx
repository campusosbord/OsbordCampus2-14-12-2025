import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Save, Info, CheckCircle } from "lucide-react";

interface ContentModulesInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ContentModulesInfoModal = ({ isOpen, onClose }: ContentModulesInfoModalProps) => {
  const [hasRead, setHasRead] = useState(false);

  const handleClose = () => {
    if (hasRead) {
      onClose();
    }
  };

  const handleCheckboxChange = (checked: boolean) => {
    setHasRead(checked);
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md border-0 shadow-2xl bg-gradient-to-br from-white via-slate-50 to-blue-50">
        <DialogHeader className="text-center pb-4">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
            <Info className="h-8 w-8 text-white" />
          </div>
          <DialogTitle className="text-xl font-semibold text-gray-900 leading-tight text-center">
            Información Importante
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-center">
          <div className="bg-white/70 backdrop-blur-sm rounded-lg p-4 border border-blue-100 shadow-sm">
            <h3 className="font-medium text-gray-900 mb-2 flex items-center justify-center gap-2">
              <Save className="h-4 w-4 text-blue-600" />
              Guardado de Cambios
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">
              En la sección <span className="font-medium text-blue-700">"Contenido y Módulos"</span>, 
              todos los cambios que realices deben ser guardados manualmente usando el botón 
              <span className="font-medium text-blue-700"> "Guardar Ahora"</span> ubicado en la 
              esquina superior derecha.
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <div className="w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-white text-xs font-bold">!</span>
              </div>
              <p className="text-sm text-amber-800 text-left">
                <span className="font-medium">Recuerda:</span> Los cambios no se guardan automáticamente. 
                Asegúrate de hacer clic en "Guardar Ahora" antes de cambiar de pestaña o salir.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 justify-center bg-gray-50 rounded-lg p-3 mt-6">
            <Checkbox
              id="understood"
              checked={hasRead}
              onCheckedChange={handleCheckboxChange}
              className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
            />
            <Label 
              htmlFor="understood" 
              className="text-sm font-medium text-gray-700 cursor-pointer flex items-center gap-2"
            >
              {hasRead && <CheckCircle className="h-4 w-4 text-green-600" />}
              He leído y entiendo esta información
            </Label>
          </div>

          <Button 
            onClick={handleClose}
            disabled={!hasRead}
            className={`w-full mt-4 font-medium transition-all duration-200 ${
              hasRead 
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl' 
                : 'bg-gray-300 cursor-not-allowed'
            }`}
          >
            {hasRead ? 'Continuar' : 'Marca la casilla para continuar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
