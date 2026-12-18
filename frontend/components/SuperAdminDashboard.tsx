"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  DollarSign,
  TrendingUp,
  BarChart3,
  //   LogOut
} from "lucide-react";
import toast from "react-hot-toast";
// import { confirmAlert } from "react-confirm-alert";
// import "react-confirm-alert/src/react-confirm-alert.css";
import { getSummaryStats } from "../server/server";
import { fetchAllSessionsAndCurrentSession } from "../server/sessions";
import StatsCharts from "./StatsCharts";
import BatchCharts from "./BatchCharts";
import { useAppSelector } from "./redux/hooks";
import { RootState } from "./redux/store";
import DisplayBatchDetails from "./super_admin/DisplayBatchDetails";

interface DashboardStats {
  totalStudents: number;
  total_nts: number;
  total_enrolls: number;
  totalRevenue: number;
  totalCollected: number;
  totalPending?: number;
}

interface BatchWiseStats {
  _id: string | null;
  count: number;
}

interface AttendanceStats {
  date: string;
  present: number;
  absent: number;
  total?: number;
}

interface FeeStatus {
  rollNo: string;
  studentName: string;
  totalFees: number;
  collected: number;
  pending: number;
  status: "paid" | "partial" | "pending";
}

interface TestAttendance {
  date: string;
  testName: string;
  present: number;
  absent: number;
  total?: number;
}

interface SessionYear {
  _id: string;
  sessionYear: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

interface SummaryStatsResponse {
  totalStudents: number;
  batchWise: BatchWiseStats[];
  totalRevenue: number;
  totalCollected: number;
  attendanceByDate: Record<string, { present: number; absent: number }>;
  weekAttendance: Record<string, { present: number; absent: number }>;
  testAttendance: TestAttendance[];
}

export interface NTS_PHASE_EXPAND {
  _id?: string;
  total: number;
  hindi: number;
  english: number;
  otherMedium: number;
  boys: number;
  girls: number;
  others: number;
}

const SuperAdminDashboard = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    total_nts: 0,
    total_enrolls: 0,
    totalRevenue: 0,
    totalCollected: 0,
    totalPending: 0,
  });
  const [batchWiseStats, setBatchWiseStats] = useState<BatchWiseStats[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats[]>([]);
  const [ntsPhase1, setNTSPhase1] = useState<NTS_PHASE_EXPAND[]>([]);
  const [ntsPhase1GT, setNTSPhase1GT] = useState<NTS_PHASE_EXPAND>();
  // const [feeStatus, setFeeStatus] = useState<FeeStatus[]>([]);
  const [testAttendance, setTestAttendance] = useState<TestAttendance[]>([]);
  const [admissionCancellationStats, setAdmissionCancellationStats] = useState<{
    activeStudents: number;
    active_nts: number;
    inactive_nts: number;
    inactiveStudents: number;
    totalAdmissionCancellations: number;
    totalAdmissionCancelled: number;
    totalRefunded: number;
    totalRefundProcessed: number;
    ADM_CAN_REFUND: {
      totalRefundRequested: number;
      totalRefundProcessed: number;
      totalRefundPending: number;
    };
  }>({
    activeStudents: 0,
    active_nts: 0,
    inactive_nts: 0,
    inactiveStudents: 0,
    totalAdmissionCancellations: 0,
    totalAdmissionCancelled: 0,
    totalRefunded: 0,
    totalRefundProcessed: 0,
    ADM_CAN_REFUND: {
      totalRefundRequested: 0,
      totalRefundProcessed: 0,
      totalRefundPending: 0,
    },
  });

  const [batchDataRegular, setBatchDataRegular] = useState<
    {
      batch: string;
      batchWiseEnthuse: [{ _id: string; count: number }];
    }[]
  >([]);
  const [batchDataNTS, setBatchDataNTS] = useState<
    {
      batch: string;
      batchWiseNTS: [{ _id: string; count: number }];
    }[]
  >([]);

  // const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  // const [selectedWeek, setSelectedWeek] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [sessionYears, setSessionYears] = useState<SessionYear[]>([]);
  const [selectedSessionYear, setSelectedSessionYear] = useState<string>("");

  // Fetch session years on mount
  useEffect(() => {
    const fetchSessionYears = async () => {
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        if (response.success && response.data?.ALL_SESSIONS) {
          setSessionYears(response.data.ALL_SESSIONS);
          // Set current session as default
          if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
            setSelectedSessionYear(
              response.data.CURRENT_SESSION.sessionYear.sessionYear,
            );
          }
        }
      } catch (error) {
        console.error("Error fetching session years:", error);
        toast.error("Failed to load session years");
      }
    };
    fetchSessionYears();
  }, []);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        if (!selectedSessionYear) return;

        setLoading(true);

        // Fetch summary stats from the new API
        const summaryData = await getSummaryStats(selectedSessionYear);

        // console.log(summaryData);

        // Transform the data to match our component state

        setAdmissionCancellationStats({
          activeStudents: summaryData?.activeStudents || 0,
          active_nts: summaryData?.TOTAL_NTS_ACTIVE || 0,
          inactive_nts: summaryData?.TOTAL_NTS_CANCELLED || 0,
          inactiveStudents: summaryData?.inactiveStudents || 0,
          totalAdmissionCancellations:
            summaryData?.totalAdmissionCancellations || 0,
          totalAdmissionCancelled: summaryData?.totalAdmissionCancelled || 0,
          totalRefunded: summaryData?.totalRefunded || 0,
          totalRefundProcessed: summaryData?.totalRefundProcessed || 0,
          ADM_CAN_REFUND: {
            totalRefundRequested:
              summaryData?.ADM_CAN_REFUND?.totalRefundRequested || 0,
            totalRefundProcessed:
              summaryData?.ADM_CAN_REFUND?.totalRefundProcessed || 0,
            totalRefundPending:
              summaryData?.ADM_CAN_REFUND?.totalRefundPending || 0,
          },
        });

        setBatchDataRegular([
          {
            batch: "nurture",
            batchWiseEnthuse: Array.isArray(summaryData?.batchWiseNurture)
              ? summaryData.batchWiseNurture
              : [],
          },
          {
            batch: "enthuse",
            batchWiseEnthuse: Array.isArray(summaryData?.batchWiseEnthuse)
              ? summaryData.batchWiseEnthuse
              : [],
          },
          {
            batch: "achiever",
            batchWiseEnthuse: Array.isArray(summaryData?.batchWiseAchiever)
              ? summaryData.batchWiseAchiever
              : [],
          },
        ]);

        setBatchDataNTS([
          {
            batch: "CW-NTS P1",
            batchWiseNTS: Array.isArray(summaryData?.NTS_P1_CENTER)
              ? summaryData.NTS_P1_CENTER
              : [],
          },
          {
            batch: "CW-NTS P2",
            batchWiseNTS: Array.isArray(summaryData?.NTS_P2_CENTER)
              ? summaryData.NTS_P2_CENTER
              : [],
          },
        ]);
        setStats({
          totalStudents: summaryData.totalStudents,
          total_nts: summaryData?.TOTAL_NTS || 0,
          total_enrolls: summaryData?.TOTAL_CW_ENROLLMENTS || 0,
          totalRevenue: summaryData.totalRevenue,
          totalCollected: summaryData.totalCollected,
          totalPending: summaryData.totalPending,
        });

        setNTSPhase1(summaryData?.centerData);
        setBatchWiseStats(summaryData.batchWise);

        // calculate the grand totals
        if (
          Array.isArray(summaryData?.centerData) &&
          summaryData?.centerData?.length > 0
        ) {
          let GRAND_TOTAL = {
            _id: "",
            total: 0,
            boys: 0,
            girls: 0,
            others: 0,
            english: 0,
            hindi: 0,
            otherMedium: 0,
          };

          summaryData?.centerData.forEach((data: NTS_PHASE_EXPAND) => {
            GRAND_TOTAL = {
              _id: "",
              total: GRAND_TOTAL.total + data.total,
              boys: GRAND_TOTAL.boys + data.boys,
              girls: GRAND_TOTAL.girls + data.girls,
              others: GRAND_TOTAL.others + data.others,
              english: GRAND_TOTAL.english + data.english,
              hindi: GRAND_TOTAL.hindi + data.hindi,
              otherMedium: GRAND_TOTAL.otherMedium + data.otherMedium,
            };
          });

          setNTSPhase1GT(GRAND_TOTAL);
        }

        // Transform attendance data from attendanceByDate
        const attendanceArray: AttendanceStats[] = Object.entries(
          summaryData.attendanceByDate,
        ).map(([date, data]) => ({
          date,
          present: (data as { present: number; absent: number }).present,
          absent: (data as { present: number; absent: number }).absent,
          total:
            (data as { present: number; absent: number }).present +
            (data as { present: number; absent: number }).absent,
        }));
        setAttendanceStats(
          attendanceArray.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          ),
        );
        // Transform test attendance data
        const testAttendanceArray: TestAttendance[] =
          summaryData.testAttendance.map(
            (test: { date: string; present: number; absent: number }) => ({
              ...test,
              total: test.present + test.absent,
            }),
          );
        setTestAttendance(
          testAttendanceArray.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          ),
        );
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedSessionYear]);

  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Super Admin Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Comprehensive overview of all system metrics
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-64">
              <Select
                value={selectedSessionYear}
                onValueChange={setSelectedSessionYear}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Session Year" />
                </SelectTrigger>
                <SelectContent>
                  {sessionYears.map((session) => (
                    <SelectItem key={session._id} value={session.sessionYear}>
                      {session.sessionYear}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* <Button
              onClick={handleGeneralDashboard}
              variant="outline"
              className="flex items-center gap-2 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 transition-colors duration-200"
            >
              <ArrowBigLeft className="h-5 w-5" />
              General Dashboard
            </Button> */}
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6">
          {["SUPER_ADMIN", "ACCOUNTS"].includes(ROLE) && (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ₹{stats.totalRevenue.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Expected revenue
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Collected
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ₹{stats.totalCollected.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {(
                      (stats.totalCollected / stats.totalRevenue) *
                      100
                    ).toFixed(1)}
                    % of total
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Pending Amount
                  </CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ₹{(stats.totalPending || 0).toLocaleString()}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
        <hr />

        <div className="grid">
          <h1 className="text-2xl font-bold my-4">CW Student Enrollments</h1>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total CW Enrollments
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.total_enrolls?.toLocaleString() ?? "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Currently Active & Inactice CW-NTS/Class Room Students
                </p>
              </CardContent>
            </Card>
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Enrolled Class Room Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.totalStudents?.toLocaleString() ?? "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active Class Room Students
                </p>
              </CardContent>
            </Card>
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Enrolled NTS Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {stats?.total_nts ?? "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active NTS Students
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid">
          <h1 className="text-2xl font-bold my-4">
            Active &amp; Inactive Class Room Students{" "}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Active Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.activeStudents?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Currently Active Students
                </p>
              </CardContent>
            </Card>
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Inactive Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.inactiveStudents?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Inactive Students
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid">
          <h1 className="text-2xl font-bold my-4">
            Active &amp; Inactive NTS Students{" "}
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Active NTS Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.active_nts?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active NTS Students
                </p>
              </CardContent>
            </Card>
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Inactive NTS Students
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.inactive_nts?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Inactive NTS Students
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
        <hr />
        <div className="">
          <h1 className="text-2xl font-bold my-4">
            Admission Cancellation &amp; Refunds
          </h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 my-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Admission Cancellation
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.totalAdmissionCancellations?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Admission cancellations Requests
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Admission Cancelled
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.totalAdmissionCancelled?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Admission Cancelled
                </p>
              </CardContent>
            </Card>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 my-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Refund Requests
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.totalRefunded?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Refund Requests
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Refund Processed
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.totalRefundProcessed?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Refund Processed
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6 my-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Amount Requested
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.ADM_CAN_REFUND?.totalRefundRequested?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Totol Amount Requested for Refund
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Amount Processed
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.ADM_CAN_REFUND?.totalRefundProcessed?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Totol Amount Processed for Refund
                </p>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Pending Refunds
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {admissionCancellationStats?.ADM_CAN_REFUND?.totalRefundPending?.toLocaleString() ??
                    "-"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total Pending Refunds
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
        <hr />

        <div>
          <h1 className="text-2xl font-bold my-4">
            Active Batches And Students Count
          </h1>
          {/* batch data */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 my-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className=" font-bold text-xl ">
                  Nurture Batches {"("}
                  {batchDataRegular
                    .find((batch) => batch.batch === "nurture")
                    ?.batchWiseEnthuse.reduce(
                      (acc, data) => (acc += data.count),
                      0,
                    )}
                  {")"}
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-semibold">
                  {batchDataRegular
                    .find((batch) => batch.batch === "nurture")
                    ?.batchWiseEnthuse.map((data) => {
                      return (
                        <>
                          <p key={data._id} className="font-medium">
                            {data._id || "Unassigned"}: {data.count} students
                          </p>
                        </>
                      );
                    })}
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className=" font-bold text-xl ">
                  Enthuse Batches {"("}
                  {batchDataRegular
                    .find((batch) => batch.batch === "enthuse")
                    ?.batchWiseEnthuse.reduce(
                      (acc, data) => (acc += data.count),
                      0,
                    )}
                  {")"}
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-semibold">
                  {batchDataRegular
                    .find((batch) => batch.batch === "enthuse")
                    ?.batchWiseEnthuse.map((data) => {
                      return (
                        <>
                          <p key={data._id} className="font-medium">
                            {data._id || "Unassigned"}: {data.count} students
                          </p>
                        </>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
          {/* batch data */}
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-6 my-6 py-4">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className=" font-bold text-xl ">
                  Achiever Batches {"("}
                  {batchDataRegular
                    .find((batch) => batch.batch === "achiever")
                    ?.batchWiseEnthuse.reduce(
                      (acc, data) => (acc += data.count),
                      0,
                    )}
                  {")"}
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              {/* <CardContent>
                <div className="text-sm font-semibold">
                  {batchDataRegular
                    .find((batch) => batch.batch === "achiever")
                    ?.batchWiseEnthuse.map((data) => {
                      return (
                        <>
                          <p key={data._id} className="font-medium">
                            {data._id || "Unassigned"}: {data.count} students
                          </p>
                        </>
                      );
                    })}
                </div>
                <DispayAchieverBatches
                  batchWiseAchiever={
                    batchDataRegular.find((batch) => batch.batch === "achiever")
                      ?.batchWiseEnthuse as any
                  }
                />
              </CardContent> */}
              <DisplayBatchDetails
                batchWiseAchiever={
                  batchDataRegular.find((batch) => batch.batch === "achiever")
                    ?.batchWiseEnthuse as any
                }
              />
            </Card>
          </div>
          {/* NTS batches */}
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-6 my-6">
            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg  font-semibold">
                  NTS PHASE 1
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-semibold overflow-x-auto">
                  <table className="min-w-full border border-gray-300 rounded-lg overflow-hidden">
                    <thead className="bg-gray-100 text-gray-700 uppercase text-xs tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-left border-b border-gray-300">
                          Center Name
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300 bg-yellow-300">
                          Total
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          English
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          Hindi
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          Other Medium
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          Boys
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          Girls
                        </th>
                        <th className="px-4 py-3 text-center border-b border-gray-300">
                          Others
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200">
                      {Array.isArray(ntsPhase1) && ntsPhase1.length > 0 ? (
                        ntsPhase1.map((data) => (
                          <tr
                            key={data._id}
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="px-4 py-3 text-gray-800">
                              {data?._id?.toUpperCase() || "Unassigned"}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-900 font-bold bg-yellow-300">
                              {data?.total}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.english}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.hindi}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.otherMedium}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.boys}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.girls}
                            </td>
                            <td className="px-4 py-3 text-center text-gray-700">
                              {data?.others}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-4 py-3 text-center text-gray-500"
                          >
                            No Data Available
                          </td>
                        </tr>
                      )}
                      <tr
                        key={"total"}
                        className="bg-green-200 hover:bg-green-400 transition-colors border-2 border-green-700"
                      >
                        <td className="px-4 py-3 text-gray-800">
                          {"Grand Total"}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-900 font-bold bg-green-500">
                          {ntsPhase1GT?.total}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.english}

                          {/* {data?.english} */}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.hindi}
                          {/* {data?.hindi} */}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.otherMedium}
                          {/* {data?.otherMedium} */}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.boys}
                          {/* {data?.boys} */}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.girls}
                          {/* {data?.girls} */}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-700">
                          {ntsPhase1GT?.others}
                          {/* {data?.others} */}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-brand-n border-2 hover:shadow-md transition-all duration-200">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg  font-semibold">
                  NTS PHASE 2
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm font-semibold overflow-x-auto">
                  <table className="min-w-full border border-gray-300 rounded-lg overflow-hidden">
                    <thead className="bg-gray-100 text-gray-700 uppercase text-xs tracking-wider">
                      <tr>
                        <th className="px-4 py-3 text-left border-b border-gray-300">
                          Center Name
                        </th>
                        <th className="px-4 py-3 text-left border-b border-gray-300">
                          Total Students
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-200">
                      {batchDataNTS
                        .find((batch) => batch.batch === "CW-NTS P2")
                        ?.batchWiseNTS.map((data) => (
                          <tr
                            key={data._id}
                            className="hover:bg-gray-50 transition-colors"
                          >
                            <td className="px-4 py-3 text-gray-800">
                              {data._id || "Unassigned"}
                            </td>
                            <td className="px-4 py-3 text-gray-900 font-bold">
                              {data.count}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 gap-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            {/* <TabsTrigger value="attendance">Attendance</TabsTrigger> */}
            {/* <TabsTrigger value="fees">Fee Status</TabsTrigger> */}
            {/* <TabsTrigger value="tests">Test Attendance</TabsTrigger> */}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Stats Charts */}
            <Card>
              <CardHeader>
                <CardTitle>Revenue & Students Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <StatsCharts
                  totalStudents={stats.totalStudents ?? 0}
                  totalRevenue={stats.totalRevenue ?? 0}
                  totalCollected={stats.totalCollected ?? 0}
                  totalPending={stats.totalPending ?? 0}
                />
              </CardContent>
            </Card>
            {/* Active Batches Charts */}
            <Card>
              <CardHeader>
                <CardTitle>Active Batches (Charts)</CardTitle>
              </CardHeader>
              <CardContent>
                <BatchCharts data={batchWiseStats} />
              </CardContent>
            </Card>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Batch-wise Statistics */}
              {/* <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <PieChart className="h-5 w-5" />
                    Active Batches
                  </CardTitle>
                </CardHeader>
                <CardContent className="max-h-96 overflow-y-auto">
                  <div className="space-y-4">
                    {batchWiseStats.map((batch, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="font-medium">
                            {batch._id || "Unassigned"}
                          </p>
                          <p className="text-sm text-gray-600">
                            {batch.count} students
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">
                            Batch: {batch._id || "N/A"}
                          </p>
                          <p className="text-sm text-gray-600">
                            {batch.count} enrolled
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card> */}

              {/* Recent Attendance */}
              {/* <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5" />
                    Recent Attendance
                  </CardTitle>
                </CardHeader>
                <CardContent className="max-h-96 overflow-y-auto">
                  <div className="space-y-3">
                    {attendanceStats.slice(0, 5).map((day, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between"
                      >
                        <div>
                          <p className="font-medium">
                            {new Date(day.date).toLocaleDateString()}
                          </p>
                          <p className="text-sm text-gray-600">
                            {day.present}/{day.total} present
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Badge
                            variant="secondary"
                            className="bg-green-100 text-green-800"
                          >
                            <UserCheck className="h-3 w-3 mr-1" />
                            {day.present}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className="bg-red-100 text-red-800"
                          >
                            <UserX className="h-3 w-3 mr-1" />
                            {day.absent}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card> */}
            </div>
          </TabsContent>

          {/* Attendance Tab */}
          <TabsContent value="attendance" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* <Card>
                <CardHeader>
                  <CardTitle>Date & Week Selection</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Select Date
                    </label>
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateChange}
                      className="rounded-md border"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Select Week
                    </label>
                    <Select
                      value={selectedWeek}
                      onValueChange={handleWeekChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select week" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="current">Current Week</SelectItem>
                        <SelectItem value="last">Last Week</SelectItem>
                        <SelectItem value="last-month">Last Month</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card> */}

              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle>Daily Attendance Report</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Present</TableHead>
                        <TableHead>Absent</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Attendance %</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {attendanceStats.map((day, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            {new Date(day.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-green-600 font-medium">
                            {day.present}
                          </TableCell>
                          <TableCell className="text-red-600 font-medium">
                            {day.absent}
                          </TableCell>
                          <TableCell>
                            {day.total || day.present + day.absent}
                          </TableCell>
                          <TableCell>
                            {day.total
                              ? ((day.present / day.total) * 100).toFixed(1)
                              : (
                                  (day.present / (day.present + day.absent)) *
                                  100
                                ).toFixed(1)}
                            %
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Fee Status Tab */}
          {/* <TabsContent value="fees" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Roll Number Wise Fee Status</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Roll No</TableHead>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Total Fees</TableHead>
                      <TableHead>Collected</TableHead>
                      <TableHead>Pending</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feeStatus.map((student, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{student.rollNo}</TableCell>
                        <TableCell>{student.studentName}</TableCell>
                        <TableCell>₹{student.totalFees.toLocaleString()}</TableCell>
                        <TableCell className="text-green-600">₹{student.collected.toLocaleString()}</TableCell>
                        <TableCell className="text-red-600">₹{student.pending.toLocaleString()}</TableCell>
                        <TableCell>{getStatusBadge(student.status)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent> */}

          {/* Test Attendance Tab */}
          <TabsContent value="tests" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Test Attendance Report</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Test Name</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Present</TableHead>
                      <TableHead>Absent</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Attendance %</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {testAttendance.map((test, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">
                          {test.testName}
                        </TableCell>
                        <TableCell>
                          {new Date(test.date).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-green-600 font-medium">
                          {test.present}
                        </TableCell>
                        <TableCell className="text-red-600 font-medium">
                          {test.absent}
                        </TableCell>
                        <TableCell>
                          {test.total || test.present + test.absent}
                        </TableCell>
                        <TableCell>
                          {test.total
                            ? ((test.present / test.total) * 100).toFixed(1)
                            : (
                                (test.present / (test.present + test.absent)) *
                                100
                              ).toFixed(1)}
                          %
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
