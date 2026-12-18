"use client";

import React from "react";
import { Clock, CheckCircle2, XCircle, DollarSign, Briefcase } from "lucide-react";

interface OutDutySummaryCardsProps {
  summary?: {
    out_duty_status?: {
      PENDING?: number;
      APPROVED?: number;
      REJECTED?: number;
    };
    expense_status?: {
      PENDING?: number;
      APPROVED?: number;
      REJECTED?: number;
    };
    totalExpense?: number;
  };
}

export function OutDutySummaryCards({ summary }: OutDutySummaryCardsProps) {
  const pendingDuty = summary?.out_duty_status?.PENDING || 0;
  const approvedDuty = summary?.out_duty_status?.APPROVED || 0;
  const rejectedDuty = summary?.out_duty_status?.REJECTED || 0;

  const pendingExpense = summary?.expense_status?.PENDING || 0;
  const approvedExpense = summary?.expense_status?.APPROVED || 0;
  const totalExpense = summary?.totalExpense || 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {/* Pending Duties Card */}
      <div className="bg-white border border-amber-200 rounded-md p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-amber-700">Pending Duties</span>
          <Clock className="h-4 w-4 text-amber-600" />
        </div>
        <div className="mt-2 text-xl font-bold text-amber-900">{pendingDuty}</div>
      </div>

      {/* Approved Duties Card */}
      <div className="bg-white border border-emerald-200 rounded-md p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-emerald-700">Approved Duties</span>
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        </div>
        <div className="mt-2 text-xl font-bold text-emerald-900">{approvedDuty}</div>
      </div>

      {/* Rejected Duties Card */}
      <div className="bg-white border border-rose-200 rounded-md p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-rose-700">Rejected Duties</span>
          <XCircle className="h-4 w-4 text-rose-600" />
        </div>
        <div className="mt-2 text-xl font-bold text-rose-900">{rejectedDuty}</div>
      </div>

      {/* Pending Expense Approvals */}
      <div className="bg-white border border-blue-200 rounded-md p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-blue-700">Pending Expenses</span>
          <Briefcase className="h-4 w-4 text-blue-600" />
        </div>
        <div className="mt-2 text-xl font-bold text-blue-900">{pendingExpense}</div>
      </div>

      {/* Total Expenses */}
      <div className="bg-white border border-gray-200 rounded-md p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-700">Total Expense</span>
          <DollarSign className="h-4 w-4 text-gray-600" />
        </div>
        <div className="mt-2 text-xl font-bold text-gray-900">₹{totalExpense}</div>
      </div>
    </div>
  );
}
