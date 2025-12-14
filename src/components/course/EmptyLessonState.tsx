
import { Card, CardContent } from "@/components/ui/card";
import { FileText } from "lucide-react";

export const EmptyLessonState = () => {
  return (
    <Card>
      <CardContent className="py-12 text-center">
        <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg font-medium mb-2">No hay lecciones en este módulo</h3>
        <p className="text-muted-foreground">Selecciona otro módulo del menú lateral.</p>
      </CardContent>
    </Card>
  );
};
