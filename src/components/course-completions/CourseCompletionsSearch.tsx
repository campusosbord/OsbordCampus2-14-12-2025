
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

interface CourseCompletionsSearchProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
}

export const CourseCompletionsSearch = ({
  searchTerm,
  onSearchChange
}: CourseCompletionsSearchProps) => {
  return (
    <div className="relative flex-1">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
      <Input
        placeholder="Buscar por nombre, email, curso, rol..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
        className="pl-10"
      />
    </div>
  );
};
