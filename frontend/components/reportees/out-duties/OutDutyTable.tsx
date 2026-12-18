"use client";

import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit3, CheckSquare, Eye } from "lucide-react";

interface OutDutyTableProps {
  outDuties: any[];
  loading: boolean;
  onOpenUpdateDutyStatus: (item: any) => void;
  onOpenUpdateExpenseStatus: (item: any) => void;
  onOpenViewExpenses: (item: any) => void;
}

export function OutDutyTable({
  outDuties,
  loading,
  onOpenUpdateDutyStatus,
  onOpenUpdateExpenseStatus,
  onOpenViewExpenses,
}: OutDutyTableProps) {
  return (
    <div className="border border-gray-200 rounded-md overflow-x-auto bg-white">
      <Table>
        <TableHeader className="bg-gray-50 border-b border-gray-200">
          <TableRow>
            <TableHead className="text-xs font-bold text-gray-700">Emp ID</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Duration & Days</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Location & Reason</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Advance Amt</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Duty Status</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Expense Status</TableHead>
            <TableHead className="text-xs font-bold text-gray-700">Total Expense</TableHead>
            <TableHead className="text-xs font-bold text-gray-700 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {outDuties.map((item) => {
            const isDutyPending = item.out_duty_status === "PENDING";
            const isExpensePending = item.expense_status === "PENDING";
            const isDutyApproved = item.out_duty_status === "APPROVED";
            const hasExpenseDetails = Array.isArray(item.expense_details) && item.expense_details.length > 0;

            return (
              <TableRow key={item._id} className="hover:bg-gray-50/80">
                {/* Emp ID */}
                <TableCell className="text-xs font-semibold text-gray-900">
                  {item.emp_id}
                </TableCell>

                {/* Duration & Days */}
                <TableCell className="text-xs text-gray-700">
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {new Date(item.outDutyFrom).toLocaleDateString()} -{" "}
                      {new Date(item.outDutyTo).toLocaleDateString()}
                    </span>
                    <span className="text-[11px] text-gray-500">
                      {item.noOfDays} day{item.noOfDays > 1 ? "s" : ""}
                    </span>
                  </div>
                </TableCell>

                {/* Location & Reason */}
                <TableCell className="text-xs text-gray-700 max-w-[200px]">
                  <div className="flex flex-col">
                    <span className="font-medium text-gray-800 truncate" title={item.locationDetails}>
                      📍 {item.locationDetails}
                    </span>
                    <span className="text-[11px] text-gray-500 truncate" title={item.reason}>
                      {item.reason}
                    </span>
                  </div>
                </TableCell>

                {/* Advance Amount */}
                <TableCell className="text-xs font-medium text-gray-800">
                  <div>
                    <span>₹{item.avanceAmountRequired || 0}</span>
                    {item.avanceAmountRequirementReason && (
                      <span className="block text-[10px] text-gray-500 truncate max-w-[100px]" title={item.avanceAmountRequirementReason}>
                        {item.avanceAmountRequirementReason}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Duty Status */}
                <TableCell>
                  <StatusBadge status={item.out_duty_status} />
                </TableCell>

                {/* Expense Status */}
                <TableCell>
                  <StatusBadge status={item.expense_status} />
                </TableCell>

                {/* Total Expense */}
                <TableCell className="text-xs font-semibold text-gray-900">
                  ₹{item.totalExpense || 0}
                </TableCell>

                {/* Actions */}
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    {/* Update Duty Status (When out_duty_status is PENDING) */}
                    {isDutyPending && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenUpdateDutyStatus(item)}
                        className="h-7 text-[11px] px-2 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                        title="Update Duty Status"
                      >
                        <Edit3 className="h-3 w-3 mr-1" />
                        Update Duty
                      </Button>
                    )}

                    {/* Update Expense Status (When out_duty_status is APPROVED and expense_status is PENDING) */}
                    {isDutyApproved && isExpensePending && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenUpdateExpenseStatus(item)}
                        className="h-7 text-[11px] px-2 border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100"
                        title="Update Expense Status"
                      >
                        <CheckSquare className="h-3 w-3 mr-1" />
                        Update Expense
                      </Button>
                    )}

                    {/* View Expenses button */}
                    {hasExpenseDetails && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onOpenViewExpenses(item)}
                        className="h-7 text-[11px] px-2 text-gray-700 hover:bg-gray-100"
                        title="View Expenses"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Expenses ({item.expense_details.length})
                      </Button>
                    )}

                    {/* No action badge when none applicable */}
                    {!isDutyPending && !(isDutyApproved && isExpensePending) && !hasExpenseDetails && (
                      <span className="text-[11px] text-gray-400 font-normal">
                        No actions
                      </span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}

          {!loading && outDuties.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-10 text-xs text-gray-500">
                No Out Duty records found matching your filters.
              </TableCell>
            </TableRow>
          )}

          {loading && (
            <TableRow>
              <TableCell colSpan={8} className="text-center py-10 text-xs text-gray-500">
                Loading Out Duties...
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    APPROVED: {
      label: "APPROVED",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    REJECTED: {
      label: "REJECTED",
      className: "bg-rose-50 text-rose-700 border-rose-200",
    },
    PENDING: {
      label: "PENDING",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    },
  };

  const config = statusMap[status] || {
    label: status || "UNKNOWN",
    className: "bg-gray-50 text-gray-700 border-gray-200",
  };

  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${config.className}`}
    >
      {config.label}
    </span>
  );
}
