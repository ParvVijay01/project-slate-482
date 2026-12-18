import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, TrendingUp } from "lucide-react";
import { SearchMode } from "./types";

interface FilterSectionProps {
  searchMode: SearchMode;
  minRollNumber: string;
  selectedDate: string;
  loading: boolean;
  hasStatistics: boolean;
  onRollNumberChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onSearch: () => void;
  onExport: () => void;
}

export const FilterSection = ({
  searchMode,
  minRollNumber,
  selectedDate,
  loading,
  hasStatistics,
  onRollNumberChange,
  onDateChange,
  onSearch,
  onExport,
}: FilterSectionProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {searchMode === "rollNumber"
            ? "Filter by Roll Number"
            : "Filter by Date"}
        </CardTitle>
        <CardDescription>
          {searchMode === "rollNumber"
            ? "Enter minimum roll number to view fee statistics"
            : "Select a date to view fee submissions"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-end gap-4">
          {searchMode === "rollNumber" ? (
            <div className="flex-1 max-w-xs space-y-2">
              <Label htmlFor="minRollNumber">Minimum Roll Number</Label>
              <Input
                id="minRollNumber"
                type="number"
                value={minRollNumber}
                onChange={(e) => onRollNumberChange(e.target.value)}
                placeholder="Enter roll number"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    onSearch();
                  }
                }}
              />
            </div>
          ) : (
            <div className="flex-1 max-w-xs space-y-2">
              <Label htmlFor="selectedDate">Select Date</Label>
              <Input
                id="selectedDate"
                type="date"
                value={selectedDate}
                onChange={(e) => onDateChange(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    onSearch();
                  }
                }}
              />
            </div>
          )}
          <Button
            onClick={onSearch}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2 h-4 w-4" />
                Get Statistics
              </>
            )}
          </Button>
          {hasStatistics && (
            <Button
              onClick={onExport}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
