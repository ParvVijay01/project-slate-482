"use client";

import React, { useEffect, useState } from "react";
import { getMyReportees } from "@/server/reportees";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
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
import { UpdateLeavesModal } from "./UpdateLeavesModal";
import { UpdateShiftModal } from "./UpdateShiftModal";

export function ReporteesDashboard() {
  const [reportees, setReportees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const dispatch = useDispatch();
  
  // Using an explicit any here because AuthState might not have emp_id typed yet
  const emp_id = useSelector((state: RootState) => (state.auth as any).emp_id) || "cwn084"; // Fallback to prompt's example if not in Redux

  // Get reportees from Redux
  const reduxReportees = useSelector((state: RootState) => (state as any).reportees?.data || []);

  const [leavesModalOpen, setLeavesModalOpen] = useState(false);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [selectedReportee, setSelectedReportee] = useState<any>(null);

  const fetchReportees = async () => {
    try {
      setLoading(true);
      const res = await getMyReportees(emp_id);
      if (res?.success) {
        setReportees(res.data);
        dispatch(setReduxReportees(res.data)); // Save to Redux
      }
    } catch (error) {
      console.error("Failed to fetch reportees:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (emp_id) {
      // Always fetch on initial render for dashboard
      fetchReportees();
    }
  }, [emp_id]);

  const handleUpdateLeaves = (reportee: any) => {
    setSelectedReportee(reportee);
    setLeavesModalOpen(true);
  };

  const handleUpdateShift = (reportee: any) => {
    setSelectedReportee(reportee);
    setShiftModalOpen(true);
  };

  if (loading) {
    return <div className="p-4 text-center">Loading Reportees...</div>;
  }

  return (
    <div className="bg-white p-6 rounded-md shadow-sm">
      <h2 className="text-xl font-semibold mb-4">My Reportees</h2>
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>EMP ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Leaves (Total/Taken/Rem)</TableHead>
              <TableHead>WeekOff</TableHead>
              <TableHead>Shift</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportees.map((r) => (
              <TableRow key={r._id}>
                <TableCell className="font-medium">{r.emp_id}</TableCell>
                <TableCell className="capitalize">{r.username}</TableCell>
                <TableCell>{r.designation}</TableCell>
                <TableCell>
                  {r.totalLeaves} / {r.leavesTaken} / {r.leavesRemaining}
                </TableCell>
                <TableCell>{r.availableWeekOff}</TableCell>
                <TableCell>
                  {r.shiftDetails ? (
                    <span>
                      {r.shiftDetails.shiftTiming} ({r.shiftDetails.shiftStart} - {r.shiftDetails.shiftEnd})
                    </span>
                  ) : (
                    "N/A"
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUpdateLeaves(r)}
                    >
                      Update Leaves & WeekOff
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleUpdateShift(r)}
                    >
                      Update Shift
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {reportees.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                  No reportees found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <UpdateLeavesModal
        isOpen={leavesModalOpen}
        onClose={() => setLeavesModalOpen(false)}
        reportee={selectedReportee}
        onSuccess={fetchReportees}
      />

      <UpdateShiftModal
        isOpen={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        reportee={selectedReportee}
        onSuccess={fetchReportees}
      />
    </div>
  );
}
