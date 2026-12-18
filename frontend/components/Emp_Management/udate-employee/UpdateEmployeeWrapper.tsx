"use client";

import React, { useState, useEffect } from "react";
import {
  UserRoundPen,
  X,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { getEmployeeDetailsByEmpId } from "@/server/updateEmployee";
import { EmployeeFormData, INITIAL_FORM_DATA } from "../emp-types";
import { EmployeeData, TABS } from "./update-types";

// Tab components
import UpdateBasicInfoTab from "./UpdateBasicInfoTab";
import UpdateShiftTab from "./UpdateShiftTab";
import UpdateLeaveTab from "./UpdateLeaveTab";
import UpdateProfileImageTab from "./UpdateProfileImageTab";
import UpdateDocumentsTab from "./UpdateDocumentsTab";
import UpdateBankDetailsTab from "./UpdateBankDetailsTab";

type UpdateEmployeeWrapperProps = {
  id: string;
};

const UpdateEmployeeWrapper: React.FC<UpdateEmployeeWrapperProps> = ({
  id,
}) => {
  const router = useRouter();

  // Core state
  const [employeeData, setEmployeeData] = useState<EmployeeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [formError, setFormError] = useState("");
  const [activeTab, setActiveTab] = useState("basic");

  // Form data (shared across tabs that use EmployeeFormData)
  const [formData, setFormData] = useState<EmployeeFormData>(INITIAL_FORM_DATA);

  // ==================== FETCH DATA ====================
  useEffect(() => {
    if (id) {
      fetchEmployeeDetails();
    }
  }, [id]);

  const fetchEmployeeDetails = async () => {
    setIsLoading(true);
    setFormError("");
    try {
      const res = await getEmployeeDetailsByEmpId(id);
      if (res?.success && res?.data) {
        const emp: EmployeeData = res.data;
        setEmployeeData(emp);
        populateFormData(emp);
      } else {
        setFormError("Failed to fetch employee details");
        toast.error("Failed to fetch employee details");
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to fetch employee details";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const populateFormData = (emp: EmployeeData) => {
    setFormData({
      username: emp.username || "",
      emp_id: emp.emp_id || "",
      password: "",
      role: emp.role || "EMPLOYEE",
      designation: emp.designation || "",
      email: emp.email || "",
      phone: emp.phone || "",
      shiftTiming: emp.shiftDetails?.shiftTiming || "GS",
      shiftStart: emp.shiftDetails?.shiftStart || "",
      shiftEnd: emp.shiftDetails?.shiftEnd || "",
      workingHours: emp.shiftDetails?.workingHours || 8,
      totalLeaves: emp.totalLeaves || 24,
      leavesTaken: emp.leavesTaken || 0,
      availableWeekOff: emp.availableWeekOff || 0,
      bank_name: emp.documents?.bankDetails?.bank_name || "",
      account_number: emp.documents?.bankDetails?.account_number || "",
      ifsc_code: emp.documents?.bankDetails?.ifsc_code || "",
      account_holder_name:
        emp.documents?.bankDetails?.account_holder_name || "",
      reportingManager: emp.reportingManager?._id || "",
    });
  };

  // ==================== FORM HANDLER ====================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "workingHours" ||
        name === "totalLeaves" ||
        name === "leavesTaken" ||
        name === "availableWeekOff"
          ? Number(value)
          : value,
    }));
  };

  // ==================== TAB CONTENT ====================
  const renderTabContent = () => {
    if (!employeeData) return null;

    switch (activeTab) {
      case "basic":
        return (
          <UpdateBasicInfoTab formData={formData} onChange={handleChange} />
        );
      case "shift":
        return <UpdateShiftTab formData={formData} onChange={handleChange} />;
      case "leaves":
        return <UpdateLeaveTab formData={formData} onChange={handleChange} />;
      case "profile":
        return (
          <UpdateProfileImageTab
            employeeData={employeeData}
            empId={formData.emp_id}
          />
        );
      case "documents":
        return (
          <UpdateDocumentsTab
            initialDocs={employeeData.documents?.doc_images || []}
            empId={formData.emp_id}
          />
        );
      case "bank":
        return (
          <UpdateBankDetailsTab formData={formData} onChange={handleChange} />
        );
      default:
        return null;
    }
  };

  // ==================== LOADING STATE ====================
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center bg-[#0f7c89] p-4 rounded-2xl shadow-lg mb-4">
            <LoaderCircle className="w-8 h-8 text-white animate-spin" />
          </div>
          <p className="text-gray-500 text-sm font-medium">
            Loading employee details...
          </p>
        </div>
      </div>
    );
  }

  // ==================== ERROR STATE ====================
  if (!employeeData && formError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="inline-flex items-center justify-center bg-red-50 p-3 rounded-2xl mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-gray-800 mb-2">
            Failed to Load Employee
          </h2>
          <p className="text-sm text-gray-500 mb-6">{formError}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => router.back()}
              className="px-5 py-2 rounded-lg border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 inline mr-1" />
              Go Back
            </button>
            <button
              onClick={fetchEmployeeDetails}
              className="px-5 py-2 rounded-lg bg-[#0f7c89] text-white text-sm font-semibold hover:bg-[#139bab] transition-colors"
            >
              <RefreshCw className="w-4 h-4 inline mr-1" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== MAIN RENDER ====================
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes fadeIn {
              from { opacity: 0; transform: translateY(8px); }
              to { opacity: 1; transform: translateY(0); }
            }
            .animate-fadeIn { animation: fadeIn 0.3s ease-out; }
          `,
        }}
      />

      <div className="max-w-5xl mx-auto">
        {/* ── Page Header ── */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <div className="inline-flex items-center justify-center bg-[#0f7c89] p-2.5 rounded-xl shadow-lg">
                  <UserRoundPen className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-[#0f7c89]">
                  Update Employee
                </h1>
              </div>
              <p className="text-gray-500 text-sm ml-12">
                Edit details for{" "}
                <span className="font-semibold text-gray-700">
                  {employeeData?.username}
                </span>
                <span className="text-gray-400 mx-1">·</span>
                <span className="font-mono text-[#0f7c89] text-xs bg-[#0f7c89]/10 px-2 py-0.5 rounded">
                  {employeeData?.emp_id}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={fetchEmployeeDetails}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* ── Error Banner ── */}
        {formError && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl border-l-4 border-red-500 bg-red-50">
            <AlertCircle className="text-red-500 w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Error</p>
              <p className="text-sm text-red-700 mt-0.5">{formError}</p>
            </div>
            <button
              onClick={() => setFormError("")}
              className="text-red-500 hover:text-red-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── Tab Navigation ── */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Tab Bar */}
          <div className="border-b border-gray-100">
            <div className="flex overflow-x-auto scrollbar-hide">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      flex items-center gap-2 px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition-all duration-200 border-b-2 -mb-px
                      ${
                        isActive
                          ? "text-[#0f7c89] border-[#0f7c89] bg-[#0f7c89]/5"
                          : "text-gray-500 border-transparent hover:text-gray-700 hover:bg-gray-50"
                      }
                    `}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? "text-[#0f7c89]" : "text-gray-400"
                      }`}
                    />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-5 sm:p-6">{renderTabContent()}</div>
        </div>

        {/* ── Footer ── */}
        <div className="text-center py-6">
          <div className="inline-flex items-center gap-2 text-xs text-gray-400 bg-white px-4 py-2 rounded-full border border-gray-100">
            <AlertCircle className="w-3.5 h-3.5" />
            Each tab saves independently. Changes are applied immediately.
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateEmployeeWrapper;
