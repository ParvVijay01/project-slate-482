"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import {
  getMyReportees,
  getShiftsByEmpId,
  deleteShift,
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
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, RefreshCw, Search, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { UpdateShiftModal } from "./UpdateShiftModal";

const formatDate = (value?: string) =>
  value ? new Date(value).toDateString() : "—";

function ShiftTable({
  title,
  shifts,
  allowActions,
  onEdit,
  onDelete,
}: {
  title: string;
  shifts: any[];
  allowActions?: boolean;
  onEdit?: (shift: any) => void;
  onDelete?: (shift: any) => void;
}) {
  return (
    <div className="bg-white rounded-md border border-gray-200">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Shift Type</TableHead>
            <TableHead>Timing</TableHead>
            <TableHead>Working Hours</TableHead>
            <TableHead>Start Date</TableHead>
            <TableHead>End Date</TableHead>
            {allowActions && (
              <TableHead className="text-right">Actions</TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shifts.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={allowActions ? 6 : 5}
                className="text-center text-sm text-gray-500 py-6"
              >
                No shifts found
              </TableCell>
            </TableRow>
          ) : (
            shifts.map((shift) => (
              <TableRow key={shift._id}>
                <TableCell>
                  <Badge variant="secondary">
                    {shift.shiftDetails?.shiftTiming || "—"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {shift.shiftDetails?.shiftStart} -{" "}
                  {shift.shiftDetails?.shiftEnd}
                </TableCell>
                <TableCell className="text-sm">
                  {shift.shiftDetails?.workingHours ?? "—"} hrs
                </TableCell>
                <TableCell className="text-sm">
                  {formatDate(shift.shiftDetails?.startDate)}
                </TableCell>
                <TableCell className="text-sm">
                  {formatDate(shift.shiftDetails?.endDate)}
                </TableCell>
                {allowActions && (
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => onEdit?.(shift)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 text-red-600 hover:text-red-700"
                        onClick={() => onDelete?.(shift)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function ReporteeShifts() {
  const dispatch = useDispatch();

  const authEmpId =
    useSelector((state: RootState) => (state.auth as any).emp_id) || "cwn072";
  const reduxReportees = useSelector(
    (state: RootState) => (state as any).reportees?.data || [],
  );
  const reduxFetched = useSelector(
    (state: RootState) => (state as any).reportees?.fetched || false,
  );

  const [reportees, setReportees] = useState<any[]>(reduxReportees);
  const [empIdInput, setEmpIdInput] = useState<string>(authEmpId);
  const [activeEmpId, setActiveEmpId] = useState<string>(authEmpId);

  const [todayShifts, setTodayShifts] = useState<any[]>([]);
  const [upcomingShifts, setUpcomingShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [selectedShiftForEdit, setSelectedShiftForEdit] = useState<any>(null);
  const [selectedShiftForDelete, setSelectedShiftForDelete] =
    useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const MAX_UPCOMING_SHIFTS = 7;

  useEffect(() => {
    const fetchReportees = async () => {
      try {
        const res = await getMyReportees(authEmpId);
        if (res?.success) {
          setReportees(res.data);
          dispatch(setReduxReportees(res.data));
        }
      } catch (error) {
        console.error("Failed to fetch reportees:", error);
      }
    };

    if (authEmpId) {
      if (reduxFetched) {
        setReportees(reduxReportees);
      } else {
        fetchReportees();
      }
    }
  }, [authEmpId, reduxFetched, reduxReportees, dispatch]);

  const fetchShifts = useCallback(async (targetEmpId: string) => {
    if (!targetEmpId?.trim()) {
      toast.error("Please enter an Employee ID");
      return;
    }

    try {
      setLoading(true);
      const res = await getShiftsByEmpId(targetEmpId.trim());
      if (res?.success) {
        setTodayShifts(res.data?.today || []);
        setUpcomingShifts(res.data?.upcomming || []);
      } else {
        setTodayShifts([]);
        setUpcomingShifts([]);
        toast.error(res?.message || "Failed to fetch shifts");
      }
    } catch (error: any) {
      console.error("Fetch shifts error:", error);
      setTodayShifts([]);
      setUpcomingShifts([]);
      toast.error(error.response?.data?.message || "Failed to fetch shifts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeEmpId) {
      fetchShifts(activeEmpId);
    }
  }, [activeEmpId, fetchShifts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveEmpId(empIdInput);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedShiftForDelete) return;
    try {
      setDeleting(true);
      const res = await deleteShift(selectedShiftForDelete._id);
      if (res?.success !== false) {
        toast.success("Shift deleted successfully");
        fetchShifts(activeEmpId);
      } else {
        toast.error(res?.message || "Failed to delete shift");
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to delete shift");
    } finally {
      setDeleting(false);
      setSelectedShiftForDelete(null);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-md border border-gray-200">
        <div>
          <h1 className="text-xl font-bold text-gray-800 tracking-tight">
            Shift Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            View today's and upcoming shifts of your reportees.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          disabled={
            !activeEmpId || upcomingShifts.length >= MAX_UPCOMING_SHIFTS
          }
          title={
            upcomingShifts.length >= MAX_UPCOMING_SHIFTS
              ? `Maximum of ${MAX_UPCOMING_SHIFTS} upcoming shifts reached`
              : undefined
          }
          className="bg-brand-d hover:bg-brand-n text-white h-9 text-xs font-semibold px-4 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" /> Create Shift
        </Button>
      </div>

      <div className="bg-white p-4 rounded-md border border-gray-200">
        <form
          onSubmit={handleSearch}
          className="flex flex-col sm:flex-row gap-3 sm:items-end"
        >
          <div className="space-y-1.5 flex-1">
            <label className="text-xs font-semibold text-gray-700">
              Employee ID / Reportee
            </label>
            <div className="flex gap-2">
              {reportees.length > 0 ? (
                <select
                  value={empIdInput}
                  onChange={(e) => {
                    setEmpIdInput(e.target.value);
                    setActiveEmpId(e.target.value);
                  }}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-brand-d"
                >
                  {authEmpId && (
                    <option value={authEmpId}>Self ({authEmpId})</option>
                  )}
                  {reportees.map((r: any) => (
                    <option key={r._id || r.emp_id} value={r.emp_id}>
                      {r.username} ({r.emp_id})
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  placeholder="Enter Employee ID (e.g. cwn072)"
                  value={empIdInput}
                  onChange={(e) => setEmpIdInput(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-brand-d"
                />
              )}
              <Button
                type="submit"
                disabled={loading}
                className="h-9 px-3 bg-brand-d hover:bg-brand-n text-white text-xs"
              >
                <Search className="h-3.5 w-3.5 mr-1" /> Fetch
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => fetchShifts(activeEmpId)}
                disabled={loading}
                className="h-9 text-xs border-gray-300 hover:bg-gray-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>
        </form>
      </div>

      <ShiftTable title="Today's Shift" shifts={todayShifts} />

      <ShiftTable
        title={`Upcoming Shifts (${upcomingShifts.length}/${MAX_UPCOMING_SHIFTS})`}
        shifts={upcomingShifts}
        allowActions
        onEdit={(shift) => setSelectedShiftForEdit(shift)}
        onDelete={(shift) => setSelectedShiftForDelete(shift)}
      />

      {selectedShiftForEdit && (
        <UpdateShiftModal
          isOpen={!!selectedShiftForEdit}
          onClose={() => setSelectedShiftForEdit(null)}
          reportee={{
            emp_id: selectedShiftForEdit.emp_id,
            shiftDetails: selectedShiftForEdit.shiftDetails,
          }}
          shiftId={selectedShiftForEdit._id}
          onSuccess={() => fetchShifts(activeEmpId)}
        />
      )}

      {isCreateModalOpen && (
        <UpdateShiftModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          reportee={{}}
          reportees={reportees}
          selfEmpId={authEmpId}
          existingShifts={upcomingShifts}
          existingShiftsEmpId={activeEmpId}
          maxUpcoming={MAX_UPCOMING_SHIFTS}
          onSuccess={() => fetchShifts(activeEmpId)}
        />
      )}

      <AlertDialog
        open={!!selectedShiftForDelete}
        onOpenChange={(open) => !open && setSelectedShiftForDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Shift</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this upcoming shift? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
