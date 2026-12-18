"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  getEmpAttendanceReports,
  exportIrregularAttendanceExcel,
  exportRegularizationAttendanceExcel,
} from "@/server/user";
import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import toast from "react-hot-toast";
import XLSX from "xlsx-js-style";
import {
  RefreshCw,
  Search,
  CalendarDays,
  Users,
  Filter,
  FileDown,
  X,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface AttendanceRecord {
  _id: string;
  emp_id: string;
  emp_name: string;
  inTime: string;
  outTime: string;
  workingHours: number;
  presentStatus: string;
  lateComming: number;
  earlyDeparture: number;
  lateDeparture: number;
  earlyComming: number;
  totalAdjustableTime: number;
  date: string;
}

interface ShiftDetails {
  shiftTiming: string;
  shiftStart: string;
  shiftEnd: string;
  workingHours: number;
}

interface AttendanceSummary {
  P: number;
  A: number;
  OD: number;
  WO: number;
  HO: number;
  HD: number;
  HDPL: number;
  HDUPL: number;
  PL: number;
  UPL: number;
  "AB/SH": number;
  "AB/FH": number;
  MIS: number;
  WFH: number;
  "WO/W": number;
  "HO/W": number;
}

interface EmployeeReport {
  _id: string;
  username: string;
  emp_id: string;
  role: string;
  designation: string;
  DFSC: string;
  shiftDetails: ShiftDetails;
  email: string;
  phone: string;
  attendance: AttendanceRecord[];
  attendanceSummary: AttendanceSummary;
}

// ─── Constants ────────────────────────────────────────────────────────────────

// All 14 summary status keys in display order
const SUMMARY_KEYS: (keyof AttendanceSummary)[] = [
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
  "WO/W",
  "HO/W",
];

const STATUS_CONFIG: Record<
  string,
  { bg: string; text: string; dot: string; summaryText: string }
> = {
  P: {
    bg: "bg-emerald-100",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
    summaryText: "text-emerald-700",
  },
  A: {
    bg: "bg-red-100",
    text: "text-red-700",
    dot: "bg-red-500",
    summaryText: "text-red-600",
  },
  WO: {
    bg: "bg-blue-100",
    text: "text-blue-700",
    dot: "bg-blue-500",
    summaryText: "text-blue-600",
  },
  HO: {
    bg: "bg-purple-100",
    text: "text-purple-700",
    dot: "bg-purple-500",
    summaryText: "text-purple-600",
  },
  HD: {
    bg: "bg-amber-100",
    text: "text-amber-700",
    dot: "bg-amber-500",
    summaryText: "text-amber-600",
  },
  OD: {
    bg: "bg-teal-100",
    text: "text-teal-700",
    dot: "bg-teal-500",
    summaryText: "text-teal-600",
  },
  PL: {
    bg: "bg-indigo-100",
    text: "text-indigo-700",
    dot: "bg-indigo-500",
    summaryText: "text-indigo-600",
  },
  UPL: {
    bg: "bg-orange-100",
    text: "text-orange-700",
    dot: "bg-orange-500",
    summaryText: "text-orange-600",
  },
  HDPL: {
    bg: "bg-amber-100",
    text: "text-amber-700",
    dot: "bg-amber-400",
    summaryText: "text-amber-500",
  },
  HDUPL: {
    bg: "bg-orange-100",
    text: "text-orange-700",
    dot: "bg-orange-400",
    summaryText: "text-orange-500",
  },
  "AB/SH": {
    bg: "bg-red-100",
    text: "text-red-700",
    dot: "bg-red-400",
    summaryText: "text-red-500",
  },
  "AB/FH": {
    bg: "bg-red-100",
    text: "text-red-700",
    dot: "bg-red-400",
    summaryText: "text-red-500",
  },
  MIS: {
    bg: "bg-gray-100",
    text: "text-gray-600",
    dot: "bg-gray-400",
    summaryText: "text-gray-500",
  },
  WFH: {
    bg: "bg-cyan-100",
    text: "text-cyan-700",
    dot: "bg-cyan-500",
    summaryText: "text-cyan-600",
  },
  "WO/W": {
    bg: "bg-mist-100",
    text: "text-mist-700",
    dot: "bg-mist-500",
    summaryText: "text-mist-600",
  },
  "HO/W": {
    bg: "bg-fuchsia-100",
    text: "text-fuchsia-700",
    dot: "bg-fuchsia-500",
    summaryText: "text-fuchsia-600",
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const StatusBadge = ({ status }: { status: string }) => {
  const cfg = STATUS_CONFIG[status] ?? {
    bg: "bg-gray-100",
    text: "text-gray-600",
    dot: "bg-gray-400",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${cfg.bg} ${cfg.text} whitespace-nowrap`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {status}
    </span>
  );
};

const formatWorkingHours = (minutes: number) => {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const formatDate = (dateStr: string) => {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
};

const getDayName = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString("en-IN", { weekday: "short" });

// ─── Summary Card ─────────────────────────────────────────────────────────────

const SummaryCard = ({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) => (
  <div
    className={`flex flex-col items-center justify-center px-4 py-3 rounded-xl border ${color} min-w-[80px]`}
  >
    <span className="text-xl font-bold">{value}</span>
    <span className="text-[11px] font-medium mt-0.5 opacity-80">{label}</span>
  </div>
);

// ─── Employee Detail Modal ─────────────────────────────────────────────────────

const EmployeeDetailModal = ({
  emp,
  dates,
  onClose,
}: {
  emp: EmployeeReport;
  dates: string[];
  onClose: () => void;
}) => {
  const attendanceMap = useMemo(() => {
    const map: Record<string, AttendanceRecord> = {};
    emp.attendance.forEach((a) => {
      const key = new Date(a.date).toISOString().split("T")[0];
      map[key] = a;
    });
    return map;
  }, [emp.attendance]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[#0f7c89]/10 to-transparent rounded-t-2xl">
          <div>
            <h2 className="text-lg font-bold text-gray-800 capitalize">
              {emp.username}
            </h2>
            <p className="text-sm text-gray-500">
              {emp.emp_id} · {emp.designation} · {emp.role}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors font-medium"
          >
            ✕
          </button>
        </div>

        {/* Shift info */}
        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-4 text-sm text-gray-600 bg-gray-50">
          <span>
            <strong>Shift:</strong> {emp.shiftDetails?.shiftTiming ?? "—"}
          </span>
          <span>
            <strong>Start:</strong> {emp.shiftDetails?.shiftStart ?? "—"}
          </span>
          <span>
            <strong>End:</strong> {emp.shiftDetails?.shiftEnd ?? "—"}
          </span>
          <span>
            <strong>Required Hours:</strong>{" "}
            {emp.shiftDetails?.workingHours ?? "—"}h
          </span>
        </div>

        {/* Attendance Summary Chips */}
        <div className="px-6 py-3 border-b border-gray-100 flex flex-wrap gap-2 bg-white">
          {SUMMARY_KEYS.map((key) => {
            const val = emp.attendanceSummary?.[key] ?? 0;
            const cfg = STATUS_CONFIG[key as string];
            return (
              <div
                key={key}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${cfg.bg} border-opacity-60`}
                style={{ borderColor: "currentColor" }}
              >
                <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                <span className={`text-xs font-semibold ${cfg.text}`}>
                  {key as string}
                </span>
                <span className={`text-sm font-bold ${cfg.summaryText}`}>
                  {val}
                </span>
              </div>
            );
          })}
        </div>

        {/* Attendance Table */}
        <div className="overflow-auto flex-1 p-4">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 sticky top-0 z-10">
                {[
                  "Date",
                  "Day",
                  "Status",
                  "In Time",
                  "Out Time",
                  "Working Hours",
                  "Late Coming",
                  "Early Departure",
                ].map((h) => (
                  <th
                    key={h}
                    className="text-left px-3 py-2 text-gray-500 font-semibold text-xs border-b border-gray-200 whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dates.map((dateKey) => {
                const rec = attendanceMap[dateKey];
                const isWeekend = [0, 6].includes(new Date(dateKey).getDay());
                return (
                  <tr
                    key={dateKey}
                    className={`border-b border-gray-100 ${isWeekend ? "bg-blue-50/40" : "hover:bg-gray-50"} transition-colors`}
                  >
                    <td className="px-3 py-2 text-gray-700 font-medium whitespace-nowrap">
                      {formatDate(dateKey)}
                    </td>
                    <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                      {getDayName(dateKey)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {rec ? (
                        <StatusBadge status={rec.presentStatus} />
                      ) : (
                        <span className="text-gray-400 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                      {rec?.inTime || "—"}
                    </td>
                    <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                      {rec?.outTime || "—"}
                    </td>
                    <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                      {rec ? formatWorkingHours(rec.workingHours) : "—"}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {rec?.lateComming ? (
                        <span className="text-amber-600 font-medium">
                          {rec.lateComming}m
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {rec?.earlyDeparture ? (
                        <span className="text-orange-600 font-medium">
                          {rec.earlyDeparture}m
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const EmpAttendanceReport = () => {
  const ROLE = useAppSelector((state: RootState) => state.auth.role);
  const canExportRegularization = ["SUPER_ADMIN", "ACCOUNTS"].includes(ROLE);
  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const [startDate, setStartDate] = useState(firstOfMonth);
  const [endDate, setEndDate] = useState(todayStr);
  const [employees, setEmployees] = useState<EmployeeReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [selectedEmp, setSelectedEmp] = useState<EmployeeReport | null>(null);
  const [showIrregularModal, setShowIrregularModal] = useState(false);
  const [irregularStartDate, setIrregularStartDate] = useState(firstOfMonth);
  const [irregularEndDate, setIrregularEndDate] = useState(todayStr);
  const [irregularStatus, setIrregularStatus] = useState<
    | "P"
    | "A"
    | "OD"
    | "WO"
    | "HO"
    | "HD"
    | "HDPL"
    | "HDUPL"
    | "PL"
    | "UPL"
    | "MIS"
    | "WFH"
    | "WO/W"
    | "HO/W"
  >("P");
  const [isExportingIrregular, setIsExportingIrregular] = useState(false);
  const [showRegularizationModal, setShowRegularizationModal] = useState(false);
  const [regularizationStartDate, setRegularizationStartDate] =
    useState(firstOfMonth);
  const [regularizationEndDate, setRegularizationEndDate] = useState(todayStr);
  const [isExportingRegularization, setIsExportingRegularization] =
    useState(false);

  const handleExportIrregularAttendance = async () => {
    if (!irregularStartDate || !irregularEndDate) {
      toast.error("Please select both start and end dates");
      return;
    }
    if (irregularStartDate > irregularEndDate) {
      toast.error("Start date must be before end date");
      return;
    }
    if (!irregularStatus) {
      toast.error("Present Status is required");
      return;
    }

    try {
      setIsExportingIrregular(true);
      const blob = await exportIrregularAttendanceExcel(
        irregularStartDate,
        irregularEndDate,
        irregularStatus,
      );
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Irregular_Attendance_${irregularStartDate}_to_${irregularEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      toast.success("Irregular attendance report downloaded!");
      setShowIrregularModal(false);
    } catch {
      toast.error("Failed to download irregular attendance report");
    } finally {
      setIsExportingIrregular(false);
    }
  };

  const handleExportRegularizationAttendance = async () => {
    if (!regularizationStartDate || !regularizationEndDate) {
      toast.error("Please select both start and end dates");
      return;
    }
    if (regularizationStartDate > regularizationEndDate) {
      toast.error("Start date must be before end date");
      return;
    }

    try {
      setIsExportingRegularization(true);
      const blob = await exportRegularizationAttendanceExcel(
        regularizationStartDate,
        regularizationEndDate,
      );
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `Attendance_Regularization_${regularizationStartDate}_to_${regularizationEndDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      toast.success("Attendance regularization report downloaded!");
      setShowRegularizationModal(false);
    } catch {
      toast.error("Failed to download attendance regularization report");
    } finally {
      setIsExportingRegularization(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getEmpAttendanceReports(startDate, endDate);
      if (res?.success) {
        setEmployees(res.data?.attendances ?? []);
      } else {
        toast.error("Failed to fetch attendance data");
      }
    } catch {
      toast.error("Error fetching attendance data");
    } finally {
      setLoading(false);
    }
  };

  // ─── Excel Export ──────────────────────────────────────────────────────────
  const exportToExcel = () => {
    if (filteredEmployees.length === 0) {
      toast.error("No data to export");
      return;
    }

    const wb = XLSX.utils.book_new();

    const EXCEL_STATUS_STYLES: Record<string, { fill: string; font: string }> =
      {
        P: { fill: "D1FAE5", font: "065F46" }, // Emerald 100 / Emerald 800
        A: { fill: "FEE2E2", font: "991B1B" }, // Red 100 / Red 800
        "N-UP": { fill: "FEE2E2", font: "991B1B" }, // Red 100 / Red 800 (Attendance Not Present)
        WO: { fill: "DBEAFE", font: "1E40AF" }, // Blue 100 / Blue 800
        HO: { fill: "F3E8FF", font: "6B21A8" }, // Purple 100 / Purple 800
        HD: { fill: "FEF3C7", font: "92400E" }, // Amber 100 / Amber 800
        OD: { fill: "CCFBF1", font: "115E59" }, // Teal 100 / Teal 800
        PL: { fill: "E0E7FF", font: "3730A3" }, // Indigo 100 / Indigo 800
        UPL: { fill: "FFEDD5", font: "9A3412" }, // Orange 100 / Orange 800
        HDPL: { fill: "FEF3C7", font: "92400E" }, // Amber 100 / Amber 800
        HDUPL: { fill: "FFEDD5", font: "9A3412" }, // Orange 100 / Orange 800
        "AB/SH": { fill: "FEE2E2", font: "991B1B" }, // Red 100 / Red 800
        "AB/FH": { fill: "FEE2E2", font: "991B1B" }, // Red 100 / Red 800
        MIS: { fill: "E5E7EB", font: "374151" }, // Gray 200 / Gray 700
        WFH: { fill: "CFFAFE", font: "155E75" }, // Cyan 100 / Cyan 800
      };

    const thinBorder = {
      top: { style: "thin", color: { rgb: "D1D5DB" } },
      bottom: { style: "thin", color: { rgb: "D1D5DB" } },
      left: { style: "thin", color: { rgb: "D1D5DB" } },
      right: { style: "thin", color: { rgb: "D1D5DB" } },
    };

    const getCell = (sheet: any, r: number, c: number) => {
      const ref = XLSX.utils.encode_cell({ r, c });
      if (!sheet[ref]) sheet[ref] = { t: "s", v: "" };
      return sheet[ref];
    };

    // ── Sheet 1: Daily Attendance Grid ──────────────────────────────────────
    const FIXED_COLS = 5;
    // Each date expands into 4 sub-columns: Status | In Time | Out Time | Work Hours
    const DATE_SUB = 4;
    const summaryKeys = SUMMARY_KEYS.map((k) => k as string);

    // Row 1 — date label (merged across 4 cols) + fixed labels + summary labels
    const row1: (string | null)[] = [
      "#",
      "Employee Name",
      "Emp ID",
      "Designation",
      "DFSC",
    ];
    filteredDates.forEach((d) => {
      row1.push(`${formatDate(d)} (${getDayName(d)})`, null, null, null);
    });
    summaryKeys.forEach((k) => row1.push(k));

    // Row 2 — sub-column headers
    const row2: (string | null)[] = [null, null, null, null, null];
    filteredDates.forEach(() => {
      row2.push("Status", "In Time", "Out Time", "Work Hours");
    });
    summaryKeys.forEach(() => row2.push(null));

    // Data rows
    const dataRows = filteredEmployees.map((emp, idx) => {
      const attMap: Record<string, AttendanceRecord> = {};
      emp.attendance.forEach((a) => {
        const key = new Date(a.date).toISOString().split("T")[0];
        attMap[key] = a;
      });

      const dateCells: (string | number)[] = [];
      filteredDates.forEach((d) => {
        const rec = attMap[d];
        const statusVal = rec?.presentStatus ? rec.presentStatus : "N-UP";
        dateCells.push(
          statusVal,
          rec?.inTime || "—",
          rec?.outTime || "—",
          rec
            ? rec.workingHours
              ? formatWorkingHours(rec.workingHours)
              : "—"
            : "—",
        );
      });

      const summaryCells = summaryKeys.map(
        (_, i) => emp.attendanceSummary?.[SUMMARY_KEYS[i]] ?? 0,
      );

      return [
        idx + 1,
        emp.username,
        emp.emp_id,
        emp.designation,
        emp.DFSC,
        ...dateCells,
        ...summaryCells,
      ];
    });

    const sheet1 = XLSX.utils.aoa_to_sheet([row1, row2, ...dataRows]);

    // ── Merge cells ──────────────────────────────────────────────────────────
    const merges: XLSX.Range[] = [];
    // Merge fixed columns across both header rows (row 0 + row 1)
    for (let c = 0; c < FIXED_COLS; c++) {
      merges.push({ s: { r: 0, c }, e: { r: 1, c } });
    }
    // Merge each date label across its 4 sub-columns in row 0
    filteredDates.forEach((_, i) => {
      const sc = FIXED_COLS + i * DATE_SUB;
      merges.push({ s: { r: 0, c: sc }, e: { r: 0, c: sc + DATE_SUB - 1 } });
    });
    // Merge summary label cells across both header rows
    const summaryStartCol = FIXED_COLS + filteredDates.length * DATE_SUB;
    summaryKeys.forEach((_, j) => {
      const c = summaryStartCol + j;
      merges.push({ s: { r: 0, c }, e: { r: 1, c } });
    });
    sheet1["!merges"] = merges;

    // ── Column widths ────────────────────────────────────────────────────────
    sheet1["!cols"] = [
      { wch: 5 }, // #
      { wch: 24 }, // Name
      { wch: 12 }, // Emp ID
      { wch: 22 }, // Designation
      { wch: 15 }, // Role
      ...filteredDates.flatMap(() => [
        { wch: 10 }, // Status
        { wch: 11 }, // In Time
        { wch: 11 }, // Out Time
        { wch: 13 }, // Work Hours
      ]),
      ...SUMMARY_KEYS.map(() => ({ wch: 9 })),
    ];

    // ── Apply Styles to Sheet 1 ──────────────────────────────────────────────
    // 1. Header Rows (r = 0, r = 1)
    for (let c = 0; c < FIXED_COLS; c++) {
      const cell0 = getCell(sheet1, 0, c);
      const cell1 = getCell(sheet1, 1, c);
      const style = {
        fill: { fgColor: { rgb: "0F7C89" } },
        font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
        alignment: { vertical: "center", horizontal: "center", wrapText: true },
        border: thinBorder,
      };
      cell0.s = style;
      cell1.s = style;
    }

    filteredDates.forEach((d, i) => {
      const sc = FIXED_COLS + i * DATE_SUB;
      const isWeekend = ["Sat", "Sun"].includes(getDayName(d));
      const headerFill = isWeekend ? "1E40AF" : "0F7C89";

      // Row 0 Date Header (spans 4 columns)
      for (let sub = 0; sub < DATE_SUB; sub++) {
        const cell = getCell(sheet1, 0, sc + sub);
        cell.s = {
          fill: { fgColor: { rgb: headerFill } },
          font: {
            name: "Calibri",
            sz: 11,
            bold: true,
            color: { rgb: "FFFFFF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };
      }

      // Row 1 Sub-column Headers (Status, In Time, Out Time, Work Hours)
      const subHeaderFills = ["1E293B", "334155", "334155", "334155"];
      for (let sub = 0; sub < DATE_SUB; sub++) {
        const cell = getCell(sheet1, 1, sc + sub);
        cell.s = {
          fill: { fgColor: { rgb: subHeaderFills[sub] } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: true,
            color: { rgb: "FFFFFF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };
      }
    });

    summaryKeys.forEach((_, j) => {
      const c = summaryStartCol + j;
      const cell0 = getCell(sheet1, 0, c);
      const cell1 = getCell(sheet1, 1, c);
      const style = {
        fill: { fgColor: { rgb: "1E293B" } },
        font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
        alignment: { vertical: "center", horizontal: "center" },
        border: thinBorder,
      };
      cell0.s = style;
      cell1.s = style;
    });

    // 2. Data Rows (r = 2 .. 2 + dataRows.length - 1)
    filteredEmployees.forEach((emp, idx) => {
      const r = idx + 2;
      const rowBg = idx % 2 === 0 ? "FFFFFF" : "F9FAFB";

      const attMap: Record<string, AttendanceRecord> = {};
      emp.attendance.forEach((a) => {
        const key = new Date(a.date).toISOString().split("T")[0];
        attMap[key] = a;
      });

      // Fixed data columns
      for (let c = 0; c < FIXED_COLS; c++) {
        const cell = getCell(sheet1, r, c);
        cell.s = {
          fill: { fgColor: { rgb: rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: c === 1 || c === 2,
            color: { rgb: "1F2937" },
          },
          alignment: {
            vertical: "center",
            horizontal: c === 1 || c === 3 ? "left" : "center",
          },
          border: thinBorder,
        };
      }

      // Date data columns
      filteredDates.forEach((d, i) => {
        const sc = FIXED_COLS + i * DATE_SUB;
        const rec = attMap[d];
        const status = rec?.presentStatus ? rec.presentStatus : "N-UP";
        const st = EXCEL_STATUS_STYLES[status] ?? {
          fill: "F3F4F6",
          font: "374151",
        };
        const isWeekend = ["Sat", "Sun"].includes(getDayName(d));

        // Sub 0: Status Cell (Filled with appropriate status background color!)
        const cellStatus = getCell(sheet1, r, sc);
        cellStatus.s = {
          fill: { fgColor: { rgb: st.fill } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: true,
            color: { rgb: st.font },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };

        // Sub 1: In Time
        const cellIn = getCell(sheet1, r, sc + 1);
        cellIn.s = {
          fill: { fgColor: { rgb: isWeekend && !rec ? "F0F9FF" : rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            color: { rgb: rec?.inTime ? "059669" : "9CA3AF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };

        // Sub 2: Out Time
        const cellOut = getCell(sheet1, r, sc + 2);
        cellOut.s = {
          fill: { fgColor: { rgb: isWeekend && !rec ? "F0F9FF" : rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            color: { rgb: rec?.outTime ? "DC2626" : "9CA3AF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };

        // Sub 3: Work Hours
        const cellHrs = getCell(sheet1, r, sc + 3);
        cellHrs.s = {
          fill: { fgColor: { rgb: isWeekend && !rec ? "F0F9FF" : rowBg } },
          font: { name: "Calibri", sz: 10, color: { rgb: "4B5563" } },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };
      });

      // Summary columns
      summaryKeys.forEach((key, j) => {
        const c = summaryStartCol + j;
        const val =
          (emp.attendanceSummary?.[key as keyof AttendanceSummary] as number) ??
          0;
        const st = EXCEL_STATUS_STYLES[key] ?? {
          fill: "F3F4F6",
          font: "374151",
        };
        const cell = getCell(sheet1, r, c);
        cell.s = {
          fill: { fgColor: { rgb: val > 0 ? st.fill : rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: val > 0,
            color: { rgb: val > 0 ? st.font : "9CA3AF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };
      });
    });

    XLSX.utils.book_append_sheet(wb, sheet1, "Daily Attendance");

    // ── Sheet 2: Attendance Summary ─────────────────────────────────────────
    const summaryHeader = [
      "#",
      "Employee Name",
      "Emp ID",
      "Designation",
      "Role",
      ...summaryKeys,
    ];

    const summaryRows = filteredEmployees.map((emp, idx) => [
      idx + 1,
      emp.username,
      emp.emp_id,
      emp.designation,
      emp.role,
      ...SUMMARY_KEYS.map((k) => emp.attendanceSummary?.[k] ?? 0),
    ]);

    const sheet2 = XLSX.utils.aoa_to_sheet([summaryHeader, ...summaryRows]);
    sheet2["!cols"] = [
      { wch: 5 },
      { wch: 24 },
      { wch: 12 },
      { wch: 22 },
      { wch: 15 },
      ...SUMMARY_KEYS.map(() => ({ wch: 9 })),
    ];

    // Style Sheet 2
    // Header
    summaryHeader.forEach((_, c) => {
      const cell = getCell(sheet2, 0, c);
      cell.s = {
        fill: { fgColor: { rgb: c < 5 ? "0F7C89" : "1E293B" } },
        font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
        alignment: {
          vertical: "center",
          horizontal: c === 1 || c === 3 ? "left" : "center",
        },
        border: thinBorder,
      };
    });

    // Data rows
    filteredEmployees.forEach((emp, idx) => {
      const r = idx + 1;
      const rowBg = idx % 2 === 0 ? "FFFFFF" : "F9FAFB";

      for (let c = 0; c < 5; c++) {
        const cell = getCell(sheet2, r, c);
        cell.s = {
          fill: { fgColor: { rgb: rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: c === 1 || c === 2,
            color: { rgb: "1F2937" },
          },
          alignment: {
            vertical: "center",
            horizontal: c === 1 || c === 3 ? "left" : "center",
          },
          border: thinBorder,
        };
      }

      SUMMARY_KEYS.forEach((key, j) => {
        const c = 5 + j;
        const val = (emp.attendanceSummary?.[key] as number) ?? 0;
        const st = EXCEL_STATUS_STYLES[key] ?? {
          fill: "F3F4F6",
          font: "374151",
        };
        const cell = getCell(sheet2, r, c);
        cell.s = {
          fill: { fgColor: { rgb: val > 0 ? st.fill : rowBg } },
          font: {
            name: "Calibri",
            sz: 10,
            bold: val > 0,
            color: { rgb: val > 0 ? st.font : "9CA3AF" },
          },
          alignment: { vertical: "center", horizontal: "center" },
          border: thinBorder,
        };
      });
    });

    XLSX.utils.book_append_sheet(wb, sheet2, "Summary");

    // ── Download ────────────────────────────────────────────────────────────
    const fileName = `Employee_Attendance_${startDate}_to_${endDate}.xlsx`;
    XLSX.writeFile(wb, fileName);
    toast.success("Excel file downloaded!");
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // All unique dates across employees within range
  const filteredDates = useMemo(() => {
    const dateSet = new Set<string>();
    employees.forEach((emp) => {
      emp.attendance.forEach((a) => {
        const key = new Date(a.date).toISOString().split("T")[0];
        if (key >= startDate && key <= endDate) dateSet.add(key);
      });
    });
    return Array.from(dateSet).sort();
  }, [employees, startDate, endDate]);

  // Filtered employees list
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchSearch =
        emp.username.toLowerCase().includes(search.toLowerCase()) ||
        emp.emp_id.toLowerCase().includes(search.toLowerCase()) ||
        emp.designation.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === "ALL" || emp.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [employees, search, roleFilter]);

  const roles = useMemo(() => {
    const s = new Set(employees.map((e) => e.role));
    return ["ALL", ...Array.from(s).sort()];
  }, [employees]);

  const buildAttendanceMap = (emp: EmployeeReport) => {
    const map: Record<string, AttendanceRecord> = {};
    emp.attendance.forEach((a) => {
      const key = new Date(a.date).toISOString().split("T")[0];
      map[key] = a;
    });
    return map;
  };

  // Overall summary stats (aggregated across all filtered employees, from attendanceSummary)
  const overallSummary = useMemo(() => {
    const totals: Record<string, number> = {};
    SUMMARY_KEYS.forEach((k) => {
      totals[k as string] = 0;
    });
    filteredEmployees.forEach((emp) => {
      SUMMARY_KEYS.forEach((k) => {
        totals[k as string] += emp.attendanceSummary?.[k] ?? 0;
      });
    });
    return totals;
  }, [filteredEmployees]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-[#0f7c89]" />
            Employee Attendance Report
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            View daily attendance records for all employees
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-[#0f7c89] text-white rounded-lg text-sm font-medium hover:bg-[#139bab] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Loading…" : "Refresh"}
          </button>
          <button
            onClick={exportToExcel}
            disabled={loading || filteredEmployees.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-sm"
          >
            <FileDown className="w-4 h-4" />
            Download Excel
          </button>
          <button
            onClick={() => setShowIrregularModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors shadow-sm"
          >
            <FileDown className="w-4 h-4" />
            Download Irregular Attendance
          </button>
          {canExportRegularization && (
            <button
              onClick={() => setShowRegularizationModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm"
            >
              <FileDown className="w-4 h-4" />
              Download Regularization
            </button>
          )}
        </div>
      </div>

      {/* Irregular Attendance Export Modal */}
      {showIrregularModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Download Irregular Attendance
              </h2>
              <button
                onClick={() => setShowIrregularModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Select a date range to download the irregular attendance excel
              sheet.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500">
                  Start Date
                </label>
                <input
                  type="date"
                  value={irregularStartDate}
                  onChange={(e) => setIrregularStartDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500">
                  End Date
                </label>
                <input
                  type="date"
                  value={irregularEndDate}
                  onChange={(e) => setIrregularEndDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500">
                  Select Attendance Status
                </label>
                <select
                  // type="date"
                  value={irregularStatus}
                  onChange={(e) =>
                    setIrregularStatus(
                      e.target.value as
                        | "P"
                        | "A"
                        | "OD"
                        | "WO"
                        | "HO"
                        | "HD"
                        | "HDPL"
                        | "HDUPL"
                        | "PL"
                        | "UPL"
                        | "MIS"
                        | "WFH"
                        | "WO/W" // week off
                        | "HO/W", // holyday
                    )
                  }
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
                >
                  <option value={""}>Select Attendance Status</option>
                  <option value={"P"}>Present</option>
                  <option value={"A"}>Absent</option>
                  <option value={"HD"}>Half Day Unapproved</option>
                  <option value={"OD"}>Out Duty</option>
                  <option value={"WO"}>Week Off</option>
                  <option value={"HO"}>Holy Day</option>
                  <option value={"HDPL"}>Half Day With Pay</option>
                  <option value={"HDUPL"}>Half Day Without Pay</option>
                  <option value={"PL"}>Leave With Pay</option>
                  <option value={"UPL"}>Leave Without Pay</option>
                  <option value={"MIS"}>Mis Punch</option>
                  <option value={"WFH"}>Work From Home</option>
                  <option value={"WO/W"}>Week Off Working</option>
                  <option value={"HO/W"}>Holiday Working</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setShowIrregularModal(false)}
                disabled={isExportingIrregular}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExportIrregularAttendance}
                disabled={isExportingIrregular}
                className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors disabled:opacity-60"
              >
                <FileDown className="w-4 h-4" />
                {isExportingIrregular ? "Downloading…" : "Download"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Regularization Export Modal — SUPER_ADMIN & ACCOUNTS only */}
      {canExportRegularization && showRegularizationModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Download Regularization
              </h2>
              <button
                onClick={() => setShowRegularizationModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Select a date range to download the attendance regularization
              excel sheet.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500">
                  Start Date
                </label>
                <input
                  type="date"
                  value={regularizationStartDate}
                  onChange={(e) => setRegularizationStartDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-500">
                  End Date
                </label>
                <input
                  type="date"
                  value={regularizationEndDate}
                  onChange={(e) => setRegularizationEndDate(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setShowRegularizationModal(false)}
                disabled={isExportingRegularization}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleExportRegularizationAttendance}
                disabled={isExportingRegularization}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
              >
                <FileDown className="w-4 h-4" />
                {isExportingRegularization ? "Downloading…" : "Download"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-end gap-4 shadow-sm">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-500">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-500">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border border-gray-200  rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
          />
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2 bg-[#0f7c89] text-white rounded-lg text-sm font-semibold hover:bg-[#139bab] transition-colors disabled:opacity-60"
        >
          <Filter className="w-4 h-4" />
          Apply
        </button>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, ID, designation…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-gray-500">Role</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0f7c89]/30"
          >
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Stats — all 14 statuses + employee count */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-[#0f7c89]" />
          <span className="text-sm font-semibold text-gray-700">
            Attendance Summary
          </span>
          <span className="ml-auto text-sm text-gray-500">
            <span className="font-bold text-gray-800">
              {filteredEmployees.length}
            </span>{" "}
            employees
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUMMARY_KEYS.map((key) => {
            const cfg = STATUS_CONFIG[key as string];
            const val = overallSummary[key as string] ?? 0;
            return (
              <div
                key={key as string}
                className={`flex flex-col items-center px-3 py-2 rounded-xl border ${cfg.bg} min-w-[58px]`}
              >
                <span className={`text-lg font-bold ${cfg.summaryText}`}>
                  {val}
                </span>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                  <span className={`text-[10px] font-semibold ${cfg.text}`}>
                    {key as string}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20 bg-white rounded-xl border border-gray-200">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0f7c89] mx-auto" />
            <p className="mt-3 text-sm text-gray-500">
              Fetching attendance data…
            </p>
          </div>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border border-gray-200 text-gray-400">
          <CalendarDays className="w-12 h-12 mb-3 opacity-40" />
          <p className="font-medium">No records found</p>
          <p className="text-sm mt-1">
            Try adjusting the filters or date range
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#0f7c89]/5 to-gray-50 border-b border-gray-200">
                  {/* Sticky fixed columns */}
                  <th className="text-left px-4 py-3 text-gray-600 font-semibold text-xs whitespace-nowrap sticky left-0 bg-[#f8fdfd] z-10 border-r border-gray-200 min-w-[40px]">
                    #
                  </th>
                  <th className="text-left px-4 py-3 text-gray-600 font-semibold text-xs whitespace-nowrap sticky left-10 bg-[#f8fdfd] z-10 border-r border-gray-200 min-w-[180px]">
                    Employee
                  </th>
                  <th className="text-left px-4 py-3 text-gray-600 font-semibold text-xs whitespace-nowrap sticky left-[224px] bg-[#f8fdfd] z-10 border-r border-gray-200 min-w-[80px]">
                    Emp ID
                  </th>

                  {/* Date columns — wider */}
                  {filteredDates.map((d) => {
                    const dayName = getDayName(d);
                    const isWeekend = ["Sat", "Sun"].includes(dayName);
                    return (
                      <th
                        key={d}
                        className={`text-center px-3 py-3 font-semibold text-xs whitespace-nowrap min-w-[120px] border-r border-gray-100 ${
                          isWeekend
                            ? "bg-blue-50/60 text-blue-700"
                            : "text-gray-600"
                        }`}
                      >
                        <div className="font-bold">{formatDate(d)}</div>
                        <div
                          className={`text-[10px] font-normal mt-0.5 ${isWeekend ? "text-blue-500" : "text-gray-400"}`}
                        >
                          {dayName}
                        </div>
                      </th>
                    );
                  })}

                  {/* All 14 status summary columns */}
                  {SUMMARY_KEYS.map((key) => {
                    const cfg = STATUS_CONFIG[key as string];
                    return (
                      <th
                        key={key as string}
                        className={`text-center px-2 py-3 font-bold text-xs whitespace-nowrap min-w-[48px] ${cfg.summaryText} border-l border-gray-100`}
                      >
                        {key as string}
                      </th>
                    );
                  })}

                  <th className="text-left px-4 py-3 text-gray-600 font-semibold text-xs whitespace-nowrap min-w-[80px] border-l border-gray-200">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp, idx) => {
                  const attMap = buildAttendanceMap(emp);

                  return (
                    <tr
                      key={emp._id}
                      className={`border-b border-gray-100 hover:bg-[#0f7c89]/5 transition-colors ${
                        idx % 2 === 0 ? "bg-white" : "bg-gray-50/30"
                      }`}
                    >
                      {/* Serial */}
                      <td className="px-4 py-3 text-gray-400 text-xs sticky left-0 bg-inherit border-r border-gray-100 z-[5]">
                        {idx + 1}
                      </td>
                      {/* Employee name */}
                      <td className="px-4 py-3 sticky left-10 bg-inherit border-r border-gray-100 z-[5]">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#0f7c89]/15 flex items-center justify-center text-[#0f7c89] font-bold text-xs uppercase flex-shrink-0">
                            {emp.username.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-800 capitalize whitespace-nowrap text-xs">
                              {emp.username}
                            </p>
                            <p className="text-[10px] text-gray-400 whitespace-nowrap">
                              {emp.designation}
                            </p>
                          </div>
                        </div>
                      </td>
                      {/* Emp ID */}
                      <td className="px-4 py-3 text-gray-500 text-xs sticky left-[224px] bg-inherit border-r border-gray-100 z-[5] whitespace-nowrap font-mono">
                        {emp.emp_id}
                      </td>

                      {/* Date cells */}
                      {filteredDates.map((d) => {
                        const rec = attMap[d];
                        const dayName = getDayName(d);
                        const isWeekend = ["Sat", "Sun"].includes(dayName);
                        return (
                          <td
                            key={d}
                            className={`px-2 py-2 text-center border-r border-gray-100 ${isWeekend ? "bg-blue-50/20" : ""}`}
                          >
                            {rec ? (
                              <div className="flex flex-col items-center gap-0.5">
                                <StatusBadge status={rec.presentStatus} />
                                {rec.inTime && (
                                  <span className="text-[9px] text-emerald-600 whitespace-nowrap font-medium">
                                    ↑ {rec.inTime}
                                  </span>
                                )}
                                {rec.outTime && (
                                  <span className="text-[9px] text-red-500 whitespace-nowrap font-medium">
                                    ↓ {rec.outTime}
                                  </span>
                                )}
                                {rec.workingHours > 0 && (
                                  <span className="text-[9px] text-gray-500 whitespace-nowrap bg-gray-100 px-1.5 py-0.5 rounded-full">
                                    {formatWorkingHours(rec.workingHours)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-300 text-xs">—</span>
                            )}
                          </td>
                        );
                      })}

                      {/* All 14 attendance summary columns */}
                      {SUMMARY_KEYS.map((key) => {
                        const val = emp.attendanceSummary?.[key] ?? 0;
                        const cfg = STATUS_CONFIG[key as string];
                        return (
                          <td
                            key={key as string}
                            className="px-2 py-3 text-center border-l border-gray-100"
                          >
                            <span
                              className={`font-bold text-sm ${val > 0 ? cfg.summaryText : "text-gray-300"}`}
                            >
                              {val}
                            </span>
                          </td>
                        );
                      })}

                      {/* Details button */}
                      <td className="px-4 py-3 whitespace-nowrap border-l border-gray-200">
                        <button
                          onClick={() => setSelectedEmp(emp)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0f7c89] text-[#0f7c89] text-xs font-semibold hover:bg-[#0f7c89]/5 transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer legend */}
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2 text-xs text-gray-400">
            <span>
              {filteredEmployees.length} of {employees.length} employees ·{" "}
              {filteredDates.length} days
            </span>
            <div className="flex items-center gap-3 flex-wrap">
              {SUMMARY_KEYS.map((key) => (
                <span key={key as string} className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${STATUS_CONFIG[key as string].dot}`}
                  />
                  <span className="text-gray-500">{key as string}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedEmp && (
        <EmployeeDetailModal
          emp={selectedEmp}
          dates={filteredDates}
          onClose={() => setSelectedEmp(null)}
        />
      )}
    </div>
  );
};

export default EmpAttendanceReport;
