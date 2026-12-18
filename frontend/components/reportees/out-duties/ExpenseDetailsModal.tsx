"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, ExternalLink } from "lucide-react";

interface ExpenseDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  outDuty: any;
}

export function ExpenseDetailsModal({
  isOpen,
  onClose,
  outDuty,
}: ExpenseDetailsModalProps) {
  const expenseDetails = outDuty?.expense_details || [];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <FileText className="h-5 w-5 text-gray-600" />
            Expense Details for Out Duty #{outDuty?._id?.substring(0, 8)}
          </DialogTitle>
        </DialogHeader>

        {outDuty && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 p-3 rounded-md border text-xs text-gray-700 mb-2">
            <div>
              <span className="font-semibold block text-gray-500">Emp ID</span>
              <span className="font-medium text-gray-900">{outDuty.emp_id}</span>
            </div>
            <div>
              <span className="font-semibold block text-gray-500">Advance Required</span>
              <span className="font-medium text-gray-900">₹{outDuty.avanceAmountRequired || 0}</span>
            </div>
            <div>
              <span className="font-semibold block text-gray-500">Total Expense</span>
              <span className="font-medium text-gray-900">₹{outDuty.totalExpense || 0}</span>
            </div>
            <div>
              <span className="font-semibold block text-gray-500">Expense Status</span>
              <span className="font-medium text-gray-900">{outDuty.expense_status}</span>
            </div>
          </div>
        )}

        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead className="text-xs font-semibold">Expense Name</TableHead>
                <TableHead className="text-xs font-semibold">Amount</TableHead>
                <TableHead className="text-xs font-semibold">Date</TableHead>
                <TableHead className="text-xs font-semibold">Remarks</TableHead>
                <TableHead className="text-xs font-semibold text-right">Invoice</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenseDetails.map((item: any, idx: number) => (
                <TableRow key={item._id || idx}>
                  <TableCell className="text-xs font-medium text-gray-800">
                    {item.name}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-gray-900">
                    ₹{item.amount}
                  </TableCell>
                  <TableCell className="text-xs text-gray-600">
                    {item.date ? new Date(item.date).toLocaleDateString() : "N/A"}
                  </TableCell>
                  <TableCell className="text-xs text-gray-600">
                    {item.remarks || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-right">
                    {item.invoice?.url ? (
                      <a
                        href={item.invoice.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        View <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400">None</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}

              {expenseDetails.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-xs text-gray-500">
                    No expense items submitted.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" onClick={onClose} className="h-8 text-xs">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
