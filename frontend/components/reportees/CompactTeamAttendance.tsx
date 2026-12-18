"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import { getTeamAttendanceByReportingManager } from "@/server/reportees";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import toast from "react-hot-toast";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { eachDayOfInterval, format } from "date-fns";
import { EmployeeAttendanceDetailsDialog } from "./EmployeeAttendanceDetailsDialog";

// Color palette shared by the status pill, its dot and the summary card.
const PALETTE: Record<string, { pill: string; dot: string; card: string }> = {
  green: {
    pill: "bg-green-100 text-green-700",
    dot: "bg-green-500",
    card: "bg-green-50 text-green-700 border-green-100",
  },
  red: {
    pill: "bg-red-100 text-red-700",
    dot: "bg-red-500",
    card: "bg-red-50 text-red-700 border-red-100",
  },
  blue: {
    pill: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500",
    card: "bg-blue-50 text-blue-700 border-blue-100",
  },
  amber: {
    pill: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
    card: "bg-amber-50 text-amber-700 border-amber-100",
  },
  yellow: {
    pill: "bg-yellow-100 text-yellow-700",
    dot: "bg-yellow-500",
    card: "bg-yellow-50 text-yellow-700 border-yellow-100",
  },
  orange: {
    pill: "bg-orange-100 text-orange-700",
    dot: "bg-orange-500",
    card: "bg-orange-50 text-orange-700 border-orange-100",
  },
  purple: {
    pill: "bg-purple-100 text-purple-700",
    dot: "bg-purple-500",
    card: "bg-purple-50 text-purple-700 border-purple-100",
  },
  indigo: {
    pill: "bg-indigo-100 text-indigo-700",
    dot: "bg-indigo-500",
    card: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  teal: {
    pill: "bg-teal-100 text-teal-700",
    dot: "bg-teal-500",
    card: "bg-teal-50 text-teal-700 border-teal-100",
  },
  cyan: {
    pill: "bg-cyan-100 text-cyan-700",
    dot: "bg-cyan-500",
    card: "bg-cyan-50 text-cyan-700 border-cyan-100",
  },
  rose: {
    pill: "bg-rose-100 text-rose-700",
    dot: "bg-rose-500",
    card: "bg-rose-50 text-rose-700 border-rose-100",
  },
  gray: {
    pill: "bg-gray-100 text-gray-700",
    dot: "bg-gray-500",
    card: "bg-gray-50 text-gray-700 border-gray-100",
  },
};

const STATUS_COLOR_KEY: Record<string, keyof typeof PALETTE> = {
  P: "green",
  A: "red",
  WO: "blue",
  "WO/W": "blue",
  HO: "purple",
  "HO/W": "purple",
  HD: "amber",
  HDPL: "yellow",
  HDUPL: "orange",
  OD: "teal",
  PL: "indigo",
  UPL: "orange",
  "AB/SH": "rose",
  "AB/FH": "red",
  MIS: "gray",
  WFH: "cyan",
};

// Order the summary totals are displayed in - matches the desired dashboard layout.
const SUMMARY_CARD_ORDER = [
  "P",
  "A",
  "HD",
  "WO",
  "HO",
  "OD",
  "PL",
  "UPL",
  "HDPL",
  "HDUPL",
  "AB/SH",
  "AB/FH",
  "MIS",
  "WFH",
];

export const paletteFor = (code: string) =>
  PALETTE[STATUS_COLOR_KEY[code] ?? "gray"];

const todayISO = () => new Date().toISOString().split("T")[0];
const firstDayOfMonthISO = () =>
  new Date(new Date().setDate(1)).toISOString().split("T")[0];

export function CompactTeamAttendance() {
  const managerId =
    useSelector((state: RootState) => (state.auth as any).emp_id) || "cwn001";

  const [startDate, setStartDate] = useState(firstDayOfMonthISO());
  const [endDate, setEndDate] = useState(todayISO());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const fetchData = async () => {
    if (!startDate || !endDate) {
      toast.error("Please select both start and end dates");
      return;
    }

    try {
      setLoading(true);
      const res = await getTeamAttendanceByReportingManager(
        managerId,
        startDate,
        endDate,
      );
      if (res?.success) {
        setData(res.data);
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to fetch team attendance",
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dateColumns = useMemo(() => {
    if (!startDate || !endDate) return [];
    try {
      return eachDayOfInterval({
        start: new Date(startDate),
        end: new Date(endDate),
      });
    } catch {
      return [];
    }
  }, [startDate, endDate]);

  const employees = data?.employees || [];

  const filteredEmployees = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return employees;
    return employees.filter(
      (emp: any) =>
        emp.username?.toLowerCase().includes(term) ||
        emp.emp_id?.toLowerCase().includes(term) ||
        emp.designation?.toLowerCase().includes(term),
    );
  }, [employees, search]);

  const summaryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    employees.forEach((emp: any) => {
      Object.entries(emp.attendanceSummary || {}).forEach(([code, count]) => {
        totals[code] = (totals[code] || 0) + Number(count || 0);
      });
    });
    return totals;
  }, [employees]);

  return (
    <div className="bg-white p-6 rounded-md shadow-sm space-y-6">
      <div className="flex flex-wrap gap-4 items-end bg-gray-50 p-4 rounded-md border">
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
        <div className="space-y-2 flex-1 min-w-[220px]">
          <label className="text-sm font-medium">Search Employee</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, emp id or designation"
              className="pl-9"
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchData} disabled={loading}>
            {loading ? "Fetching..." : "Get Attendance"}
          </Button>
          <Button
            variant="outline"
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-gray-800 font-semibold text-lg">
              <Users className="h-5 w-5 text-gray-500" />
              Attendance Summary
            </div>
            <span className="text-sm font-medium text-gray-500">
              {data.totalEmployees} employees
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            {SUMMARY_CARD_ORDER.map((code) => {
              const palette = paletteFor(code);
              return (
                <div
                  key={code}
                  className={`flex-1 min-w-[92px] rounded-xl border p-3 flex flex-col items-center gap-1 ${palette.card}`}
                >
                  <span className="text-xl font-bold">
                    {summaryTotals[code] || 0}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-medium">
                    <span className={`w-2 h-2 rounded-full ${palette.dot}`} />
                    {code}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="border rounded-md overflow-auto max-h-[650px]">
        <table className="border-collapse text-sm w-full">
          <thead className="bg-gray-50 sticky top-0 z-20">
            <tr>
              <th className="sticky left-0 z-30 bg-gray-50 border-b border-r p-2 text-left w-10">
                #
              </th>
              <th className="sticky left-10 z-30 bg-gray-50 border-b border-r p-2 text-left min-w-[200px]">
                Employee
              </th>
              <th className="border-b border-r p-2 text-left min-w-[100px]">
                Emp ID
              </th>
              <th className="border-b border-r p-2 text-left min-w-[120px]">
                Actions
              </th>
              {dateColumns.map((date) => {
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                return (
                  <th
                    key={date.toISOString()}
                    className={`border-b p-1 text-center min-w-[92px] font-medium ${
                      isWeekend ? "bg-blue-50 text-blue-600" : "text-gray-600"
                    }`}
                  >
                    <div>{format(date, "dd MMM")}</div>
                    <div className="text-[10px] font-normal opacity-80">
                      {format(date, "EEE")}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {!loading && filteredEmployees.length === 0 && (
              <tr>
                <td
                  colSpan={dateColumns.length + 4}
                  className="p-6 text-center text-gray-500"
                >
                  No employees found
                </td>
              </tr>
            )}
            {filteredEmployees.map((emp: any, index: number) => {
              const attendanceByDate = new Map<string, any>(
                (emp.attendance || []).map((record: any) => [
                  record.date.slice(0, 10),
                  record,
                ]),
              );

              return (
                <tr key={emp._id} className="hover:bg-blue-50">
                  <td className="sticky left-0 z-10 bg-white border-b border-r p-2 text-gray-500">
                    {index + 1}
                  </td>
                  <td className="sticky left-10 z-10 bg-white border-b border-r p-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 shrink-0 rounded-full bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center text-sm font-semibold">
                        {emp.username?.charAt(0)?.toUpperCase() || "?"}
                      </div>
                      <div>
                        <div className="font-medium text-gray-800">
                          {emp.username}
                        </div>
                        <div className="text-xs text-gray-500">
                          {emp.designation}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="border-b border-r p-2 text-gray-600">
                    {emp.emp_id}
                  </td>
                  <td className="border-b border-r p-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex items-center gap-1 whitespace-nowrap"
                      onClick={() => {
                        setSelectedEmployee(emp);
                        setDetailsOpen(true);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </Button>
                  </td>
                  {dateColumns.map((date) => {
                    const key = format(date, "yyyy-MM-dd");
                    const record = attendanceByDate.get(key);
                    const status = record?.presentStatus;
                    const palette = paletteFor(status);
                    const hasWorkingHours = record?.workingHours > 0;
                    const workingHoursLabel = hasWorkingHours
                      ? `${Math.floor(record.workingHours / 60)}h ${
                          record.workingHours % 60
                        }m`
                      : null;
                    const title = record
                      ? `In: ${record.inTime || "-"} | Out: ${
                          record.outTime || "-"
                        } | Late In: ${record.lateComming}m | Early Out: ${
                          record.earlyDeparture
                        }m`
                      : "No record";

                    return (
                      <td
                        key={key}
                        className="border-b p-1 text-center min-w-[92px]"
                      >
                        <div
                          title={title}
                          className="flex flex-col items-center gap-0.5 cursor-help"
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              status ? palette.pill : "bg-gray-50 text-gray-400"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                status ? palette.dot : "bg-gray-300"
                              }`}
                            />
                            {status || "-"}
                          </span>
                          {record?.inTime && (
                            <span className="flex items-center gap-0.5 text-[10px] text-green-600 whitespace-nowrap">
                              <ArrowUp className="h-2.5 w-2.5" />
                              {record.inTime}
                            </span>
                          )}
                          {record?.outTime && (
                            <span className="flex items-center gap-0.5 text-[10px] text-red-500 whitespace-nowrap">
                              <ArrowDown className="h-2.5 w-2.5" />
                              {record.outTime}
                            </span>
                          )}
                          {workingHoursLabel && (
                            <span className="text-[10px] text-gray-400 whitespace-nowrap">
                              {workingHoursLabel}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <EmployeeAttendanceDetailsDialog
        employee={selectedEmployee}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />
    </div>
  );
}
