import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, FileText, Loader2 } from "lucide-react";
import { SearchMode } from "./types";

interface EmptyStateProps {
  searchMode: SearchMode;
}

export const EmptyState = ({ searchMode }: EmptyStateProps) => {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p className="text-lg font-medium">No Statistics Available</p>
          <p className="text-sm mt-2">
            {searchMode === "rollNumber"
              ? 'Enter a roll number and click "Get Statistics" to view payment data'
              : 'Select a date and click "Get Statistics" to view submissions'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

interface ErrorAlertProps {
  error: string;
}

export const ErrorAlert = ({ error }: ErrorAlertProps) => {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Error</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
};

export const LoadingState = () => {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading statistics...</span>
        </div>
      </CardContent>
    </Card>
  );
};
