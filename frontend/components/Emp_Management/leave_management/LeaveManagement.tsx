"use client";

import React, { useState, useCallback, useEffect } from "react";
import {
  getUsersForReportingManager,
  getLeaves,
  updateLeaveApplication,
} from "@/server/user";
import { useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import toast from "react-hot-toast";
import {
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  RefreshCw,
  User,
  FileText,
  AlertCircle,
  Eye,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

// ─── Types ──────────────────────────────────────────────────────────────────

interface LeaveApplication {
  _id: string;
  user: { _id: string; username?: string; emp_id?: string } | string;
  leaveFrom: string;
  leaveTo: string;
  reason: string;
  typeOfLeave: string;
  chargeHandOverTo?: string;
  leaveTiming: string;
  leaveFlag: string;
  numberOfDays: number;
  leaveApplicationDate: string;
  leaveStatus: string;
  leaveApprovedBy?: string;
  leaveSanctionReason?: string;
  leaveSanctionDate?: string | null;
}

interface UserOption {
  _id: string;
  username: string;
  role: string;
}

interface Filters {
  user: string;
  leaveTiming: string;
  leaveStatus: string;
  LEAVE_FLAG: string;
  startDate: string;
  endDate: string;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700 border-yellow-200",
    APPROVED: "bg-green-100 text-green-700 border-green-200",
    REJECTED: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${map[status] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}
    >
      {status}
    </span>
  );
};

// ─── Detail Modal ─────────────────────────────────────────────────────────────

const DetailModal = ({
  leave,
  onClose,
  onAction,
  actionLoading,
  loggedInUser,
}: {
  leave: LeaveApplication;
  onClose: () => void;
  onAction: (
    id: string,
    action: "APPROVED" | "REJECTED",
    leaveApprovedBy: string,
    leaveSanctionReason: string,
  ) => void;
  actionLoading: string | null;
  loggedInUser: string;
}) => {
  const user = typeof leave.user === "object" ? leave.user : null;
  const userName =
    user?.username ?? (typeof leave.user === "string" ? leave.user : "-");
  const empId = user?.emp_id ?? "-";
  const isPending = leave.leaveStatus === "PENDING";
  const isThisLoading = actionLoading === leave._id;

  const [approvedBy] = useState(loggedInUser);
  const [sanctionReason, setSanctionReason] = useState("");

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex gap-2 py-2.5 border-b border-gray-50 last:border-0">
      <span className="w-40 flex-shrink-0 text-xs text-gray-400 font-medium uppercase tracking-wide pt-0.5">
        {label}
      </span>
      <span className="text-sm text-gray-700 flex-1">{value}</span>
    </div>
  );

  const inputCls =
    "w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none transition-all duration-200 focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#0f7c89]/5">
          <div className="flex items-center gap-2.5">
            <div className="bg-[#0f7c89] p-1.5 rounded-lg">
              <CalendarDays className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-800">Leave Details</h2>
              <p className="text-xs text-gray-500">{userName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal body */}
        <div className="px-6 py-4">
          <Row
            label="Employee"
            value={<span className="font-semibold">{userName}</span>}
          />
          <Row label="Emp ID" value={empId} />
          <Row label="Leave From" value={fmt(leave.leaveFrom)} />
          <Row label="Leave To" value={fmt(leave.leaveTo)} />
          <Row
            label="No. of Days"
            value={<span className="font-semibold">{leave.numberOfDays}</span>}
          />
          <Row label="Timing" value={leave.leaveTiming.replace(/_/g, " ")} />
          <Row label="Type" value={leave.typeOfLeave} />
          <Row
            label="Leave Flag"
            value={
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#0f7c89]/10 text-[#0f7c89]">
                {leave.leaveFlag.replace(/_/g, " ")}
              </span>
            }
          />
          <Row
            label="Status"
            value={<StatusBadge status={leave.leaveStatus} />}
          />
          <Row label="Applied On" value={fmt(leave.leaveApplicationDate)} />
          {leave.chargeHandOverTo && (
            <Row label="Handover To" value={leave.chargeHandOverTo} />
          )}
          <Row label="Reason" value={leave.reason} />
          {leave.leaveApprovedBy &&
            leave.leaveApprovedBy !== "NOT APPROVED YET" && (
              <Row label="Approved By" value={leave.leaveApprovedBy} />
            )}
          {leave.leaveSanctionDate && (
            <Row label="Sanction Date" value={fmt(leave.leaveSanctionDate)} />
          )}
          {leave.leaveSanctionReason && leave.leaveSanctionReason !== "N/R" && (
            <Row label="Sanction Reason" value={leave.leaveSanctionReason} />
          )}
        </div>

        {/* Sanction inputs — only for pending */}
        {isPending && (
          <div className="px-6 pb-2 grid grid-cols-1 gap-3">
            <div className="h-px bg-gray-100" />
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Sanction Details
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Approved By
              </label>
              <input
                value={approvedBy}
                readOnly
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 outline-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Sanction Reason
              </label>
              <input
                value={sanctionReason}
                onChange={(e) => setSanctionReason(e.target.value)}
                placeholder="Enter sanction reason (optional)"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Modal footer */}
        {isPending && (
          <div className="px-6 py-4 flex gap-2">
            <button
              disabled={isThisLoading || !approvedBy.trim()}
              onClick={() =>
                onAction(
                  leave._id,
                  "APPROVED",
                  approvedBy,
                  sanctionReason || "N/A",
                )
              }
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-600 text-white text-xs font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="w-3.5 h-3.5" />
              {isThisLoading ? "Processing…" : "Accept"}
            </button>
            <button
              disabled={isThisLoading || !approvedBy.trim()}
              onClick={() =>
                onAction(
                  leave._id,
                  "REJECTED",
                  approvedBy,
                  sanctionReason || "N/A",
                )
              }
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="w-3.5 h-3.5" />
              {isThisLoading ? "Processing…" : "Reject"}
            </button>
            <button
              onClick={onClose}
              className="ml-auto flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        )}
        {!isPending && (
          <div className="px-6 pb-5 flex justify-end">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const LeaveManagement = () => {
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetched, setFetched] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [showFilters, setShowFilters] = useState(true);
  const loggedInUser = useSelector((state: RootState) => state.auth.username);

  const [selectedLeave, setSelectedLeave] = useState<LeaveApplication | null>(
    null,
  );

  useEffect(() => {
    getUsersForReportingManager()
      .then((res) => setUsers(res?.data ?? []))
      .catch(() => toast.error("Failed to load users."));
  }, []);

  const [filters, setFilters] = useState<Filters>({
    user: "",
    leaveTiming: "",
    leaveStatus: "",
    LEAVE_FLAG: "",
    startDate: "",
    endDate: "",
  });

  const handleFilterChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getLeaves(filters);
      setLeaves(data);
      setFetched(true);
    } catch {
      toast.error("Failed to fetch leave applications.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleAction = async (
    leaveId: string,
    action: "APPROVED" | "REJECTED",
    leaveApprovedBy: string,
    leaveSanctionReason: string,
  ) => {
    setActionLoading(leaveId);
    try {
      const updated = await updateLeaveApplication(
        leaveId,
        action,
        leaveApprovedBy,
        leaveSanctionReason,
      );
      toast.success(
        action === "APPROVED" ? "Leave approved." : "Leave rejected.",
      );
      setLeaves((prev) =>
        prev.map((l) =>
          l._id === leaveId ? { ...l, ...updated, user: l.user } : l,
        ),
      );
    } catch {
      toast.error("Failed to update leave status.");
    } finally {
      setActionLoading(null);
    }
  };

  const resetFilters = () => {
    setFilters({
      user: "",
      leaveTiming: "",
      leaveStatus: "",
      LEAVE_FLAG: "",
      startDate: "",
      endDate: "",
    });
  };

  const labelCls = "block text-xs font-medium text-gray-500 mb-1";
  const inputCls =
    "w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none transition-all duration-200 focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20 appearance-none";

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-[#0f7c89] p-2.5 rounded-xl shadow">
          <CalendarDays className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-800">Leave Management</h1>
          <p className="text-xs text-gray-500">
            View and manage employee leave applications
          </p>
        </div>
      </div>

      {/* Filters card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-6 overflow-hidden">
        <button
          onClick={() => setShowFilters((v) => !v)}
          className="w-full flex items-center gap-2 px-5 py-4 hover:bg-gray-50/60 transition-colors"
        >
          <Filter className="w-4 h-4 text-[#0f7c89]" />
          <h2 className="text-sm font-semibold text-gray-700">Filters</h2>
          <span className="text-xs text-gray-400">— All fields optional</span>
          <span className="ml-auto text-gray-400">
            {showFilters ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showFilters && (
          <div className="px-5 pb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* User */}
              <div>
                <label className={labelCls}>User</label>
                <select
                  name="user"
                  value={filters.user}
                  onChange={handleFilterChange}
                  className={inputCls}
                >
                  <option value="">All Users</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.username} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Leave Timing */}
              <div>
                <label className={labelCls}>Leave Timing</label>
                <select
                  name="leaveTiming"
                  value={filters.leaveTiming}
                  onChange={handleFilterChange}
                  className={inputCls}
                >
                  <option value="">All</option>
                  <option value="FULL_DAY_LEAVE">Full Day</option>
                  <option value="FIRST_HALF_LEAVE">First Half</option>
                  <option value="SECOND_HALF_LEAVE">Second Half</option>
                  <option value="MULTI_DAY_LEAVE">Multi Day</option>
                </select>
              </div>

              {/* Leave Status */}
              <div>
                <label className={labelCls}>Leave Status</label>
                <select
                  name="leaveStatus"
                  value={filters.leaveStatus}
                  onChange={handleFilterChange}
                  className={inputCls}
                >
                  <option value="">All</option>
                  <option value="PENDING">Pending</option>
                  <option value="APPROVED">Approved</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              {/* Leave Flag */}
              <div>
                <label className={labelCls}>Leave Flag</label>
                <select
                  name="LEAVE_FLAG"
                  value={filters.LEAVE_FLAG}
                  onChange={handleFilterChange}
                  className={inputCls}
                >
                  <option value="">All</option>
                  <option value="PAID_LEAVE">Paid Leave</option>
                  <option value="UNPAID_LEAVE">Unpaid Leave</option>
                </select>
              </div>

              {/* Start Date */}
              <div>
                <label className={labelCls}>Start Date</label>
                <input
                  type="date"
                  name="startDate"
                  value={filters.startDate}
                  onChange={handleFilterChange}
                  className={inputCls}
                />
              </div>

              {/* End Date */}
              <div>
                <label className={labelCls}>End Date</label>
                <input
                  type="date"
                  name="endDate"
                  value={filters.endDate}
                  onChange={handleFilterChange}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Action row */}
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                onClick={fetchLeaves}
                disabled={loading}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f7c89] text-white text-sm font-semibold hover:bg-[#139bab] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <FileText className="w-4 h-4" />
                )}
                {loading ? "Fetching…" : "Fetch Leaves"}
              </button>

              <button
                onClick={resetFilters}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {fetched && !loading && (
        <div className="mb-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#0f7c89]" />
          <span className="text-sm font-medium text-gray-600">
            {leaves.length} application{leaves.length !== 1 ? "s" : ""} found
          </span>
        </div>
      )}

      {loading && (
        <div className="flex justify-center items-center py-20">
          <RefreshCw className="w-6 h-6 text-[#0f7c89] animate-spin" />
        </div>
      )}

      {!loading && fetched && leaves.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="w-10 h-10 text-gray-300 mb-3" />
          <p className="text-gray-500 text-sm font-medium">
            No leave applications found.
          </p>
          <p className="text-gray-400 text-xs mt-1">
            Try adjusting or clearing the filters.
          </p>
        </div>
      )}

      {!loading && leaves.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#0f7c89]/8 border-b border-gray-100">
                  {[
                    "#",
                    "Employee",
                    "Emp ID",
                    "From",
                    "To",
                    "Days",
                    "Timing",
                    "Type",
                    "Flag",
                    "Status",
                    "Actions",
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-[11px] font-semibold text-[#0f7c89] uppercase tracking-wide whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave, idx) => {
                  const user =
                    typeof leave.user === "object" ? leave.user : null;
                  const userName =
                    user?.username ??
                    (typeof leave.user === "string" ? leave.user : "-");
                  const empId = user?.emp_id ?? "-";
                  const isPending = leave.leaveStatus === "PENDING";
                  const isThisLoading = actionLoading === leave._id;

                  return (
                    <tr
                      key={leave._id}
                      className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors"
                    >
                      <td className="px-4 py-3 text-gray-400 text-xs">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="bg-[#0f7c89] p-1 rounded-md flex-shrink-0">
                            <User className="w-3 h-3 text-white" />
                          </div>
                          <span className="font-medium text-gray-700 whitespace-nowrap">
                            {userName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        {empId}
                      </td>
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                        {new Date(leave.leaveFrom).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                        {new Date(leave.leaveTo).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-gray-700">
                        {leave.numberOfDays}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {leave.leaveTiming.replace(/_/g, " ")}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {leave.typeOfLeave}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#0f7c89]/10 text-[#0f7c89]">
                          {leave.leaveFlag.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={leave.leaveStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedLeave(leave)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0f7c89] text-[#0f7c89] text-xs font-semibold hover:bg-[#0f7c89]/5 transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selectedLeave && (
        <DetailModal
          leave={selectedLeave}
          onClose={() => setSelectedLeave(null)}
          loggedInUser={loggedInUser}
          onAction={async (id, action, approvedBy, sanctionReason) => {
            await handleAction(id, action, approvedBy, sanctionReason);
            setSelectedLeave((prev) =>
              prev
                ? {
                    ...prev,
                    leaveStatus: action,
                    leaveApprovedBy: approvedBy,
                    leaveSanctionReason: sanctionReason,
                  }
                : null,
            );
          }}
          actionLoading={actionLoading}
        />
      )}
    </div>
  );
};

export default LeaveManagement;
