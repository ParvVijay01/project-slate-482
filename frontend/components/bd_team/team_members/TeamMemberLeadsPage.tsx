"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LeadItem, LeadsPagination } from "./types";

type TeamMemberLeadsPageProps = {
  counselorName: string;
  startDate: string;
  endDate: string;
  loading: boolean;
  leads: LeadItem[];
  pagination: LeadsPagination | null;
  onBack: () => void;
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

const TeamMemberLeadsPage = ({
  counselorName,
  startDate,
  endDate,
  loading,
  leads,
  pagination,
  onBack,
  onPreviousPage,
  onNextPage,
}: TeamMemberLeadsPageProps) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>{counselorName} - Leads</CardTitle>
            <CardDescription>
              Date: {startDate} to {endDate}
            </CardDescription>
          </div>
          <Button type="button" variant="outline" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Team Members
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-h-[65vh] overflow-auto rounded-md border">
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
                    className="py-8 text-center text-muted-foreground"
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
                    <TableCell className="max-w-[280px] truncate">
                      {lead.query || "N/A"}
                    </TableCell>
                    <TableCell>{formatDate(lead.createdAt)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-8 text-center text-muted-foreground"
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
      </CardContent>
    </Card>
  );
};

export default TeamMemberLeadsPage;
