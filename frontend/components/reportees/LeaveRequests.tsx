"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import { getReporteesAndSelfLeaves, updateReporteeLeaveApplication, rejectLeaveApplication, getMyReportees } from "@/server/reportees";
import { setReportees as setReduxReportees } from "@/components/redux/reportees-slice";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import toast from "react-hot-toast";
import { CreateLeaveModal } from "./CreateLeaveModal";
// import { CreateLeaveModal } from "./CreateLeaveModal";

export function LeaveRequests() {
  const dispatch = useDispatch();

  const authState = useSelector((state: RootState) => state.auth as any);
  const user_id = authState._id; // Logged in user's mongo _id
  const emp_id = authState.emp_id || "cwn084"; // Logged in user's emp_id
  const userName = authState.userName || "Vishal Bala"; // For approvedBy

  const reduxReportees = useSelector((state: RootState) => (state as any).reportees?.data || []);
  const reduxFetched = useSelector((state: RootState) => (state as any).reportees?.fetched || false);

  const [reportees, setReportees] = useState<any[]>(reduxReportees);
  const [loadingReportees, setLoadingReportees] = useState(!reduxFetched);

  const [leaves, setLeaves] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalLeaves: 0 });
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterUser, setFilterUser] = useState<string>(user_id || "");
  const [leaveStatus, setLeaveStatus] = useState<string>("ALL");
  const [leaveTiming, setLeaveTiming] = useState<string>("ALL");
  const [leaveFlag, setLeaveFlag] = useState<string>("ALL");
  const [startDate, setStartDate] = useState(
    new Date(new Date().setDate(1)).toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<any>(null);
  const [actionStatus, setActionStatus] = useState("APPROVED");
  const [actionReason, setActionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchReportees = async () => {
      try {
        setLoadingReportees(true);
        const res = await getMyReportees(emp_id);
        if (res?.success) {
          setReportees(res.data);
          dispatch(setReduxReportees(res.data));
        }
      } catch (error) {
        console.error("Failed to fetch reportees:", error);
      } finally {
        setLoadingReportees(false);
      }
    };

    if (emp_id) {
      if (reduxFetched) {
        setReportees(reduxReportees);
        setLoadingReportees(false);
      } else {
        fetchReportees();
      }
    }
  }, [emp_id, reduxFetched, reduxReportees, dispatch]);

  const fetchLeaves = async (page = 1) => {
    try {
      setLoading(true);
      const filters: any = { page, limit: 20 };
      if (filterUser !== "ALL") filters.user = filterUser;
      if (leaveStatus !== "ALL") filters.leaveStatus = leaveStatus;
      if (leaveTiming !== "ALL") filters.leaveTiming = leaveTiming;
      if (leaveFlag !== "ALL") filters.LEAVE_FLAG = leaveFlag;
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;

      const res = await getReporteesAndSelfLeaves(filters);
      if (res?.success) {
        setLeaves(res.data || []);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      }
    } catch (error: any) {
      console.error("Failed to fetch leaves:", error);
      toast.error(error.response?.data?.message || "Failed to fetch leaves");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Fetch initially
    fetchLeaves(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openActionModal = (leave: any, defaultStatus: string = "APPROVED") => {
    setSelectedLeave(leave);
    setActionStatus(defaultStatus);
    setActionReason("");
    setActionModalOpen(true);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeave) return;

    setActionLoading(true);
    try {
      if (selectedLeave.leaveStatus === "PENDING") {
        await updateReporteeLeaveApplication(selectedLeave._id, {
          leaveStatus: actionStatus,
          leaveSanctionReason: actionReason || "NA",
          leaveApprovedBy: userName
        });
      } else if (selectedLeave.leaveStatus === "APPROVED" && actionStatus === "REJECTED") {
        await rejectLeaveApplication(selectedLeave._id, {
          leaveSanctionReason: actionReason || "NA",
          leaveApprovedBy: userName
        });
      }
      
      toast.success(`Leave ${actionStatus.toLowerCase()} successfully`);
      setActionModalOpen(false);
      fetchLeaves(pagination.page);
    } catch (error: any) {
      console.error("Failed to update leave:", error);
      toast.error(error.response?.data?.message || "Failed to update leave");
    } finally {
      setActionLoading(false);
    }
  };

  const getUserNameById = (userOrId: any) => {
    if (!userOrId) return "Unknown";
    const id = typeof userOrId === 'object' ? userOrId._id : userOrId;
    if (id === user_id) return "Self";
    const reportee = reportees.find(r => r._id === id);
    return reportee ? reportee.username : (typeof userOrId === 'object' ? userOrId.username || "Unknown" : "Unknown");
  };

  return (
    <div className="bg-white p-6 rounded-md shadow-sm space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Leave Requests</h2>
        <Button onClick={() => setIsCreateModalOpen(true)}>Apply Self Leave</Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 bg-gray-50 p-4 rounded-md border">
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">Employee</label>
          <select
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            {user_id && <option value={user_id}>Self</option>}
            {reportees.map((r) => (
              <option key={r._id} value={r._id}>{r.username}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">Status</label>
          <select
            value={leaveStatus}
            onChange={(e) => setLeaveStatus(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            <option value="ALL">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">Timing</label>
          <select
            value={leaveTiming}
            onChange={(e) => setLeaveTiming(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            <option value="ALL">All</option>
            <option value="FIRST_HALF_LEAVE">First Half</option>
            <option value="SECOND_HALF_LEAVE">Second Half</option>
            <option value="FULL_DAY_LEAVE">Full Day</option>
            <option value="MULTI_DAY_LEAVE">Multi Day</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">Flag</label>
          <select
            value={leaveFlag}
            onChange={(e) => setLeaveFlag(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            <option value="ALL">All</option>
            <option value="PAID_LEAVE">Paid Leave</option>
            <option value="UNPAID_LEAVE">Unpaid Leave</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">Start Date</label>
          <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="h-9" />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-500">End Date</label>
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="h-9" />
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={() => fetchLeaves(1)} disabled={loading}>
          {loading ? "Applying..." : "Apply Filters"}
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-md overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Leave Type</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Timing & Flag</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaves.map((leave) => {
              // Only reportee leaves can be approved/rejected.
              const leaveUserId = typeof leave.user === 'object' ? leave.user?._id : leave.user;
              const isSelf = user_id && leaveUserId === user_id;

              return (
                <TableRow key={leave._id}>
                  <TableCell className="font-medium">
                    {leave.user ? getUserNameById(leave.user) : "Self/Unknown"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs">{leave.typeOfLeave?.replace(/_/g, ' ')}</span>
                      <span className="text-gray-500 text-xs">Days: {leave.numberOfDays}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs">
                      <span>From: {new Date(leave.leaveFrom).toLocaleDateString()}</span>
                      <span>To: {new Date(leave.leaveTo).toLocaleDateString()}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col text-xs gap-1">
                      <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full w-fit">{leave.leaveTiming?.replace(/_/g, ' ')}</span>
                      <span className={`px-2 py-0.5 rounded-full w-fit ${leave.leaveFlag === 'PAID_LEAVE' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {leave.leaveFlag?.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate" title={leave.reason}>
                    {leave.reason}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={leave.leaveStatus} />
                  </TableCell>
                  <TableCell className="text-right">
                    {!isSelf && leave.leaveStatus === "PENDING" && (
                      <Button variant="outline" size="sm" onClick={() => openActionModal(leave, "APPROVED")}>
                        Take Action
                      </Button>
                    )}
                    {!isSelf && leave.leaveStatus === "APPROVED" && (
                      <Button variant="destructive" size="sm" onClick={() => openActionModal(leave, "REJECTED")}>
                        Reject
                      </Button>
                    )}
                    {(isSelf || (!isSelf && !['PENDING', 'APPROVED'].includes(leave.leaveStatus))) && (
                      <span className="text-xs text-gray-400">No Actions</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!loading && leaves.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                  No leave requests found.
                </TableCell>
              </TableRow>
            )}
            {loading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                  Loading leaves...
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalLeaves} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchLeaves(pagination.page - 1)}
              disabled={pagination.page === 1 || loading}
            >
              Previous
            </Button>
            <div className="flex items-center gap-1">
              <span className="text-sm">Jump to: </span>
              <select
                value={pagination.page}
                onChange={(e) => fetchLeaves(Number(e.target.value))}
                className="h-8 w-16 rounded-md border text-sm px-2"
                disabled={loading}
              >
                {Array.from({ length: pagination.totalPages }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>{i + 1}</option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchLeaves(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages || loading}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <CreateLeaveModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchLeaves(1)}
        empId={emp_id}
        userId={user_id}
      />

      <Dialog open={actionModalOpen} onOpenChange={(open) => !open && setActionModalOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Leave Status</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleActionSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Action</Label>
              <select
                value={actionStatus}
                onChange={(e) => setActionStatus(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              >
                {selectedLeave?.leaveStatus === "PENDING" && <option value="APPROVED">Approve</option>}
                <option value="REJECTED">Reject</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Reason / Remarks (Optional)</Label>
              <Input
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Reason for action"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setActionModalOpen(false)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button type="submit" disabled={actionLoading}>
                {actionLoading ? "Submitting..." : "Submit Action"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    APPROVED: { label: "Approved", className: "bg-green-100 text-green-800 border-green-200" },
    REJECTED: { label: "Rejected", className: "bg-red-100 text-red-800 border-red-200" },
    PENDING: { label: "Pending", className: "bg-orange-100 text-orange-800 border-orange-200" },
  };

  const config = statusMap[status] || { label: status, className: "bg-gray-100 text-gray-800" };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${config.className}`}>
      {config.label}
    </span>
  );
}
