import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar, Hash } from "lucide-react";
import { SearchMode } from "./types";

interface SearchModeToggleProps {
  searchMode: SearchMode;
  onToggle: (mode: SearchMode) => void;
}

export const SearchModeToggle = ({
  searchMode,
  onToggle,
}: SearchModeToggleProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Search Mode</CardTitle>
        <CardDescription>
          Choose how you want to filter the statistics
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <Button
            onClick={() => onToggle("rollNumber")}
            variant={searchMode === "rollNumber" ? "default" : "outline"}
            className={`flex items-center gap-2 ${
              searchMode === "rollNumber" ? "bg-blue-600 hover:bg-blue-700" : ""
            }`}
          >
            <Hash className="h-4 w-4" />
            By Roll Number
          </Button>
          <Button
            onClick={() => onToggle("date")}
            variant={searchMode === "date" ? "default" : "outline"}
            className={`flex items-center gap-2 ${
              searchMode === "date" ? "bg-blue-600 hover:bg-blue-700" : ""
            }`}
          >
            <Calendar className="h-4 w-4" />
            By Date
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
