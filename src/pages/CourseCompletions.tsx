
import { LMSLayout } from "@/components/LMSLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CourseCompletionItemCompact } from "@/components/course-completions/CourseCompletionItemCompact";
import { CourseCompletionsSearch } from "@/components/course-completions/CourseCompletionsSearch";
import { CourseCompletionsHeader } from "@/components/course-completions/CourseCompletionsHeader";
import { CourseCompletionsBulkActionsBar } from "@/components/course-completions/CourseCompletionsBulkActionsBar";
import { useCourseCompletionsPage } from "@/hooks/useCourseCompletionsPage";

const CourseCompletions = () => {
  const {
    currentUser,
    visibleCompletions,
    courses,
    users,
    hiddenCount,
    searchTerm,
    showHidden,
    exportIncludeHidden,
    isExporting,
    allSelected,
    someSelected,
    selectedCompletions,
    completions,
    canDelete,
    setSearchTerm,
    setShowHidden,
    setExportIncludeHidden,
    handleSelectCompletion,
    handleSelectAll,
    handleHideSelected,
    handleHideCompletion,
    handleUnhideCompletion,
    handleExportCsv
  } = useCourseCompletionsPage();

  if (!currentUser || currentUser.role === 'student') {
    return (
      <LMSLayout title="Cursos Finalizados">
        <div className="text-center p-8">
          <p className="text-muted-foreground">No tienes permisos para ver esta página.</p>
        </div>
      </LMSLayout>
    );
  }

  return (
    <LMSLayout title="Cursos Finalizados">
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>
              <CourseCompletionsHeader
                visibleCount={visibleCompletions.length}
                hiddenCount={hiddenCount}
                showHidden={showHidden}
                allSelected={allSelected}
                someSelected={someSelected}
                selectedCount={selectedCompletions.length}
                completionsCount={completions.length}
                isExporting={isExporting}
                exportIncludeHidden={exportIncludeHidden}
                canDelete={canDelete}
                onToggleShowHidden={() => setShowHidden(!showHidden)}
                onSelectAll={handleSelectAll}
                onExportIncludeHiddenChange={setExportIncludeHidden}
                onExport={handleExportCsv}
              />
            </CardTitle>
            
            <div className="flex gap-4 items-center">
              <CourseCompletionsSearch
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
              />
            </div>

            <CourseCompletionsBulkActionsBar
              selectedCount={selectedCompletions.length}
              onHideSelected={handleHideSelected}
              canDelete={canDelete}
            />
          </CardHeader>
          <CardContent className="pt-0">
            {visibleCompletions.length === 0 ? (
              <p className="text-muted-foreground text-center py-6">
                {searchTerm ? 'No se encontraron resultados para tu búsqueda.' : 'No hay cursos finalizados aún'}
              </p>
            ) : (
              <div className="space-y-2">
                {visibleCompletions.map((completion) => {
                  const course = courses.find(c => c.id === completion.courseId);
                  const student = users.find(u => u.id === completion.studentId);
                  const passingGrade = course?.passingGrade || 70;
                  
                  return (
                    <CourseCompletionItemCompact
                      key={completion.id}
                      completion={completion}
                      isSelected={selectedCompletions.includes(completion.id)}
                      onSelect={handleSelectCompletion}
                      onHide={handleHideCompletion}
                      onUnhide={handleUnhideCompletion}
                      passingGrade={passingGrade}
                      studentEmail={student?.email}
                      canDelete={canDelete}
                    />
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </LMSLayout>
  );
};

export default CourseCompletions;
