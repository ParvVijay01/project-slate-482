"use client";

import React, { useEffect, useState } from "react";
import {
  getMyReportees,
  getEmployeeAttendanceReport,
} from "@/server/reportees";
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
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import toast from "react-hot-toast";
import { RegularizeAttendanceModal } from "./RegularizeAttendanceModal";

export function SingleEmployeeAttendanceView() {
  const dispatch = useDispatch();

  const reduxReportees = useSelector(
    (state: RootState) => (state as any).reportees?.data || [],
  );
  const reduxFetched = useSelector(
    (state: RootState) => (state as any).reportees?.fetched || false,
  );
  const emp_id =
    useSelector((state: RootState) => (state.auth as any).emp_id) || "cwn084"; // Fallback to prompt's example if not in Redux

  const [reportees, setReportees] = useState<any[]>(reduxReportees);
  const [selectedEmp, setSelectedEmp] = useState(emp_id);
  const [startDate, setStartDate] = useState(
    new Date(new Date().setDate(1)).toISOString().split("T")[0], // First day of current month
  );
  const [endDate, setEndDate] = useState(
    new Date().toISOString().split("T")[0], // Today
  );

  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [loadingReportees, setLoadingReportees] = useState(!reduxFetched);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  const [isRegularizeModalOpen, setIsRegularizeModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  useEffect(() => {
    const fetchReportees = async () => {
      try {
        setLoadingReportees(true);
        const res = await getMyReportees(emp_id);
        if (res?.success) {
          setReportees(res.data);
          dispatch(setReduxReportees(res.data));
          // Default is already emp_id, no need to overwrite with first reportee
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
        // Default is already emp_id
        setLoadingReportees(false);
      } else {
        fetchReportees();
      }
    }
  }, [emp_id, reduxFetched, reduxReportees, dispatch]);

  const handleFetchAttendance = async () => {
    if (!selectedEmp) {
      toast.error("Please select an employee");
      return;
    }
    if (!startDate || !endDate) {
      toast.error("Please select both start and end dates");
      return;
    }

    try {
      setLoadingAttendance(true);
      const res = await getEmployeeAttendanceReport(
        selectedEmp,
        startDate,
        endDate,
      );
      if (res?.success) {
        setAttendanceData(res);
        toast.success("Attendance report fetched successfully");
      }
    } catch (error: any) {
      console.error("Failed to fetch attendance:", error);
      toast.error(
        error.response?.data?.message || "Failed to fetch attendance",
      );
      setAttendanceData(null);
    } finally {
      setLoadingAttendance(false);
    }
  };

  if (loadingReportees) {
    return <div className="p-4 text-center">Loading Data...</div>;
  }

  const records = attendanceData?.attendanceRecords || [];

  // Extract dates for calendar modifiers
  const presentDates = records
    .filter((r: any) => r.presentStatus === "P")
    .map((r: any) => new Date(r.date));
  const absentDates = records
    .filter((r: any) => r.presentStatus === "A")
    .map((r: any) => new Date(r.date));
  const woDates = records
    .filter((r: any) => r.presentStatus === "WO")
    .map((r: any) => new Date(r.date));
  const misDates = records
    .filter((r: any) => r.presentStatus === "MIS")
    .map((r: any) => new Date(r.date));
  const hdDates = records
    .filter((r: any) => r.presentStatus === "HD" || r.presentStatus === "HDPL")
    .map((r: any) => new Date(r.date));

  return (
    <div className="bg-white p-6 rounded-md shadow-sm space-y-6">
      <div className="flex flex-wrap gap-4 items-end bg-gray-50 p-4 rounded-md border">
        <div className="space-y-2 flex-1 min-w-[200px]">
          <label className="text-sm font-medium">Select Reportee</label>
          <select
            value={selectedEmp}
            onChange={(e) => setSelectedEmp(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value={emp_id}>Self Attendance ({emp_id})</option>
            {reportees.map((r) => (
              <option key={r._id} value={r.emp_id}>
                {r.username} ({r.emp_id})
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">Start Date</label>
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">End Date</label>
          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div>
          <Button
            onClick={handleFetchAttendance}
            disabled={loadingAttendance || reportees.length === 0}
          >
            {loadingAttendance ? "Fetching..." : "Get Attendance"}
          </Button>
        </div>
      </div>

      {attendanceData && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <SummaryCard
              title="Total Records"
              value={
                attendanceData.attendanceSummary?.totalAttendanceRecords || 0
              }
            />
            <SummaryCard
              title="Present"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.PRESENT || 0
              }
              className="bg-green-50 border-green-200 text-green-700"
            />
            <SummaryCard
              title="Absent"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.ABSENT || 0
              }
              className="bg-red-50 border-red-200 text-red-700"
            />
            <SummaryCard
              title="Week Off"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.WEEK_OFF || 0
              }
              className="bg-gray-50 border-gray-200 text-gray-700"
            />
            <SummaryCard
              title="Mis Punch"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.MIS_PUNCH || 0
              }
              className="bg-orange-50 border-orange-200 text-orange-700"
            />
            <SummaryCard
              title="Half Day (Paid)"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.HALF_DAY_PAID_LEAVE || 0
              }
              className="bg-blue-50 border-blue-200 text-blue-700"
            />
            <SummaryCard
              title="Half Day (Unpaid)"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.HALF_DAY_UNPAID_LEAVE || 0
              }
            />
            <SummaryCard
              title="Holiday"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.HOLIDAY || 0
              }
            />
            <SummaryCard
              title="Paid Leave"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.PAID_LEAVE || 0
              }
            />
            <SummaryCard
              title="Unpaid Leave"
              value={
                attendanceData.attendanceSummary?.allAttendanceStatuses
                  ?.UNPAID_LEAVE || 0
              }
            />
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Calendar View */}
            <div className="bg-white p-4 rounded-md border shadow-sm flex flex-col items-center min-w-fit">
              <h3 className="font-semibold text-gray-700 mb-2">
                Calendar View
              </h3>
              <Calendar
                mode="multiple"
                selected={[]} // Disable actual selection, just display
                month={new Date(startDate)}
                modifiers={{
                  present: presentDates,
                  absent: absentDates,
                  wo: woDates,
                  mis: misDates,
                  hd: hdDates,
                }}
                modifiersStyles={{
                  present: {
                    backgroundColor: "#dcfce7",
                    color: "#166534",
                    fontWeight: "bold",
                  },
                  absent: {
                    backgroundColor: "#fee2e2",
                    color: "#991b1b",
                    fontWeight: "bold",
                  },
                  wo: {
                    backgroundColor: "#f3f4f6",
                    color: "#374151",
                    fontWeight: "bold",
                  },
                  mis: {
                    backgroundColor: "#ffedd5",
                    color: "#9a3412",
                    fontWeight: "bold",
                  },
                  hd: {
                    backgroundColor: "#dbeafe",
                    color: "#1e40af",
                    fontWeight: "bold",
                  },
                }}
                className="rounded-md border p-3 pointer-events-none"
              />
              <div className="flex flex-wrap gap-2 mt-4 text-xs w-full justify-center">
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-green-100 border border-green-300 rounded-sm"></div>{" "}
                  Present
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-red-100 border border-red-300 rounded-sm"></div>{" "}
                  Absent
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-gray-100 border border-gray-300 rounded-sm"></div>{" "}
                  WO
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-orange-100 border border-orange-300 rounded-sm"></div>{" "}
                  Mis Punch
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded-sm"></div>{" "}
                  Half Day
                </span>
              </div>
            </div>

            {/* Table */}
            <div className="border rounded-md w-full flex-1 overflow-auto max-h-[600px]">
              <Table>
                <TableHeader className="bg-gray-50 sticky top-0 z-10">
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>In Time</TableHead>
                    <TableHead>Out Time</TableHead>
                    <TableHead>Working Hours</TableHead>
                    <TableHead>Late In (m)</TableHead>
                    <TableHead>Early Out (m)</TableHead>
                    <TableHead>Late Out (m)</TableHead>
                    <TableHead>Early In (m)</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record: any) => (
                    <TableRow key={record._id}>
                      <TableCell className="whitespace-nowrap">
                        {new Date(record.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={record.presentStatus} />
                      </TableCell>
                      <TableCell>{record.inTime || "-"}</TableCell>
                      <TableCell>{record.outTime || "-"}</TableCell>
                      <TableCell>
                        {record.workingHours > 0
                          ? `${Math.floor(record.workingHours / 60)}h ${record.workingHours % 60}m`
                          : "-"}
                      </TableCell>
                      <TableCell
                        className={
                          record.lateComming > 0
                            ? "text-red-600 font-medium"
                            : ""
                        }
                      >
                        {record.lateComming}
                      </TableCell>
                      <TableCell
                        className={
                          record.earlyDeparture > 0
                            ? "text-red-600 font-medium"
                            : ""
                        }
                      >
                        {record.earlyDeparture}
                      </TableCell>
                      <TableCell
                        className={
                          record.lateDeparture > 0
                            ? "text-green-600 font-medium"
                            : ""
                        }
                      >
                        {record.lateDeparture}
                      </TableCell>
                      <TableCell
                        className={
                          record.earlyComming > 0
                            ? "text-green-600 font-medium"
                            : ""
                        }
                      >
                        {record.earlyComming}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedRecord(record);
                            setIsRegularizeModalOpen(true);
                          }}
                        >
                          Regularize
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {records.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={10}
                        className="text-center h-24 text-muted-foreground"
                      >
                        No attendance records found for this period.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      )}

      {selectedRecord && (
        <RegularizeAttendanceModal
          isOpen={isRegularizeModalOpen}
          onClose={() => setIsRegularizeModalOpen(false)}
          onSuccess={handleFetchAttendance}
          record={selectedRecord}
          empId={selectedEmp}
        />
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  className = "",
}: {
  title: string;
  value: number | string;
  className?: string;
}) {
  return (
    <div
      className={`p-4 rounded-lg border bg-card text-card-foreground shadow-sm ${className}`}
    >
      <div className="text-sm font-medium text-muted-foreground mb-1">
        {title}
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusMap: Record<string, { label: string; className: string }> = {
    P: {
      label: "Present",
      className: "bg-green-100 text-green-800 border border-green-200",
    },
    A: {
      label: "Absent",
      className: "bg-red-100 text-red-800 border border-red-200",
    },
    WO: {
      label: "Week Off",
      className: "bg-gray-100 text-gray-800 border border-gray-200",
    },
    MIS: {
      label: "Mis Punch",
      className: "bg-orange-100 text-orange-800 border border-orange-200",
    },
    HD: {
      label: "Half Day",
      className: "bg-yellow-100 text-yellow-800 border border-yellow-200",
    },
    HDPL: {
      label: "Half Day (Paid)",
      className: "bg-blue-100 text-blue-800 border border-blue-200",
    },
  };

  const config = statusMap[status] || {
    label: status,
    className: "bg-gray-100 text-gray-800",
  };

  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
