"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  Calendar,
  Loader2,
  CalendarRange,
  MoveRight,
  Search,
  RotateCcw,
  CircleCheck,
  CircleX,
  SquareArrowLeft,
  Trash2,
  AlertTriangle,
  Users,
  Clock,
  Eye,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  GraduationCap,
  Calendar1,
  BarChart3,
  Filter,
  Download,
  Activity,
} from "lucide-react";
import AttendanceBulkUpload from "./AttendanceBulkUpload";

import toast from "react-hot-toast";

import { AttendanceEvents, AttendanceRecord } from "@/types/Attendance";
import {
  Calendar as DatePickerCalendar,
  DateRangePicker,
} from "react-date-range";
import { Dialog, DialogContent, DialogTrigger } from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Input } from "../ui/input";
import {
  fetchAttendanceAPI,
  deleteAttendanceByDate,
  exportStudentAttendanceReportByDate,
} from "@/server/sessions";
import { getAttendanceByDate } from "@/server/server";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";
import AttendanceBulkUploadNewSheet from "./AttendanceBulkUploadNewSheet";
import SendAbsentMessages from "./SendAbsentMessages";
import { Select, SelectContent, SelectItem, SelectTrigger } from "../ui/select";
import Image from "next/image";
import { StudentFormData } from "@/types/Student";
// import { SelectContent, SelectTrigger } from "@radix-ui/react-select";

export function AttendanceReports() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [student, setStudent] = useState<StudentFormData | null>(null);
  const [attendanceByDate, setAttendanceByDate] = useState<AttendanceRecord[]>(
    [],
  );
  const [selectedTab, setSelectedTab] = useState<"GENERAL" | "STUDENT">(
    "GENERAL",
  );
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportRange, setExportRange] = useState<{
    startDate: Date | null;
    endDate: Date | null;
    key: string;
  }>({
    startDate: null,
    endDate: null,
    key: "selection",
  });
  const [isExporting, setIsExporting] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectionRange, setSelectionRange] = useState<{
    startDate: Date | null;
    endDate: Date | null;
    key: string;
  }>({
    startDate: null,
    endDate: null,
    key: "selection",
  });
  const rollNoRef = useRef<HTMLInputElement>(null);
  const pageNoRef = useRef<HTMLInputElement>(null);
  const [events, setEvents] = useState<AttendanceEvents[]>([]);
  const [showDateRangeSelector, setShowDateRangeSelector] =
    useState<boolean>(false);
  const [rollNumber, setRollNumber] = useState<number>();

  const [isLoading, setIsLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [dateToDelete, setDateToDelete] = useState<Date | null>(null);
  const [deletingDate, setDeletingDate] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    total: 0,
    limit: 30,
    totalPages: 0,
  });
  const [selectedDatePagination, setSelectedDatePagination] = useState({
    page: 1,
    total: 0,
    limit: 30,
    totalPages: 0,
  });

  // console.log(pagination);

  useEffect(() => {
    const handleSearch = async () => {
      console.log(selectedTab, rollNumber);
      if (selectedTab === "STUDENT" && !rollNumber) {
        return;
      }
      // console.log(selectedTab, rollNumber);

      const queryString = `page=${pagination.page}&limit=${pagination.limit
        }&startDate=${selectionRange.startDate
          ? selectionRange.startDate.toISOString().split("T")[0]
          : ""
        }&endDate=${selectionRange.endDate
          ? selectionRange.endDate.toISOString().split("T")[0]
          : ""
        }&searchmode=${selectedTab}&isDateRange=${selectionRange.startDate !== null
        }&rollno=${rollNumber ? rollNumber : ""}`;

      try {
        const response = await fetchAttendanceAPI(queryString);
        console.log(response);
        toast.success("Attendance fetched successfully");
        setAttendance(response.data.attendence);
        setStudent(response.data.student);
        setPagination(response.data.pagination);
        // console.log(selectedTab, response.data.attendence);

        if (selectedTab === "STUDENT") {
          const events =
            Array.isArray(response.data.attendence) &&
            response.data.attendence.map((item: AttendanceRecord) => ({
              title: `${item.inTime} - ${item.outTime}`,
              start: item.date,
              allDay: true,
              extendedProps: {
                inTime: `In Time: ${item?.inTime ?? "-"}`,
                outTime: `Out Time: ${item?.outTime ?? "-"}`,
                status: `${item?.presentStatus ?? "-"}`,
                statusPrint: `Present Status: ${item?.presentStatus?.toUpperCase() ?? "-"}`,
              },
            }));

          setEvents(events);
        }
      } catch (error: any) {
        console.log(error);
        toast.error(
          error?.response?.data?.message || "Unable to fetch attendance",
        );
      }
    };
    handleSearch();
  }, [selectedTab, rollNumber, selectionRange, pagination.page]);

  useEffect(() => {
    const handleSearch = async () => {
      const response = await getAttendanceByDate(
        selectedDate,
        selectedDatePagination.page,
        selectedDatePagination.limit,
      );
      setAttendanceByDate(response.data);
      // console.log(response);

      setSelectedDatePagination(response.pagination);
    };
    if (selectedDate) {
      handleSearch();
    }
  }, [selectedDate, selectedDatePagination.page]);

  const handleDatesSet = async (info: any) => {
    const viewDate = info.view.currentStart; // any date inside the month
    // console.log(info);

    const monthStart = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);

    const monthEnd = new Date(
      viewDate.getFullYear(),
      viewDate.getMonth() + 1,
      0, // last day of month
    );
    if (selectedTab === "STUDENT" && !rollNumber) {
      return;
    }
    const queryString = `page=${pagination.page}&limit=${pagination.limit
      }&startDate=${monthStart.toLocaleDateString(
        "en-CA",
      )}&endDate=${monthEnd.toLocaleDateString(
        "en-CA",
      )}&searchmode=${selectedTab}&isDateRange=${selectionRange.startDate !== null
      }&rollno=${rollNumber}`;

    try {
      const response = await fetchAttendanceAPI(queryString);
      console.log(response);
      toast.success("Attendance fetched successfully");
      setAttendance(response.data.attendence);
      setPagination(response.data.pagination);
      console.log(selectedTab, response.data.attendence);
      setSelectionRange({
        startDate: new Date(monthStart.toLocaleDateString("en-CA")),
        endDate: new Date(monthEnd.toLocaleDateString("en-CA")),
        key: "selection",
      });
      if (selectedTab === "STUDENT") {
        const events =
          Array.isArray(response.data.attendence) &&
          response.data.attendence.map((item: AttendanceRecord) => ({
            title: `${item.inTime} - ${item.outTime}`,
            start: item.date,
            allDay: true,
            extendedProps: {
              inTime: `In Time: ${item.inTime?.toLowerCase() === "n/a" ? "-" : item.inTime}`,
              outTime: `Out Time: ${item.outTime?.toLowerCase() === "n/a" ? "-" : item.outTime}`,
              status:
                item.presentStatus?.toLowerCase() === "n/a"
                  ? "-"
                  : item.presentStatus,
              // rollNo: `Roll. NO. ${rollNumber}`,
            },
          }));

        // setEvents(events);
      }
    } catch (error: any) {
      console.log(error);
      toast.error(
        error?.response?.data?.message || "Unable to fetch attendance",
      );
    }

    // console.log(selectionRange);
  };

  // console.log(events);

  const handleRefresh = () => {
    // fetchAttendanceData();
  };

  const handleDeleteAttendance = async (date: Date) => {
    try {
      const formattedDate = new Date(date)?.toISOString().split("T")[0]; // Format as YYYY-MM-DD
      setDeletingDate(formattedDate);

      // Use the server function instead of direct fetch
      await deleteAttendanceByDate(formattedDate);

      toast.success("Attendance deleted successfully");

      // Refresh the attendance data
      const queryString = `page=${pagination.page}&limit=${pagination.limit
        }&startDate=${selectionRange.startDate
          ? selectionRange.startDate.toISOString().split("T")[0]
          : ""
        }&endDate=${selectionRange.endDate
          ? selectionRange.endDate.toISOString().split("T")[0]
          : ""
        }&searchmode=${selectedTab}&isDateRange=${selectionRange.startDate !== null
        }&rollno=${rollNumber ? rollNumber : ""}`;

      const refreshResponse = await fetchAttendanceAPI(queryString);
      setAttendance(refreshResponse.data.attendence);
      setPagination(refreshResponse.data.pagination);
    } catch (error: any) {
      console.error("Delete error:", error);
      toast.error(
        error?.response?.data?.message || "Failed to delete attendance",
      );
    } finally {
      setDeletingDate(null);
      setDeleteConfirmOpen(false);
      setDateToDelete(null);
    }
  };

  // For roll number mode, use server-side pagination; for date mode, show all records

  const handleSelect = (ranges: any) => {
    // console.log(ranges);

    setSelectionRange({
      startDate: ranges.selection.startDate,
      endDate: ranges.selection.endDate,
      key: "selection",
    });
  };

  const ROLE = useAppSelector((state: RootState) => state.auth.role);
  const formatDateForApi = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;

  const handleExport = async () => {
    const date = exportRange.startDate;

    if (!date) {
      toast.error("Select a date");
      return;
    }

    const formattedDate = formatDateForApi(date);
    setIsExporting(true);

    try {
      const blob = await exportStudentAttendanceReportByDate(formattedDate);
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `student-attendance-${formattedDate}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      setExportDialogOpen(false);
      toast.success("Attendance report downloaded");
    } catch (error: any) {
      console.error("Failed to download attendance report:", error);
      let message = "Unable to download attendance report";
      if (error?.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const json = JSON.parse(text);
          message = json.message || json.error || message;
        } catch {
          // not JSON, fallback to default message
        }
      } else if (error?.response?.data?.message) {
        message = error.response.data.message;
      } else if (error?.response?.data?.error) {
        message = error.response.data.error;
      } else if (error?.message) {
        message = error.message;
      }
      toast.error(message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Modern Header */}
      <div className="relative bg-white rounded-2xl p-8 mb-2 border-2  border-slate-200 overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-brand-n"></div>
        <div
          className={`flex ${selectedTab === "STUDENT" ? "flex-col items-start" : "flex-row items-center"}  flex-wrap gap-10 justify-between`}
        >
          <div className="flex items-center gap-6 justify-between w-full">
            <div className="relative flex items-start justify-start flex-col gap-4">
              <div className="relative flex items-center justify-center flex-row gap-4">
                <div className="bg-brand-n rounded-2xl p-4 shadow-lg w-fit">
                  <Users className="h-6 w-6 text-white" />
                </div>
                {/* <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white"></div> */}
                <div>
                  <h1 className="text-2xl font-bold text-slate-800 mb-3">
                    Student Attendance Management
                  </h1>
                  <p className="text-slate-600 flex items-center gap-3 text-lg font-medium">
                    {/* <Activity className="h-5 w-5 text-brand-n" /> */}
                    Track, analyze, and manage student attendance records
                  </p>
                </div>
              </div>
              <div className="flex gap-4">
                {/* <AttendanceBulkUpload onUploadSuccess={handleRefresh} /> */}
                {["SUPER_ADMIN", "STORE_ADMIN", "ACCOUNTS"].includes(ROLE) && (
                  <>
                    <AttendanceBulkUploadNewSheet
                      onUploadSuccess={handleRefresh}
                    />
                    <SendAbsentMessages />
                  </>
                )}

                <Select
                  defaultValue="GENERAL"
                  // className="w-fit"
                  onValueChange={(value) => {
                    setShowDateRangeSelector(false);
                    setRollNumber(undefined);
                    setStudent(null);
                    setSelectionRange({
                      startDate: null,
                      endDate: null,
                      key: "selection",
                    });
                    setSelectedTab(value as "GENERAL" | "STUDENT");
                  }}
                // style={{ width: "fit-content" }}
                >
                  <SelectTrigger className="bg-white border w-fit border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl px-4 py-2 flex items-center gap-3 font-semibold transition-all duration-300">
                    Select Report Type
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-slate-300 rounded-xl shadow-lg w-fit">
                    <SelectItem
                      value="GENERAL"
                    // onSelect={() => setSelectedTab("GENERAL")}
                    >
                      General Report
                    </SelectItem>
                    <SelectItem
                      value="STUDENT"

                    // onSelect={() => setSelectedTab("STUDENT")}
                    >
                      Student Report
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* display student information */}
            {student != null && selectedTab === "STUDENT" && (
              <div className={`flex flex-row justify-end items-center gap-6`}>
                <div>
                  {/* image */}
                  <Image
                    src={
                      student?.image?.url || "https://placehold.co/600x400/png"
                    }
                    alt={"Student | Emp name"}
                    width={100}
                    height={100}
                    className="rounded-2xl h-40 w-40 object-cover border-4 border-slate-200 shadow-lg"
                  />
                </div>
                <div className="bg-cyan-100 px-4 py-3 rounded-2xl border-2 border-brand-n">
                  <h2 className="text-lg font-semibold text-slate-700">
                    {student?.rollNo ?? "-"} |{" "}
                    {student?.batch?.toUpperCase() ?? "-"}
                  </h2>
                  <p className="text-slate-600">
                    {" "}
                    <b> NAME:</b> {student?.name?.toUpperCase() ?? "-"}
                  </p>
                  <p className="text-slate-600">
                    {" "}
                    <b> F. NAME:</b>{" "}
                    {student?.parent?.fatherName.toUpperCase() ?? "-"}
                  </p>
                  <p className="text-slate-600">
                    {" "}
                    <b> M. NAME:</b>{" "}
                    {student?.parent?.motherName.toUpperCase() ?? "-"}
                  </p>
                  <p className="text-slate-600">
                    {" "}
                    <b> P. Contact:</b>{" "}
                    {student?.parent?.parentContact.toUpperCase() ?? "-"}
                  </p>
                  <p className="text-slate-600">
                    {" "}
                    <b> STATUS:</b> {student?.status?.toUpperCase() ?? "-"}
                  </p>
                  <p className="text-slate-600">
                    {" "}
                    <b> SESSION:</b> {student?.sessionYear ?? "-"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {!selectedDate ? (
        <Card className="bg-white rounded-2xl  border-2 overflow-hidden backdrop-blur-sm">
          <CardHeader className="bg-slate-50 border-2 border-b border-slate-200 p-8">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-4 text-2xl font-bold text-slate-800">
                <div className="bg-brand-n rounded-xl p-2">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                Recent Attendance
              </CardTitle>
              <div className="flex w-fit flex-row items-center gap-4 flex-wrap">
                {/* <Button
                  onClick={() => {
                    setShowDateRangeSelector(false);
                    setRollNumber(undefined);
                    setSelectionRange({
                      startDate: null,
                      endDate: null,
                      key: "selection",
                    });
                    setSelectedTab("GENERAL");
                  }}
                  className={`px-8 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 border-2 border-brand-d ${
                    selectedTab === "GENERAL"
                      ? "bg-brand-n  text-white transform scale-105"
                      : "bg-white text-slate-700 hover:bg-slate-100 hover:text-brand-n border border-slate-200"
                  }`}
                >
                  <BarChart3 className="h-5 w-5" />
                  General Report
                </Button>
                <Button
                  onClick={() => {
                    setSelectedTab("STUDENT");
                    setShowDateRangeSelector(false);
                    setRollNumber(undefined);
                    setSelectionRange({
                      startDate: null,
                      endDate: null,
                      key: "selection",
                    });
                  }}
                  className={`px-8 py-3 rounded-xl font-semibold transition-all duration-300 flex items-center gap-3 border-2 border-brand-d ${
                    selectedTab === "STUDENT"
                      ? "bg-brand-n text-white transform scale-105"
                      : "bg-white text-slate-700 hover:bg-slate-100 hover:text-brand-n border border-slate-200"
                  }`}
                >
                  <GraduationCap className="h-5 w-5" />
                  Student Attendance
                </Button> */}
                {/* Export Button */}
                {selectedTab === "GENERAL" && (
                  <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-brand-n text-white border-2 border-brand-d rounded-xl px-6 py-3 flex items-center gap-3 font-semibold transition-all duration-300">
                        <Download className="h-5 w-5" />
                        Export Data
                      </Button>
                    </DialogTrigger>

                    <DialogContent className="w-[390px] max-w-[calc(100vw-1rem)] p-3">
                      <div className="w-full space-y-3">
                        <h2 className="text-lg font-semibold">Export Attendance</h2>

                        <div className="export-date-calendar">
                          <DatePickerCalendar
                            date={exportRange.startDate ?? new Date()}
                            months={1}
                            onChange={(date: any) => {
                              setExportRange({
                                startDate: date,
                                endDate: date,
                                key: "selection",
                              });
                            }}
                          />
                        </div>

                        <Button
                          onClick={handleExport}
                          disabled={
                            isExporting || !exportRange.startDate || !exportRange.endDate
                          }
                          className="w-full bg-brand-n text-white"
                        >
                          {isExporting ? "Exporting..." : "Export"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                {/* date filter */}
                {selectedTab === "GENERAL" && (
                  <Dialog
                    open={showDateRangeSelector}
                    onOpenChange={setShowDateRangeSelector}
                  >
                    <DialogTrigger asChild>
                      <Button className="bg-brand-n text-white border-2 border-brand-d rounded-xl px-6 py-3 flex items-center gap-3 font-semibold transition-all duration-300">
                        <Filter className="h-5 w-5" />
                        Date Filter
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-fit">
                      <DateRangePicker
                        ranges={[selectionRange]}
                        onChange={handleSelect}
                      />
                    </DialogContent>
                  </Dialog>
                )}

                {/* roll number filter*/}
                {selectedTab === "STUDENT" && (
                  <div className="flex items-center gap-3 bg-gradient-to-r from-slate-50 to-blue-50 rounded-xl p-4 border border-slate-200 shadow-inner">
                    <div className="bg-brand-n rounded-lg p-2">
                      <GraduationCap className="h-5 w-5 text-white" />
                    </div>
                    <Input
                      type="number"
                      placeholder="Enter student roll number"
                      name="rollNo"
                      id="rollNo"
                      ref={rollNoRef}
                      onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                        if (e.key.toLowerCase() === "enter") {
                          if (
                            rollNoRef.current &&
                            rollNoRef.current.valueAsNumber > 1000
                          ) {
                            setRollNumber(rollNoRef.current.valueAsNumber);
                          }
                        }
                      }}
                      // value={rollNumber}
                      className="w-56 border-1 border-slate-300 outline-2 outline-slate-300 bg-white/70 backdrop-blur-sm focus:ring-2 focus:ring-blue-500 rounded-lg font-medium"
                    />
                  </div>
                )}

                {/* search button here */}
                <Button
                  onClick={() => {
                    if (rollNoRef.current) {
                      if (rollNoRef.current.valueAsNumber > 1000) {
                        setRollNumber(rollNoRef.current.valueAsNumber);
                      }
                    }
                  }}
                  className="bg-green-500 hover:bg-green-600 text-white border-2 border-green-700 rounded-xl px-6 py- flex items-center gap-3 font-semibold transition-all duration-300"
                >
                  <Search className="h-5 w-5" />
                  Search
                </Button>
              </div>
            </div>
            {/* display the selected date range */}
            {selectionRange.startDate && selectionRange.endDate && (
              <div className="mt-4 p-4 bg-brand-n rounded-lg border border-brand-l">
                <div className="flex items-center justify-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar1 className="h-5 w-5 text-white" />
                    <span className="text-sm font-medium text-white">
                      Selected Range:
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-sm font-semibold text-white">
                    <span className="bg-brand-d text-white px-3 py-1 rounded-md shadow-sm">
                      {selectionRange.startDate.toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                    <MoveRight className="h-4 w-4 text-white" />
                    <span className="bg-brand-d text-white px-3 py-1 rounded-md shadow-sm">
                      {selectionRange.endDate.toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardHeader>
          <CardContent className="p-8">
            {isLoading ? (
              <div className="flex flex-col justify-center items-center py-16">
                <div className="relative">
                  <div className="w-16 h-16 bg-brand-l rounded-full animate-pulse"></div>
                  <Loader2 className="h-12 w-12 animate-spin text-white absolute top-2 left-2" />
                </div>
                <span className="mt-6 text-slate-600 text-lg font-medium">
                  Loading attendance data...
                </span>
                <div className="mt-4 w-48 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="w-full h-full bg-brand-l animate-pulse"></div>
                </div>
              </div>
            ) : (
              <>
                {/* Attendance table */}
                <div className="overflow-x-auto">
                  {selectedTab === "GENERAL" && (
                    <div className="space-y-6">
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xl">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-brand-d hover:bg-brand-n text-white">
                              <TableHead className="text-white font-bold text-center py-4">
                                #
                              </TableHead>
                              <TableHead className="text-white font-bold text-center py-4">
                                <div className="flex items-center justify-center gap-3">
                                  <Calendar1 className="h-5 w-5" />
                                  Date
                                </div>
                              </TableHead>
                              <TableHead className="text-white font-bold text-center py-4">
                                <div className="flex items-center justify-center gap-3">
                                  <Users className="h-5 w-5" />
                                  Records
                                </div>
                              </TableHead>
                              {(ROLE === "SUPER_ADMIN" ||
                                ROLE === "STORE_ADMIN") && (
                                  <TableHead className="text-white font-bold text-center py-4">
                                    <div className="flex items-center justify-center gap-3">
                                      <Activity className="h-5 w-5" />
                                      Actions
                                    </div>
                                  </TableHead>
                                )}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {Array.isArray(attendance) &&
                              attendance.length > 0 &&
                              attendance.map((record, idx) => (
                                <TableRow
                                  key={idx}
                                  className=" transition-all duration-300 border-b border-slate-100"
                                >
                                  <TableCell className="font-bold text-center text-slate-700 py-6">
                                    <div className="border-2 border-brand-n text-black rounded-full w-10 h-10 flex items-center justify-center mx-auto font-bold ">
                                      {idx + 1}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center py-6">
                                    <div className="flex flex-col items-center">
                                      <span className="font-bold text-slate-800 text-lg">
                                        {new Date(
                                          record.date,
                                        ).toLocaleDateString("en-IN", {
                                          day: "numeric",
                                          month: "short",
                                        })}
                                      </span>
                                      <span className="text-sm text-slate-500 font-medium">
                                        {new Date(
                                          record.date,
                                        ).toLocaleDateString("en-IN", {
                                          year: "numeric",
                                        })}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-center py-6">
                                    <div className="bg-brand-n text-white px-4 py-2 rounded-2xl inline-flex items-center gap-3 font-bold">
                                      <Users className="h-5 w-5" />
                                      {record?.count ?? "-"}
                                    </div>
                                  </TableCell>
                                  {["SUPER_ADMIN", "STORE_ADMIN"].includes(
                                    ROLE,
                                  ) && (
                                      <TableCell className="py-6">
                                        <div className="flex flex-row gap-3 justify-center">
                                          <Button
                                            onClick={() => {
                                              setSelectionRange((prev) => ({
                                                ...prev,
                                                startDate: new Date(record.date),
                                                endDate: new Date(record.date),
                                                key: "selection",
                                              }));
                                              setSelectedDate(record.date);
                                            }}
                                            className="bg-brand-n hover:bg-brand-d text-white  rounded-xl px-4 py-2 flex items-center gap-2 font-semibold transition-all duration-300 transform hover:scale-105"
                                            size="sm"
                                          >
                                            <Eye className="h-4 w-4" />
                                            View Details
                                          </Button>
                                          {ROLE === "SUPER_ADMIN" && (
                                            <Button
                                              onClick={() => {
                                                setDateToDelete(record.date);
                                                setDeleteConfirmOpen(true);
                                              }}
                                              disabled={
                                                deletingDate ===
                                                new Date(record.date)
                                                  .toISOString()
                                                  .split("T")[0]
                                              }
                                              className="bg-red-500 hover:bg-red-600 text-white rounded-xl px-4 py-2 flex items-center gap-2 font-semibold transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:transform-none"
                                              size="sm"
                                            >
                                              {deletingDate ===
                                                new Date(record.date)
                                                  .toISOString()
                                                  .split("T")[0] ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                              ) : (
                                                <Trash2 className="h-4 w-4" />
                                              )}
                                              {deletingDate ===
                                                new Date(record.date)
                                                  .toISOString()
                                                  .split("T")[0]
                                                ? "Deleting..."
                                                : "Delete"}
                                            </Button>
                                          )}
                                        </div>
                                      </TableCell>
                                    )}
                                </TableRow>
                              ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Enhanced Pagination */}
                      <div className="flex items-center justify-between bg-brand-l px-6 py-4 rounded-lg border">
                        <div className="flex items-center gap-4">
                          <Button
                            disabled={pagination.page <= 1}
                            onClick={() =>
                              setPagination((prev) => ({
                                ...prev,
                                page: prev.page - 1,
                              }))
                            }
                            className="flex items-center gap-2 bg-brand-d border border-gray-300 text-white hover:bg-brand-l disabled:opacity-50"
                            size="sm"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            Previous
                          </Button>
                          <Button
                            disabled={pagination.page >= pagination.totalPages}
                            onClick={() =>
                              setPagination((prev) => ({
                                ...prev,
                                page: prev.page + 1,
                              }))
                            }
                            className="flex items-center gap-2 bg-brand-d  border border-gray-300 text-white hover:bg-brand-l disabled:opacity-50"
                            size="sm"
                          >
                            Next
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-sm text-white">
                            Page{" "}
                            <span className="font-semibold">
                              {pagination.page}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold">
                              {pagination.totalPages}
                            </span>
                          </span>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              placeholder="Page"
                              ref={pageNoRef}
                              className="w-20 h-8 text-center"
                            />
                            <Button
                              onClick={() => {
                                if (pageNoRef.current) {
                                  const value = pageNoRef.current.valueAsNumber;
                                  if (
                                    value >= 1 &&
                                    value <= pagination.totalPages
                                  ) {
                                    setPagination((prev) => ({
                                      ...prev,
                                      page: value,
                                    }));
                                  }
                                }
                              }}
                              className="bg-brand-n hover:bg-brand-d text-white h-8 px-3"
                              size="sm"
                            >
                              Go
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {selectedTab === "STUDENT" && (
                    <FullCalendar
                      plugins={[dayGridPlugin]}
                      initialView="dayGridMonth"
                      events={events}
                      datesSet={handleDatesSet}
                      eventContent={(arg) => {
                        console.log(arg?.event?._def?.extendedProps);

                        return (
                          <div
                            className={` ${arg?.event?._def?.extendedProps?.status === "A"
                              ? "bg-red-600 text-white font-bold"
                              : arg?.event?._def?.extendedProps?.status ===
                                "P"
                                ? "bg-green-600 text-white font-bold"
                                : arg?.event?._def?.extendedProps?.status?.toLowerCase() ===
                                  "ho"
                                  ? "bg-orange-600 text-white font-bold"
                                  : arg?.event?._def?.extendedProps?.status?.toLowerCase() ===
                                    "co"
                                    ? "bg-cyan-600 text-white font-bold"
                                    : "bg-gray-600 text-white font-bold"
                              } flex flex-row gap-1 flex-wrap px-2 py-3 items-center`}
                            style={{ fontSize: "11px" }}
                          >
                            <div>{arg.event.extendedProps.inTime}</div>
                            <div>{arg.event.extendedProps.outTime}</div>
                            {/* <div>{arg.event.extendedProps.rollNo}</div> */}
                            <div>
                              {arg?.event?._def?.extendedProps.statusPrint}
                            </div>
                          </div>
                        );
                      }}
                      height="auto"
                    />
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="bg-white rounded-2xl shadow-2xl border-0 overflow-hidden backdrop-blur-sm">
            <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 border-b border-slate-200/50 p-8">
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-4 text-2xl font-bold text-slate-800">
                  <div className="bg-brand-n rounded-xl p-2">
                    <Clock className="h-6 w-6 text-white" />
                  </div>
                  <span>Attendance Details</span>
                  <span className="text-lg font-normal text-slate-500">|</span>
                  <span className="text-xl font-bold bg-brand-n text-white rounded-xl p-1 ">
                    {new Date(selectedDate)?.toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      weekday: "long",
                    })}
                  </span>
                </CardTitle>
                <Button
                  onClick={() => {
                    setSelectedDatePagination({
                      page: 1,
                      total: 0,
                      limit: 30,
                      totalPages: 0,
                    });
                    setSelectedDate(undefined);
                    setAttendanceByDate([]);
                    setPagination({
                      page: 1,
                      total: 0,
                      limit: 30,
                      totalPages: 0,
                    });
                    setAttendance([]);
                    setSelectionRange({
                      startDate: null,
                      endDate: null,
                      key: "selection",
                    });
                    setRollNumber(undefined);
                    setSelectedTab("GENERAL");
                  }}
                  className="bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white rounded-xl px-6 py-3 flex items-center gap-3 font-semibold shadow-lg transition-all duration-300 transform hover:scale-105"
                >
                  <SquareArrowLeft className="h-5 w-5" />
                  Back to Overview
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="bg-brand-l rounded-lg border border-gray-200 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-brand-n text-white">
                      <TableHead className="text-white font-semibold text-center">
                        #
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Calendar1 className="h-4 w-4" />
                          Date
                        </div>
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        <div className="flex items-center justify-center gap-2">
                          <GraduationCap className="h-4 w-4" />
                          Roll No
                        </div>
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Clock className="h-4 w-4" />
                          In Time
                        </div>
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Clock className="h-4 w-4" />
                          Out Time
                        </div>
                      </TableHead>
                      <TableHead className="text-white font-semibold text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Activity className="h-4 w-4" />
                          Status
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Array.isArray(attendanceByDate) &&
                      attendanceByDate.length > 0 &&
                      attendanceByDate.map((record, idx) => (
                        <TableRow
                          key={idx}
                          className="bg-white text-brand-d hover:bg-gray-100 transition-all duration-300 border-b border-slate-100"
                        >
                          <TableCell className="text-center py-6">
                            <div className="bg-brand-n text-white rounded-full w-10 h-10 flex items-center justify-center mx-auto font-bold ">
                              {idx + 1}
                            </div>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            <span className="font-bold text-slate-800 text-lg">
                              {new Date(record.date).toLocaleDateString(
                                "en-IN",
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                },
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            <div className="bg-brand-n text-white px-4 py-2 rounded-full inline-block font-bold ">
                              {record?.rollNo ?? "N/A"}
                            </div>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            <span className="bg-brand-n text-white px-3 py-2 rounded-lg font-bold ">
                              {record?.inTime ?? "N/A"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            <span className="bg-brand-n text-white px-3 py-2 rounded-lg font-bold ">
                              {record?.outTime ?? "N/A"}
                            </span>
                          </TableCell>
                          <TableCell className="text-center py-6">
                            {record?.presentStatus === "P" ? (
                              <div className="flex items-center justify-center gap-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-4 py-2 rounded-full ">
                                <CircleCheck className="h-5 w-5" />
                                <span className="font-bold">Present</span>
                              </div>
                            ) : record?.presentStatus === "A" ? (
                              <div className="flex items-center justify-center gap-3 bg-gradient-to-r from-red-500 to-pink-500 text-white px-4 py-2 rounded-full ">
                                <CircleX className="h-5 w-5" />
                                <span className="font-bold">Absent</span>
                              </div>
                            ) : record?.presentStatus === "L" ? (
                              <div className="flex items-center justify-center gap-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-2 rounded-full ">
                                <Clock className="h-5 w-5" />
                                <span className="font-bold">Late</span>
                              </div>
                            ) : record?.presentStatus === "E" ? (
                              <div className="flex items-center justify-center gap-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-full ">
                                <Clock className="h-5 w-5" />
                                <span className="font-bold">Early</span>
                              </div>
                            ) : (
                              <span className="bg-gradient-to-r from-gray-500 to-slate-600 text-white px-4 py-2 rounded-full font-bold shadow-md">
                                {record?.presentStatus}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>

              {/* Enhanced Detailed Pagination */}
              <div className="flex items-center justify-between bg-brand-l px-6 py-4 border-t">
                <div className="flex items-center gap-4">
                  <Button
                    disabled={selectedDatePagination.page <= 1}
                    onClick={() => {
                      if (selectedDatePagination.page > 1) {
                        setSelectedDatePagination((prev) => ({
                          ...prev,
                          page: prev.page - 1,
                        }));
                      }
                    }}
                    className="flex items-center gap-2 bg-blue-800 border border-gray-300 text-white hover:bg-brand-l disabled:opacity-50"
                    size="sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    disabled={
                      selectedDatePagination.page >=
                      selectedDatePagination.totalPages
                    }
                    onClick={() => {
                      if (
                        selectedDatePagination.page <
                        selectedDatePagination.totalPages
                      ) {
                        setSelectedDatePagination((prev) => ({
                          ...prev,
                          page: prev.page + 1,
                        }));
                      }
                    }}
                    className="flex items-center gap-2  bg-brand-n border border-gray-300 text-white hover:bg-brand-l disabled:opacity-50"
                    size="sm"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm text-white">
                    Page{" "}
                    <span className="font-semibold">
                      {selectedDatePagination.page}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold">
                      {selectedDatePagination.totalPages}
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="Page"
                      ref={pageNoRef}
                      className="w-20 h-8 text-center"
                    />
                    <Button
                      onClick={() => {
                        if (pageNoRef.current) {
                          const value = pageNoRef.current.valueAsNumber;
                          if (
                            value >= 1 &&
                            value <= selectedDatePagination.totalPages
                          ) {
                            setSelectedDatePagination((prev) => ({
                              ...prev,
                              page: value,
                            }));
                          }
                        }
                      }}
                      className="bg-brand-n hover:bg-brand-d text-white h-8 px-3"
                      size="sm"
                    >
                      Go
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Confirm Deletion
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete all attendance records for{" "}
              <strong>
                {new Date(dateToDelete!).toLocaleDateString("en-IN", {
                  year: "numeric",
                  month: "2-digit",
                  day: "numeric",
                } as const)}
              </strong>
              ?
              <br />
              <span className="text-red-600 font-semibold">
                This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingDate !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                dateToDelete && handleDeleteAttendance(dateToDelete)
              }
              disabled={deletingDate !== null}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {deletingDate !== null ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
