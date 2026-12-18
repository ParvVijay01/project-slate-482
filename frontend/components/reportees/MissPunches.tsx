"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import {
  getMissPunchData,
  updateMissPunch,
  getMyReportees,
} from "@/server/reportees";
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
import { CreateMissPunchModal } from "./CreateMissPunchModal";
// import { CreateMissPunchModal } from "./CreateMissPunchModal";

export function MissPunches() {
  const dispatch = useDispatch();

  const authState = useSelector((state: RootState) => state.auth as any);
  const self_emp_id = authState.emp_id || "cwn084"; // Logged in user's emp_id
  const user_id = authState._id; // Logged in user's mongo _id

  const reduxReportees = useSelector(
    (state: RootState) => (state as any).reportees?.data || [],
  );
  const reduxFetched = useSelector(
    (state: RootState) => (state as any).reportees?.fetched || false,
  );

  const [reportees, setReportees] = useState<any[]>(reduxReportees);
  const [loadingReportees, setLoadingReportees] = useState(!reduxFetched);

  const [missPunches, setMissPunches] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    totalPages: 1,
    total: 0,
  });
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterEmpId, setFilterEmpId] = useState<string>(self_emp_id);
  const [status, setStatus] = useState<string>("ALL");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [selectedMissPunch, setSelectedMissPunch] = useState<any>(null);
  const [actionStatus, setActionStatus] = useState("APPROVED");
  const [actionRemark, setActionRemark] = useState("");
  const [actionPresentStatus, setActionPresentStatus] = useState("P");
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const fetchReportees = async () => {
      try {
        setLoadingReportees(true);
        const res = await getMyReportees(self_emp_id);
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

    if (self_emp_id) {
      if (reduxFetched) {
        setReportees(reduxReportees);
        setLoadingReportees(false);
      } else {
        fetchReportees();
      }
    }
  }, [self_emp_id, reduxFetched, reduxReportees, dispatch]);

  const fetchMissPunches = async (page = 1) => {
    try {
      setLoading(true);
      const filters: any = { page, limit: 10 };
      if (status !== "ALL") filters.status = status;

      const res = await getMissPunchData(filterEmpId, filters);
      if (res?.success) {
        setMissPunches(res.data?.mispunchData || []);
        if (res.data?.pagination) {
          setPagination(res.data.pagination);
        }
      } else {
        // Fallback for API failure format differences
        setMissPunches([]);
      }
    } catch (error: any) {
      console.error("Failed to fetch miss punches:", error);
      toast.error(
        error.response?.data?.message || "Failed to fetch miss punches",
      );
      setMissPunches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (filterEmpId) {
      fetchMissPunches(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterEmpId]);

  const openActionModal = (
    missPunch: any,
    defaultStatus: string = "APPROVED",
  ) => {
    setSelectedMissPunch(missPunch);
    setActionStatus(defaultStatus);
    setActionRemark(missPunch.remark !== "N/A" ? missPunch.remark : "");
    setActionPresentStatus("P");
    setActionModalOpen(true);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMissPunch) return;

    setActionLoading(true);
    try {
      // presentStatus only applies when approving; "P"|"HD"|"WO"|"WO/W"|"HO/W"
      const payload: any = {
        emp_id: selectedMissPunch.emp_id,
        remark: actionRemark || "N/A",
        status: actionStatus,
      };
      if (actionStatus === "APPROVED") {
        payload.presentStatus = actionPresentStatus;
      }

      await updateMissPunch(selectedMissPunch._id, payload);

      toast.success(`Miss punch ${actionStatus.toLowerCase()} successfully`);
      setActionModalOpen(false);
      fetchMissPunches(pagination.page);
    } catch (error: any) {
      console.error("Failed to update miss punch:", error);
      toast.error(
        error.response?.data?.message || "Failed to update miss punch",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const getUserNameByEmpId = (empId: string) => {
    if (empId === self_emp_id) return "Self";
    const reportee = reportees.find((r) => r.emp_id === empId);
    return reportee ? reportee.username : "Unknown";
  };

  return (
    <div className="bg-white p-6 rounded-md shadow-sm space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Miss Punches</h2>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          Add Miss Punch
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4 bg-gray-50 p-4 rounded-md border items-end flex-wrap">
        <div className="space-y-2 w-48">
          <label className="text-xs font-medium text-gray-500">Employee</label>
          <select
            value={filterEmpId}
            onChange={(e) => setFilterEmpId(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            {self_emp_id && <option value={self_emp_id}>Self</option>}
            {reportees.map((r) => (
              <option key={r.emp_id} value={r.emp_id}>
                {r.username} ({r.emp_id})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2 w-48">
          <label className="text-xs font-medium text-gray-500">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
          >
            <option value="ALL">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        <Button
          onClick={() => fetchMissPunches(1)}
          disabled={loading}
          className="h-9"
        >
          {loading ? "Applying..." : "Apply Filters"}
        </Button>
      </div>

      {/* Table */}
      <div className="border rounded-md overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-50">
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Miss Punch Date</TableHead>
              <TableHead>In Time</TableHead>
              <TableHead>Out Time</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Remark</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {missPunches.map((mp) => {
              const isSelf = mp.emp_id === self_emp_id;

              return (
                <TableRow key={mp._id}>
                  <TableCell className="font-medium">
                    {mp.emp_id ? getUserNameByEmpId(mp.emp_id) : "Unknown"}
                    <div className="text-xs text-gray-500">{mp.emp_id}</div>
                  </TableCell>
                  <TableCell>
                    {new Date(mp.dateOfmisPunch).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full text-xs font-medium border border-blue-200 whitespace-nowrap">
                      {mp.inTime?.time} {mp.inTime?.meridiem}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full text-xs font-medium border border-purple-200 whitespace-nowrap">
                      {mp.outTime?.time} {mp.outTime?.meridiem}
                    </span>
                  </TableCell>
                  <TableCell
                    className="max-w-[150px] truncate"
                    title={mp.reason}
                  >
                    {mp.reason}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={mp.status} />
                  </TableCell>
                  <TableCell
                    className="max-w-[150px] truncate"
                    title={mp.remark}
                  >
                    {mp.remark}
                  </TableCell>
                  <TableCell className="text-right">
                    {!isSelf && mp.status === "PENDING" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openActionModal(mp, "APPROVED")}
                      >
                        Update Status
                      </Button>
                    )}
                    {(isSelf || (!isSelf && mp.status !== "PENDING")) && (
                      <span className="text-xs text-gray-400">No Actions</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!loading && missPunches.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center h-24 text-muted-foreground"
                >
                  No miss punch records found.
                </TableCell>
              </TableRow>
            )}
            {loading && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center h-24 text-muted-foreground"
                >
                  Loading miss punches...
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
            Showing page {pagination.page} of {pagination.totalPages} (
            {pagination.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMissPunches(pagination.page - 1)}
              disabled={pagination.page === 1 || loading}
            >
              Previous
            </Button>
            <div className="flex items-center gap-1">
              <span className="text-sm">Jump to: </span>
              <select
                value={pagination.page}
                onChange={(e) => fetchMissPunches(Number(e.target.value))}
                className="h-8 w-16 rounded-md border text-sm px-2"
                disabled={loading}
              >
                {Array.from({ length: pagination.totalPages }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMissPunches(pagination.page + 1)}
              disabled={pagination.page === pagination.totalPages || loading}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <CreateMissPunchModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchMissPunches(1)}
        empId={self_emp_id}
      />

      <Dialog
        open={actionModalOpen}
        onOpenChange={(open) => !open && setActionModalOpen(false)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Miss Punch Status</DialogTitle>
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
                {selectedMissPunch?.status === "PENDING" && (
                  <option value="APPROVED">Approve</option>
                )}
                <option value="REJECTED">Reject</option>
              </select>
            </div>
            {actionStatus === "APPROVED" && (
              <div className="space-y-2">
                <Label>Present Status</Label>
                <select
                  value={actionPresentStatus}
                  onChange={(e) => setActionPresentStatus(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                >
                  <option value="P">Present (P)</option>
                  <option value="HD">Half Day (HD)</option>
                  <option value="WO">Week Off (WO)</option>
                  <option value="WO/W">Week Off Worked (WO/W)</option>
                  <option value="HO/W">Holiday Worked (HO/W)</option>
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label>Remark</Label>
              <Input
                required
                value={actionRemark}
                onChange={(e) => setActionRemark(e.target.value)}
                placeholder="Reason or remark for action"
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActionModalOpen(false)}
                disabled={actionLoading}
              >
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
    APPROVED: {
      label: "Approved",
      className: "bg-green-100 text-green-800 border-green-200",
    },
    REJECTED: {
      label: "Rejected",
      className: "bg-red-100 text-red-800 border-red-200",
    },
    PENDING: {
      label: "Pending",
      className: "bg-orange-100 text-orange-800 border-orange-200",
    },
  };

  const config = statusMap[status] || {
    label: status,
    className: "bg-gray-100 text-gray-800",
  };

  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium border ${config.className}`}
    >
      {config.label}
    </span>
  );
}
