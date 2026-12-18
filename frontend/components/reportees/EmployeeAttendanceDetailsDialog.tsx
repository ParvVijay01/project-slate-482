"use client";

import React from "react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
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
import { paletteFor } from "./CompactTeamAttendance";

type Props = {
  employee: any | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EmployeeAttendanceDetailsDialog({
  employee,
  open,
  onOpenChange,
}: Props) {
  if (!employee) return null;

  const records = [...(employee.attendance || [])].sort(
    (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-4xl w-full max-h-[85vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>
            {employee.username} ({employee.emp_id})
          </DialogTitle>
          <p className="text-sm text-gray-500">
            {employee.designation} - {employee.shiftDetails?.shiftTiming} shift
            ({employee.shiftDetails?.shiftStart}-
            {employee.shiftDetails?.shiftEnd})
          </p>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {Object.entries(employee.attendanceSummary || {})
            .filter(([, count]) => Number(count) > 0)
            .map(([code, count]) => {
              const palette = paletteFor(code);
              return (
                <span
                  key={code}
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${palette.pill}`}
                >
                  {code}: {String(count)}
                </span>
              );
            })}
        </div>

        <div className="border rounded-md overflow-auto max-h-[420px]">
          <Table>
            <TableHeader className="bg-gray-50 sticky top-0 z-10">
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>In Time</TableHead>
                <TableHead>Out Time</TableHead>
                <TableHead>Working Hours</TableHead>
                <TableHead>Late In (m)</TableHead>
                <TableHead>Early Out (m)</TableHead>
                <TableHead>Late Out (m)</TableHead>
                <TableHead>Early In (m)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record: any) => {
                const palette = paletteFor(record.presentStatus);
                return (
                  <TableRow key={record._id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(record.date), "dd MMM yyyy (EEE)")}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${palette.pill}`}
                      >
                        {record.presentStatus}
                      </span>
                    </TableCell>
                    <TableCell>{record.inTime || "-"}</TableCell>
                    <TableCell>{record.outTime || "-"}</TableCell>
                    <TableCell>
                      {record.workingHours > 0
                        ? `${Math.floor(record.workingHours / 60)}h ${
                            record.workingHours % 60
                          }m`
                        : "-"}
                    </TableCell>
                    <TableCell
                      className={
                        record.lateComming > 0 ? "text-red-600 font-medium" : ""
                      }
                    >
                      {record.lateComming}
                    </TableCell>
                    <TableCell
                      className={
                        record.earlyDeparture > 0
                          ? "text-red-600 font-medium"
                          : ""
                      }
                    >
                      {record.earlyDeparture}
                    </TableCell>
                    <TableCell
                      className={
                        record.lateDeparture > 0
                          ? "text-green-600 font-medium"
                          : ""
                      }
                    >
                      {record.lateDeparture}
                    </TableCell>
                    <TableCell
                      className={
                        record.earlyComming > 0
                          ? "text-green-600 font-medium"
                          : ""
                      }
                    >
                      {record.earlyComming}
                    </TableCell>
                  </TableRow>
                );
              })}
              {records.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="text-center h-24 text-muted-foreground"
                  >
                    No attendance records found for this period.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
