import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import { Pagination, Submission } from "./types";

interface SubmissionsTableProps {
  submissions: Submission[];
  pagination: Pagination | null;
  currentPage: number;
  loading: boolean;
  onPageChange: (page: number) => void;
}

export const SubmissionsTable = ({
  submissions,
  pagination,
  currentPage,
  loading,
  onPageChange,
}: SubmissionsTableProps) => {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  if (submissions.length === 0) {
    return null;
  }

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <FileText className="h-5 w-5" />
        Submission Details ({pagination?.totalRecords || 0} records)
      </h3>
      <Card>
        <CardContent className="pt-6">
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Receipt</TableHead>
                  <TableHead>UTR</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((submission, index) => (
                  <TableRow key={submission._id}>
                    <TableCell className="font-medium">
                      {(currentPage - 1) * 20 + index + 1}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">
                        {submission.studentRollNo}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {submission.studentName}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {submission.class}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{submission.batch}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-green-600">
                      {formatAmount(submission.amount)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          submission.mode === "UPI"
                            ? "default"
                            : submission.mode === "CASH"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {submission.mode}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {submission.receiptNumber}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground max-w-[150px] truncate">
                      {submission.UTR || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(submission.dateOfReceipt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * pagination.limit + 1} to{" "}
                {Math.min(
                  currentPage * pagination.limit,
                  pagination.totalRecords
                )}{" "}
                of {pagination.totalRecords} records
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => onPageChange(currentPage - 1)}
                  disabled={!pagination.hasPrevPage || loading}
                  variant="outline"
                  size="sm"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from(
                    { length: pagination.totalPages },
                    (_, i) => i + 1
                  )
                    .filter((page) => {
                      // Show first page, last page, current page, and adjacent pages
                      return (
                        page === 1 ||
                        page === pagination.totalPages ||
                        Math.abs(page - currentPage) <= 1
                      );
                    })
                    .map((page, idx, arr) => (
                      <React.Fragment key={page}>
                        {idx > 0 && arr[idx - 1] !== page - 1 && (
                          <span className="px-2 text-muted-foreground">
                            ...
                          </span>
                        )}
                        <Button
                          onClick={() => onPageChange(page)}
                          disabled={loading}
                          variant={page === currentPage ? "default" : "outline"}
                          size="sm"
                          className="w-10"
                        >
                          {page}
                        </Button>
                      </React.Fragment>
                    ))}
                </div>
                <Button
                  onClick={() => onPageChange(currentPage + 1)}
                  disabled={!pagination.hasNextPage || loading}
                  variant="outline"
                  size="sm"
                >
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
