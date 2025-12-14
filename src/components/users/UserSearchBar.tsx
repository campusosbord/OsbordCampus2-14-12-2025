
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface UserSearchBarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  placeholder?: string;
}

export const UserSearchBar = ({ 
  searchTerm, 
  setSearchTerm, 
  placeholder = "Buscar por nombre o email..." 
}: UserSearchBarProps) => {
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
        <Search className="h-6 w-6 text-gray-400" />
      </div>
      <Input
        type="text"
        placeholder={placeholder}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full pl-14 pr-14 py-4 text-base border-2 border-gray-200 rounded-xl bg-white focus:ring-3 focus:ring-blue-100 focus:border-blue-500 transition-all duration-300 shadow-sm hover:shadow-md placeholder:text-gray-500"
      />
      {searchTerm && (
        <div className="absolute inset-y-0 right-0 pr-3 flex items-center z-10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSearchTerm('')}
            className="h-8 w-8 p-0 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors duration-200"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      )}
    </div>
  );
};
