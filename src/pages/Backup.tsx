import { useState } from 'react';
import { LMSLayout } from '@/components/LMSLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Download, Upload, Database, Shield, AlertTriangle, Clock, Zap } from 'lucide-react';
import { useFileUploadProgress } from '@/hooks/useFileUploadProgress';
import { useFileDownloadProgress } from '@/hooks/useFileDownloadProgress';

const BACKUP_CATEGORIES = [
  { id: 'users', label: 'Usuarios', description: 'Perfiles de usuarios y roles' },
  { id: 'courses', label: 'Cursos', description: 'Cursos, módulos, lecciones y exámenes' },
  { id: 'assignments', label: 'Asignaciones', description: 'Asignaciones de cursos a estudiantes' },
  { id: 'progress', label: 'Progreso', description: 'Progreso de lecciones, intentos de exámenes y completaciones' },
  { id: 'notifications', label: 'Notificaciones', description: 'Historial de notificaciones' },
  { id: 'timers', label: 'Temporizadores', description: 'Tiempo dedicado por curso' }
];

const Backup = () => {
  const [exportCategories, setExportCategories] = useState<string[]>([]);
  const [importCategories, setImportCategories] = useState<string[]>([]);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [overwriteMode, setOverwriteMode] = useState<'skip' | 'overwrite'>('skip');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  
  const {
    progress: importProgress,
    uploadFileWithProgress,
    updateProcessingProgress,
    resetProgress: resetImportProgress,
    formatSpeed,
    formatFileSize,
    formatTime
  } = useFileUploadProgress();

  const {
    progress: exportProgress,
    downloadFileWithProgress,
    resetProgress: resetExportProgress,
    formatSpeed: formatExportSpeed,
    formatFileSize: formatExportFileSize,
    formatTime: formatExportTime
  } = useFileDownloadProgress();

  const handleExportCategoryChange = (categoryId: string, checked: boolean) => {
    if (checked) {
      setExportCategories([...exportCategories, categoryId]);
    } else {
      setExportCategories(exportCategories.filter(id => id !== categoryId));
    }
  };

  const handleImportCategoryChange = (categoryId: string, checked: boolean) => {
    if (checked) {
      setImportCategories([...importCategories, categoryId]);
    } else {
      setImportCategories(importCategories.filter(id => id !== categoryId));
    }
  };

  const selectAllExport = () => {
    setExportCategories(BACKUP_CATEGORIES.map(cat => cat.id));
  };

  const clearAllExport = () => {
    setExportCategories([]);
  };

  const selectAllImport = () => {
    setImportCategories(BACKUP_CATEGORIES.map(cat => cat.id));
  };

  const clearAllImport = () => {
    setImportCategories([]);
  };

  const handleExport = async () => {
    if (exportCategories.length === 0) {
      toast.error('Selecciona al menos una categoría para exportar');
      return;
    }

    setIsExporting(true);
    resetExportProgress();

    try {
      const fileName = `backup_${new Date().toISOString().split('T')[0]}_${Date.now()}.json`;
      
      await downloadFileWithProgress(
        { categories: exportCategories },
        fileName
      );

      toast.success('Backup exportado exitosamente');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Error al exportar backup: ' + (error as Error).message);
    } finally {
      setIsExporting(false);
      setTimeout(() => resetExportProgress(), 2000);
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      toast.error('Selecciona un archivo de backup');
      return;
    }

    if (importCategories.length === 0) {
      toast.error('Selecciona al menos una categoría para importar');
      return;
    }

    setIsImporting(true);
    setImportResults(null);
    resetImportProgress();

    try {
      // Read and parse the file first
      const fileContent = await importFile.text();
      const backupData = JSON.parse(fileContent);

      // Validate backup structure
      if (!backupData.data || !backupData.version) {
        throw new Error('Archivo de backup inválido');
      }

      // Use the progress upload hook for real upload tracking
      const response = await uploadFileWithProgress(
        importFile,
        `https://pzljqhgzhbsviskivldx.supabase.co/functions/v1/import-backup`,
        {
          backupData,
          categories: importCategories,
          overwriteMode
        }
      );

      // Continue with processing progress simulation (80-100%)
      let currentProgress = 0;
      const progressInterval = setInterval(() => {
        currentProgress += 2;
        updateProcessingProgress(Math.min(currentProgress, 100));
        if (currentProgress >= 100) {
          clearInterval(progressInterval);
        }
      }, 100);

      if (response?.error) {
        throw new Error(response.error);
      }

      setImportResults(response.results);
      toast.success('Backup importado exitosamente');
    } catch (error) {
      console.error('Import error:', error);
      toast.error('Error al importar backup: ' + (error as Error).message);
    } finally {
      setIsImporting(false);
      setTimeout(() => {
        setImportResults(null);
        resetImportProgress();
      }, 10000);
    }
  };

  return (
    <LMSLayout title="Backup y Restauración">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Database className="h-6 w-6" />
          <div>
            <h1 className="text-2xl font-bold">Backup y Restauración</h1>
            <p className="text-muted-foreground">
              Exporta e importa todos los datos de la plataforma de manera segura
            </p>
          </div>
        </div>

        <Alert>
          <Shield className="h-4 w-4" />
          <AlertDescription>
            <strong>Solo administradores</strong> pueden acceder a esta funcionalidad. 
            Los backups incluyen todos los datos del sistema, úsalos con precaución.
          </AlertDescription>
        </Alert>

        <Tabs defaultValue="export" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Exportar Backup
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              Importar Backup
            </TabsTrigger>
          </TabsList>

          <TabsContent value="export">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Exportar Datos
                </CardTitle>
                <CardDescription>
                  Selecciona las categorías de datos que deseas incluir en el backup
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAllExport}>
                    Seleccionar Todo
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearAllExport}>
                    Limpiar Selección
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BACKUP_CATEGORIES.map(category => (
                    <div key={category.id} className="flex items-start space-x-2 p-3 border rounded-lg">
                      <Checkbox
                        id={`export-${category.id}`}
                        checked={exportCategories.includes(category.id)}
                        onCheckedChange={(checked) => 
                          handleExportCategoryChange(category.id, checked as boolean)
                        }
                      />
                      <div className="grid gap-1.5 leading-none">
                        <Label htmlFor={`export-${category.id}`} className="font-medium">
                          {category.label}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {category.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {isExporting && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center gap-2">
                          {exportProgress.phase === 'processing' ? (
                            <>
                              <Database className="h-4 w-4" />
                              Procesando datos...
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4" />
                              Descargando archivo...
                            </>
                          )}
                        </span>
                        <span className="font-mono">{exportProgress.percentage.toFixed(1)}%</span>
                      </div>
                      <Progress value={exportProgress.percentage} className="h-2" />
                    </div>

                    {/* Métricas en tiempo real para ambas fases */}
                    {(exportProgress.percentage > 0) && (
                      <div className="grid grid-cols-2 gap-4 p-3 bg-muted/50 rounded-lg text-xs">
                         <div className="space-y-1">
                           <div className="flex items-center gap-1">
                             <Clock className="h-3 w-3" />
                             <span className="text-muted-foreground">Tiempo restante:</span>
                           </div>
                           <span className="font-mono">
                             {exportProgress.timeRemaining > 0 ? formatExportTime(exportProgress.timeRemaining) : 'Calculando...'}
                           </span>
                         </div>
                         <div className="space-y-1">
                           <div className="flex items-center gap-1">
                             <Zap className="h-3 w-3" />
                             <span className="text-muted-foreground">Velocidad:</span>
                           </div>
                           <span className="font-mono">
                             {exportProgress.speed > 0 ? formatExportSpeed(exportProgress.speed) : 'Calculando...'}
                           </span>
                         </div>
                         <div className="space-y-1">
                           <span className="text-muted-foreground">Procesado:</span>
                           <span className="font-mono">
                             {exportProgress.downloaded > 0 ? formatExportFileSize(exportProgress.downloaded) : '0 B'}
                             {exportProgress.total > 0 && ` / ${formatExportFileSize(exportProgress.total)}`}
                           </span>
                         </div>
                         <div className="space-y-1">
                           <span className="text-muted-foreground">Estado:</span>
                           <span className="font-mono">
                             {exportProgress.phase === 'processing' ? 'Generando' : 'Descargando'}
                           </span>
                         </div>
                      </div>
                    )}

                    {/* Mensaje de progreso con detalles de categoría */}
                    <div className="p-3 bg-muted/50 rounded-lg text-xs">
                      <div className="flex items-center gap-2">
                        <Database className="h-3 w-3" />
                        <span>
                          {exportProgress.currentMessage || 'Procesando las categorías seleccionadas...'}
                        </span>
                      </div>
                      {exportProgress.currentCategory && (
                        <div className="mt-1 text-muted-foreground">
                          Categoría actual: <span className="font-medium">{exportProgress.currentCategory}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <Button 
                  onClick={handleExport} 
                  disabled={isExporting || exportCategories.length === 0}
                  className="w-full"
                >
                  {isExporting ? 'Exportando...' : 'Exportar Backup'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="import">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Importar Datos
                </CardTitle>
                <CardDescription>
                  Selecciona un archivo de backup y las categorías que deseas restaurar
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Precaución:</strong> La importación puede sobrescribir datos existentes. 
                    Asegúrate de tener un backup actual antes de proceder.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="backup-file">Archivo de Backup (JSON)</Label>
                  <Input
                    id="backup-file"
                    type="file"
                    accept=".json"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                  />
                </div>

                <div className="space-y-3">
                  <Label>Modo de Importación</Label>
                  <RadioGroup value={overwriteMode} onValueChange={(value: 'skip' | 'overwrite') => setOverwriteMode(value)}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="skip" id="skip" />
                      <Label htmlFor="skip">Omitir registros existentes (recomendado)</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="overwrite" id="overwrite" />
                      <Label htmlFor="overwrite">Sobrescribir registros existentes</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={selectAllImport}>
                    Seleccionar Todo
                  </Button>
                  <Button variant="outline" size="sm" onClick={clearAllImport}>
                    Limpiar Selección
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {BACKUP_CATEGORIES.map(category => (
                    <div key={category.id} className="flex items-start space-x-2 p-3 border rounded-lg">
                      <Checkbox
                        id={`import-${category.id}`}
                        checked={importCategories.includes(category.id)}
                        onCheckedChange={(checked) => 
                          handleImportCategoryChange(category.id, checked as boolean)
                        }
                      />
                      <div className="grid gap-1.5 leading-none">
                        <Label htmlFor={`import-${category.id}`} className="font-medium">
                          {category.label}
                        </Label>
                        <p className="text-xs text-muted-foreground">
                          {category.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {isImporting && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center gap-2">
                          {importProgress.phase === 'uploading' ? (
                            <>
                              <Upload className="h-4 w-4" />
                              Subiendo archivo...
                            </>
                          ) : (
                            <>
                              <Database className="h-4 w-4" />
                              Procesando datos...
                            </>
                          )}
                        </span>
                        <span className="font-mono">{importProgress.percentage.toFixed(1)}%</span>
                      </div>
                      <Progress value={importProgress.percentage} className="h-2" />
                    </div>

                    {importProgress.phase === 'uploading' && importProgress.total > 0 && (
                      <div className="grid grid-cols-2 gap-4 p-3 bg-muted/50 rounded-lg text-xs">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span className="text-muted-foreground">Tiempo restante:</span>
                          </div>
                          <span className="font-mono">{formatTime(importProgress.timeRemaining)}</span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-1">
                            <Zap className="h-3 w-3" />
                            <span className="text-muted-foreground">Velocidad:</span>
                          </div>
                          <span className="font-mono">{formatSpeed(importProgress.speed)}</span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-muted-foreground">Subido:</span>
                          <span className="font-mono">
                            {formatFileSize(importProgress.uploaded)} / {formatFileSize(importProgress.total)}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-muted-foreground">Archivo:</span>
                          <span className="font-mono">{formatFileSize(importProgress.total)}</span>
                        </div>
                      </div>
                    )}

                    {importProgress.phase === 'processing' && (
                      <div className="p-3 bg-muted/50 rounded-lg text-xs">
                        <div className="flex items-center gap-2">
                          <Database className="h-3 w-3" />
                          <span>Procesando categorías seleccionadas en la base de datos...</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {importResults && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Resultados de la Importación</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                        {Object.entries(importResults).map(([category, stats]: [string, any]) => (
                          <div key={category} className="space-y-1">
                            <p className="font-medium capitalize">{category}</p>
                            <p className="text-green-600">Importados: {stats.imported}</p>
                            <p className="text-yellow-600">Omitidos: {stats.skipped}</p>
                            <p className="text-red-600">Errores: {stats.errors}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Button 
                  onClick={handleImport} 
                  disabled={isImporting || !importFile || importCategories.length === 0}
                  className="w-full"
                  variant="destructive"
                >
                  {isImporting ? 'Importando...' : 'Importar Backup'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </LMSLayout>
  );
};

export default Backup;