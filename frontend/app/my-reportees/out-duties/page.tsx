"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import { getOutDutiesByEmpId } from "@/server/outDuty";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";

import { OutDutySummaryCards } from "@/components/reportees/out-duties/OutDutySummaryCards";
import { OutDutyTable } from "@/components/reportees/out-duties/OutDutyTable";
import { CreateOutDutyModal } from "@/components/reportees/out-duties/CreateOutDutyModal";
import { UpdateOutDutyStatusModal } from "@/components/reportees/out-duties/UpdateOutDutyStatusModal";
import { UpdateExpenseStatusModal } from "@/components/reportees/out-duties/UpdateExpenseStatusModal";
import { ExpenseDetailsModal } from "@/components/reportees/out-duties/ExpenseDetailsModal";

export default function OutDutiesPage() {
  const authState = useSelector((state: RootState) => state.auth as any);
  const defaultEmpId = authState.emp_id || "cwn072";
  const reduxReportees = useSelector(
    (state: RootState) => (state as any).reportees?.data || []
  );

  // Search & Filter States
  const [empIdInput, setEmpIdInput] = useState<string>(defaultEmpId);
  const [activeEmpId, setActiveEmpId] = useState<string>(defaultEmpId);
  const [outDutyStatus, setOutDutyStatus] = useState<string>("ALL");
  const [expenseStatus, setExpenseStatus] = useState<string>("ALL");

  // Data & Summary States
  const [outDuties, setOutDuties] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState<boolean>(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedDutyForDutyUpdate, setSelectedDutyForDutyUpdate] = useState<any>(null);
  const [selectedDutyForExpenseUpdate, setSelectedDutyForExpenseUpdate] = useState<any>(null);
  const [selectedDutyForViewExpenses, setSelectedDutyForViewExpenses] = useState<any>(null);

  // Sync default emp_id from auth when loaded
  useEffect(() => {
    if (authState.emp_id && !empIdInput) {
      setEmpIdInput(authState.emp_id);
      setActiveEmpId(authState.emp_id);
    }
  }, [authState.emp_id, empIdInput]);

  // Fetch Out Duties function
  const fetchOutDuties = useCallback(
    async (targetEmpId: string, page = 1) => {
      if (!targetEmpId.trim()) {
        toast.error("Please enter an Employee ID");
        return;
      }

      try {
        setLoading(true);
        const params: any = {
          page,
          limit: pagination.limit,
        };

        if (outDutyStatus !== "ALL") {
          params.out_duty_status = outDutyStatus;
        }

        if (expenseStatus !== "ALL") {
          params.expense_status = expenseStatus;
        }

        const res = await getOutDutiesByEmpId(targetEmpId.trim(), params);

        if (res?.success) {
          setOutDuties(res.data?.outDuties || []);
          if (res.data?.pagination) {
            setPagination(res.data.pagination);
          }
          if (res.data?.summary) {
            setSummary(res.data.summary);
          }
        } else {
          setOutDuties([]);
          toast.error(res?.message || "Failed to fetch out duties");
        }
      } catch (error: any) {
        console.error("Fetch out duties error:", error);
        setOutDuties([]);
        toast.error(error.response?.data?.message || "Failed to fetch out duties");
      } finally {
        setLoading(false);
      }
    },
    [outDutyStatus, expenseStatus, pagination.limit]
  );

  // Trigger search on mount and when activeEmpId changes
  useEffect(() => {
    if (activeEmpId) {
      fetchOutDuties(activeEmpId, 1);
    }
  }, [activeEmpId, outDutyStatus, expenseStatus, fetchOutDuties]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveEmpId(empIdInput);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-10">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-md border border-gray-200">
        <div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">
            Out Duty Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage, apply, and review employee out duty requests and expense status.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-brand-d hover:bg-brand-n text-white h-9 text-xs font-semibold px-4 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" /> Apply Out Duty
        </Button>
      </div>

      {/* Summary Metrics */}
      <OutDutySummaryCards summary={summary} />

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-md border border-gray-200 space-y-3">
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 items-end">
          {/* Emp ID Search */}
          <div className="space-y-1.5 lg:col-span-2">
            <Label className="text-xs font-semibold text-gray-700">
              Employee ID / Reportee
            </Label>
            <div className="flex gap-2">
              {reduxReportees.length > 0 ? (
                <select
                  value={empIdInput}
                  onChange={(e) => {
                    setEmpIdInput(e.target.value);
                    setActiveEmpId(e.target.value);
                  }}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-brand-d"
                >
                  {defaultEmpId && <option value={defaultEmpId}>Self ({defaultEmpId})</option>}
                  {reduxReportees.map((r: any) => (
                    <option key={r._id || r.emp_id} value={r.emp_id}>
                      {r.username} ({r.emp_id})
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  type="text"
                  placeholder="Enter Employee ID (e.g. cwn072)"
                  value={empIdInput}
                  onChange={(e) => setEmpIdInput(e.target.value)}
                  className="h-9 text-xs"
                />
              )}
              <Button
                type="submit"
                disabled={loading}
                className="h-9 px-3 bg-brand-d hover:bg-brand-n text-white text-xs"
              >
                <Search className="h-3.5 w-3.5 mr-1" /> Fetch
              </Button>
            </div>
          </div>

          {/* Out Duty Status Filter */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">
              Duty Status
            </Label>
            <select
              value={outDutyStatus}
              onChange={(e) => setOutDutyStatus(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-brand-d"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          {/* Expense Status Filter */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-gray-700">
              Expense Status
            </Label>
            <select
              value={expenseStatus}
              onChange={(e) => setExpenseStatus(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-brand-d"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>

          {/* Refresh Action */}
          <div>
            <Button
              type="button"
              variant="outline"
              onClick={() => fetchOutDuties(activeEmpId, pagination.page)}
              disabled={loading}
              className="h-9 text-xs w-full border-gray-300 hover:bg-gray-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>
        </form>
      </div>

      {/* Out Duty Data Table */}
      <OutDutyTable
        outDuties={outDuties}
        loading={loading}
        onOpenUpdateDutyStatus={(item) => setSelectedDutyForDutyUpdate(item)}
        onOpenUpdateExpenseStatus={(item) => setSelectedDutyForExpenseUpdate(item)}
        onOpenViewExpenses={(item) => setSelectedDutyForViewExpenses(item)}
      />

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-white p-3 rounded-md border border-gray-200 text-xs">
          <span className="text-gray-600 font-medium">
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchOutDuties(activeEmpId, pagination.page - 1)}
              disabled={pagination.page <= 1 || loading}
              className="h-8 text-xs px-2.5"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Previous
            </Button>

            <select
              value={pagination.page}
              onChange={(e) => fetchOutDuties(activeEmpId, Number(e.target.value))}
              disabled={loading}
              className="h-8 border rounded-md text-xs px-2 bg-white"
            >
              {Array.from({ length: pagination.totalPages }).map((_, i) => (
                <option key={i + 1} value={i + 1}>
                  Page {i + 1}
                </option>
              ))}
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchOutDuties(activeEmpId, pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages || loading}
              className="h-8 text-xs px-2.5"
            >
              Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <CreateOutDutyModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchOutDuties(activeEmpId, 1)}
        defaultEmpId={activeEmpId}
      />

      {selectedDutyForDutyUpdate && (
        <UpdateOutDutyStatusModal
          isOpen={!!selectedDutyForDutyUpdate}
          onClose={() => setSelectedDutyForDutyUpdate(null)}
          onSuccess={() => fetchOutDuties(activeEmpId, pagination.page)}
          outDuty={selectedDutyForDutyUpdate}
        />
      )}

      {selectedDutyForExpenseUpdate && (
        <UpdateExpenseStatusModal
          isOpen={!!selectedDutyForExpenseUpdate}
          onClose={() => setSelectedDutyForExpenseUpdate(null)}
          onSuccess={() => fetchOutDuties(activeEmpId, pagination.page)}
          outDuty={selectedDutyForExpenseUpdate}
        />
      )}

      {selectedDutyForViewExpenses && (
        <ExpenseDetailsModal
          isOpen={!!selectedDutyForViewExpenses}
          onClose={() => setSelectedDutyForViewExpenses(null)}
          outDuty={selectedDutyForViewExpenses}
        />
      )}
    </div>
  );
}