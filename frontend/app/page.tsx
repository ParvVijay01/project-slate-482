"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";
import { logout, verfyToken } from "@/server/server";
import { setAuthState } from "@/components/redux/auth-slice";
import {
  fetchAllSessionsAndCurrentSession,
  getAllBatches,
  getEnrollmentDetails,
} from "@/server/sessions";
import { setBatches } from "@/components/redux/batch-slice";
import { setBaseDiscounts } from "@/components/redux/enrollment.slice";
const TeamMembers = dynamic(
  () => import("@/components/bd_team/team_members/TeamMembers"),
);

const BDStats = dynamic(
  () => import("@/components/bd_team/statistics/BDStats"),
);
const MyReportees = dynamic(() => import("@/components/reportees/MyReportees"));
import { Sidebar } from "../components/sidebar";
import { setSessionDataBaseManager } from "@/components/redux/session-database-slice";
import { setWebSettings } from "@/components/redux/websetting-slice";
import ExamPDFViewAndUpdate from "@/components/pdf/ExamPDFViewAndUpdate";
const AddEmployee = dynamic(
  () => import("@/components/Emp_Management/AddEmployee"),
);
const LeaveManagement = dynamic(() =>
  import("@/components/Emp_Management/leave_management/LeaveManagement").then(
    (m) => ({ default: m.LeaveManagement }),
  ),
);
const EmpDetails = dynamic(
  () => import("@/components/Emp_Management/emp_details/EmpDetails"),
);
const Login = dynamic(() =>
  import("@/components/Login").then((m) => ({ default: m.Login })),
);
const StudentManagement = dynamic(() =>
  import("@/components/student/student-management").then((m) => ({
    default: m.StudentManagement,
  })),
);
const BatchManagement = dynamic(() =>
  import("@/components/batch-management").then((m) => ({
    default: m.BatchManagement,
  })),
);
const TestReports = dynamic(() =>
  import("@/components/test-report/test-reports").then((m) => ({
    default: m.TestReports,
  })),
);
const AttendanceReports = dynamic(() =>
  import("@/components/attendence/attendance-reports").then((m) => ({
    default: m.AttendanceReports,
  })),
);
const FeeManagement = dynamic(() =>
  import("@/components/fee/fee-management").then((m) => ({
    default: m.FeeManagement,
  })),
);
const KitManagement = dynamic(() =>
  import("@/components/kit-management").then((m) => ({
    default: m.KitManagement,
  })),
);
const MarksComparison = dynamic(() =>
  import("@/components/marks-comparison").then((m) => ({
    default: m.MarksComparison,
  })),
);
const AddNewStudent = dynamic(
  () => import("@/components/student/AddNewStudent"),
);
const SuperAdminDashboard = dynamic(
  () => import("@/components/SuperAdminDashboard"),
);
const Refund = dynamic(() => import("@/components/refunds/Refund"));
const AdmissionWrapper = dynamic(
  () => import("@/components/admission/AdmissionWrapper"),
);
const QueryWrapper = dynamic(() => import("@/components/queries/QueryWrapper"));
const SettingAndSessionWrapper = dynamic(
  () => import("@/components/settings/session/SettingAndSessionWrapper"),
);
const ConfirmAdmissionWrapper = dynamic(
  () => import("@/components/admission/confirm/ConfirmAdmissionWrapper"),
);
const RegistrationForms = dynamic(
  () => import("@/components/registrationforms/RegistrationForms"),
);
const StudentRequests = dynamic(
  () => import("@/components/studentrequests/StudentRequests"),
);
const CWSATWrapper = dynamic(() => import("@/components/cwsat/CWSATWrapper"));
const FeesCollectionWrapper = dynamic(
  () => import("@/components/fees-collection/FeesCollectionWrapper"),
);
const DefaultPage = dynamic(
  () => import("@/components/default-page/DefaultPage"),
);
const AdminChargesTable = dynamic(() =>
  import("@/components/admin_charges").then((m) => ({
    default: m.AdminChargesTable,
  })),
);
const EmployeeManagementPage = dynamic(
  () => import("@/components/teacher/EmpManagement"),
);
const EmpAttendanceReport = dynamic(
  () => import("@/components/Emp_Management/EmpAttendanceReport"),
);
const FeesDueDates = dynamic(
  () => import("@/components/fee/due_dates/FeesDueDates"),
);
const PDFManagement = dynamic(() => import("@/components/pdf/PDFManagement"));

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("students");
  // const [isAuthenticated, setIsAuthenticated] = useState(false);
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated,
  );
  const [isLoading, setIsLoading] = useState(true);
  const dispatch = useDispatch();

  // useEffect(() => {
  //   const fetchSessionYears = async () => {
  //     try {
  //       const response = await fetchAllSessionsAndCurrentSession();
  //       if (response.success && response.data?.ALL_SESSIONS) {
  //         setSessionYears(response.data.ALL_SESSIONS);
  //         if (response.data.CURRENT_SESSION?.sessionYear?.sessionYear) {
  //           setSelectedSessionYear(
  //             response.data.CURRENT_SESSION.sessionYear.sessionYear,
  //           );
  //         }
  //       }
  //     } catch (error) {
  //       console.error("Error fetching session years:", error);
  //     }
  //   };
  //   fetchSessionYears();
  // }, []);

  useEffect(() => {
    const verify = async () => {
      try {
        // CALL BACKEND - browser automatically sends cookie
        const [authenticated, batches, enrollmentDetails, sessionDetails] =
          await Promise.all([
            verfyToken(),
            getAllBatches(),
            getEnrollmentDetails(),
            fetchAllSessionsAndCurrentSession(),
          ]);

        dispatch(
          setAuthState({
            ...authenticated.user,
            isAuthenticated: true,
          }),
        );
        dispatch(setSessionDataBaseManager(sessionDetails.data));
        dispatch(setWebSettings(sessionDetails.data.websettings));

        console.log(
          "WEB EXAM CENTERS",
          sessionDetails.data.websettings.exam_centers,
        );

        dispatch(setBatches(batches.data));
        dispatch(setBaseDiscounts(enrollmentDetails?.data?.data?.BD));

        // dispatch(setBatches({ batches }));
      } catch (err) {
        dispatch(
          setAuthState({
            isAuthenticated: false,
            userName: "",
            role: "",
            email: "",
            phone: "",
            token: "",
          }),
        );
      }

      setIsLoading(false);
    };

    verify();
  }, []);

  const handleLoginSuccess = () => {};

  // console.log(isAuthenticated);

  const handleLogout = async () => {
    try {
      // Call backend to clear cookie
      // await apiClient.post("/logout"); // axios withCredentials handles cookie
      await logout();
      // Reset UI state
      setActiveTab("default");

      dispatch(
        setAuthState({
          isAuthenticated: false,
          userName: "",
          role: "",
          email: "",
          phone: "",
          token: "",
        }),
      );

      toast.success("Logged out successfully");
    } catch (err) {
      console.error(err);
      toast.error("Logout failed");
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "students":
        return <StudentManagement />;
      case "addStudent":
        return <AddNewStudent />;
      case "teachers":
        return <EmployeeManagementPage />;
      case "batches":
        return <BatchManagement />;
      case "cwsat":
        return <CWSATWrapper />;
      case "tests":
        return <TestReports />;
      case "attendance":
        return <AttendanceReports />;
      case "fees":
        return <FeeManagement />;
      case "kits":
        return <KitManagement />;
      case "marks":
        return <MarksComparison />;
      case "super-dsb":
        return <SuperAdminDashboard />;
      case "refunds":
        return <Refund />;
      case "settings":
        return <SettingAndSessionWrapper />;
      case "admission_fees":
        return <AdmissionWrapper />;
      case "queries":
        return <QueryWrapper />;
      case "con_admission":
        return <ConfirmAdmissionWrapper />;
      case "id_card":
        return <StudentRequests />;
      case "registration_form":
        return <RegistrationForms />;
      case "fee_collection":
        return <FeesCollectionWrapper />;
      case "admin_charges":
        return <AdminChargesTable />;
      case "fees_due_dates":
        return <FeesDueDates />;
      case "add_employee":
        return <AddEmployee />;
      case "leave_applications":
        return <LeaveManagement />;
      case "employee_details":
        return <EmpDetails />;
      case "emp_attendance_report":
        return <EmpAttendanceReport />;
      case "bd_team_statistics":
        return <BDStats />;
      case "bd_team_members":
        return <TeamMembers />;
      case "pdf_view":
        return <PDFManagement initialTab="view" />;
      case "pdf_create":
        return <PDFManagement initialTab="create" />;
      case "my_reportees":
        return <MyReportees />;
      case "exam_pdf_view":
        return <ExamPDFViewAndUpdate />;
      case "default":
        return <DefaultPage />;
      default:
        return <DefaultPage />;
    }
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
          {/* // Add any other loading content here */}
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Show admin panel if authenticated
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-auto">
        <div className="p-6">{renderContent()}</div>
      </main>
    </div>
  );
}
