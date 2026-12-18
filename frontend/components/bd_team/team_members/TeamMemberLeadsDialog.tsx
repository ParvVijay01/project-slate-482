"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeadItem, LeadsPagination } from "./types";

type TeamMemberLeadsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  counselorName: string;
  startDate: string;
  endDate: string;
  loading: boolean;
  leads: LeadItem[];
  pagination: LeadsPagination | null;
  onPreviousPage: () => void;
  onNextPage: () => void;
};

const formatDate = (date?: string) => {
  if (!date) {
    return "N/A";
  }

  return new Date(date).toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const TeamMemberLeadsDialog = ({
  open,
  onOpenChange,
  counselorName,
  startDate,
  endDate,
  loading,
  leads,
  pagination,
  onPreviousPage,
  onNextPage,
}: TeamMemberLeadsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[96vw]">
        <DialogHeader>
          <DialogTitle>{counselorName} - Leads</DialogTitle>
          <DialogDescription>
            Date: {startDate} to {endDate}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-auto border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Mobile Number</TableHead>
                <TableHead>Outcome</TableHead>
                <TableHead>Target Class</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Query</TableHead>
                <TableHead>Created At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-8 text-muted-foreground"
                  >
                    Loading leads...
                  </TableCell>
                </TableRow>
              ) : leads.length ? (
                leads.map((lead) => (
                  <TableRow key={lead._id}>
                    <TableCell className="font-medium">
                      {lead.name || "N/A"}
                    </TableCell>
                    <TableCell>{lead.mobileNumber || "N/A"}</TableCell>
                    <TableCell>{lead.enquiryOutcome || "N/A"}</TableCell>
                    <TableCell>{lead.targetClass || "N/A"}</TableCell>
                    <TableCell>{lead.state || "N/A"}</TableCell>
                    <TableCell>{lead.status || "N/A"}</TableCell>
                    <TableCell className="max-w-[260px] truncate">
                      {lead.query || "N/A"}
                    </TableCell>
                    <TableCell>{formatDate(lead.createdAt)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No leads found for selected filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {pagination && pagination.totalPages > 0 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Page {pagination.currentPage} of {pagination.totalPages} | Total{" "}
              {pagination.totalCount}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onPreviousPage}
                disabled={loading || pagination.currentPage <= 1}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onNextPage}
                disabled={
                  loading || pagination.currentPage >= pagination.totalPages
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TeamMemberLeadsDialog;
