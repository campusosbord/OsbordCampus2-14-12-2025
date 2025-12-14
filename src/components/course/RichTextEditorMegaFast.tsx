import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VisualContentEditorMegaFast } from "./VisualContentEditorMegaFast";
import { createSafeHtml } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";

interface RichTextEditorMegaFastProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export const RichTextEditorMegaFast = ({
  value,
  onChange,
  placeholder = "Contenido de la lección...",
  rows = 10
}: RichTextEditorMegaFastProps) => {
  return (
    <div className="space-y-3">
      <Tabs defaultValue="visual" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="visual">Editor Visual</TabsTrigger>
          <TabsTrigger value="preview">Vista Previa</TabsTrigger>
        </TabsList>
        
        <TabsContent value="visual" className="mt-2">
          <VisualContentEditorMegaFast
            value={value}
            onChange={onChange}
            placeholder={placeholder}
          />
        </TabsContent>
        
        <TabsContent value="preview" className="mt-2">
          <div 
            className="rich-text-content min-h-[200px] p-4 border rounded-md bg-white prose max-w-none"
            dangerouslySetInnerHTML={createSafeHtml(value || '<p class="text-gray-500">No hay contenido para mostrar</p>')}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};