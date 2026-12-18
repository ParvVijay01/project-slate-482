"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TeamMemberCountRow } from "./types";

type TeamMembersSummaryTableProps = {
  rows: TeamMemberCountRow[];
  onViewMore: (counselorName: string) => void;
};

const TeamMembersSummaryTable = ({
  rows,
  onViewMore,
}: TeamMembersSummaryTableProps) => {
  if (!rows.length) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No enquiry data found for the selected filters.
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Employee Name</TableHead>
          <TableHead className="text-right">Total Leads</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.counselorName}>
            <TableCell className="font-medium">{row.counselorName}</TableCell>
            <TableCell className="text-right">{row.totalLeads}</TableCell>
            <TableCell className="text-right">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewMore(row.counselorName)}
              >
                View More
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default TeamMembersSummaryTable;
