import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FeesDueDate } from "@/types/FeesDueDates";
import { AlertCircle, Phone } from "lucide-react";

interface DueDateTableProps {
  records: FeesDueDate[];
  loading: boolean;
}

const getDueDateStatus = (dueDate: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0)
    return { label: "Overdue", className: "bg-red-100 text-red-700" };
  if (diffDays === 0)
    return { label: "Due Today", className: "bg-orange-100 text-orange-700" };
  if (diffDays <= 3)
    return {
      label: `${diffDays}d left`,
      className: "bg-yellow-100 text-yellow-700",
    };
  return {
    label: `${diffDays}d left`,
    className: "bg-green-100 text-green-700",
  };
};

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const DueDateTable = ({ records, loading }: DueDateTableProps) => {
  if (loading) {
    return (
      <div className="w-full">
        <div className="animate-pulse space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 bg-gray-100 rounded-md w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!records.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400 gap-3">
        <AlertCircle size={40} strokeWidth={1.5} />
        <p className="text-sm font-medium">No upcoming due dates found</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-gray-100">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50 text-xs uppercase tracking-wide">
            <TableHead className="font-semibold text-gray-500 py-3">
              Roll No
            </TableHead>
            <TableHead className="font-semibold text-gray-500">
              Student
            </TableHead>
            <TableHead className="font-semibold text-gray-500">
              Contact
            </TableHead>
            <TableHead className="font-semibold text-gray-500">
              Course / Batch
            </TableHead>
            <TableHead className="font-semibold text-gray-500">
              Session
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-right">
              Final Fees
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-right">
              Paid
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-right">
              Pending
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-right">
              Installment Amount
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-center">
              Due Date
            </TableHead>
            <TableHead className="font-semibold text-gray-500 text-center">
              Status
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const status = getDueDateStatus(record.dueDate);
            return (
              <TableRow
                key={record._id}
                className="hover:bg-gray-50 transition-colors text-sm"
              >
                <TableCell className="font-medium text-gray-700">
                  #{record.studentRollNo}
                </TableCell>
                <TableCell className="text-gray-800 font-medium">
                  {record.name}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-0.5 text-xs text-gray-600">
                    <span className="flex items-center gap-1">
                      <Phone size={11} className="text-gray-400" />
                      {record.contact}
                    </span>
                    {record.parentContact && (
                      <span className="flex items-center gap-1 text-gray-400">
                        <Phone size={11} />
                        {record.parentContact}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-0.5 text-xs">
                    <span className="font-medium text-gray-700">
                      {record.course}
                    </span>
                    <span className="text-gray-400">{record.batch}</span>
                  </div>
                </TableCell>
                <TableCell className="text-gray-600 text-xs">
                  {record.sessionYear}
                </TableCell>
                <TableCell className="text-right text-gray-700 font-medium">
                  {formatCurrency(record.finalFees)}
                </TableCell>
                <TableCell className="text-right text-green-600 font-medium">
                  {formatCurrency(record.paidAmount)}
                </TableCell>
                <TableCell className="text-right text-red-500 font-medium">
                  {formatCurrency(record.pendingAmount)}
                </TableCell>
                <TableCell className="text-right text-blue-500 text-xs">
                  {formatCurrency(record.installmentAmount ?? 0)}
                </TableCell>
                <TableCell className="text-center text-xs text-gray-600">
                  {formatDate(record.dueDate)}
                </TableCell>
                <TableCell className="text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

export default DueDateTable;
