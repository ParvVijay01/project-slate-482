"use client";

import React, { useState, useEffect } from "react";
import { Save, LoaderCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { getUsersForReportingManager } from "@/server/user";
import { updateBasicDetails } from "@/server/updateEmployee";
import { EmployeeFormData, Manager } from "../emp-types";
import { BasicInfoSection } from "../BasicInfoSection";

interface UpdateBasicInfoTabProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

const UpdateBasicInfoTab: React.FC<UpdateBasicInfoTabProps> = ({
  formData,
  onChange,
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(false);

  useEffect(() => {
    fetchManagers();
  }, []);

  const fetchManagers = async () => {
    setLoadingManagers(true);
    try {
      const res = await getUsersForReportingManager();
      setManagers(res?.data || []);
    } catch (err) {
      console.error("Error fetching managers:", err);
    } finally {
      setLoadingManagers(false);
    }
  };

  const handleSave = async () => {
    if (!formData.username.trim()) {
      toast.error("Full name is required");
      return;
    }
    if (!formData.email.trim()) {
      toast.error("Email is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast.error("Please enter a valid email");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("Phone number is required");
      return;
    }
    if (!/^\d{10}$/.test(formData.phone.trim())) {
      toast.error("Phone number must be 10 digits");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        username: formData.username.trim(),
        designation: formData.designation,
        reportingManager: formData.reportingManager || undefined,
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        emp_id: formData.emp_id,
      };
      await updateBasicDetails(payload);
      toast.success("Basic details updated successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update basic details";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      <BasicInfoSection
        formData={formData}
        onChange={onChange}
        isExpanded={true}
        onToggle={() => {}}
        isSubmitting={isSaving}
        managers={managers}
        loadingManagers={loadingManagers}
      />
      <div className="flex justify-end pt-5">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0f7c89] text-white text-sm font-semibold hover:bg-[#139bab] transition-colors disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
        >
          {isSaving ? (
            <>
              <LoaderCircle className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Save Basic Details
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default UpdateBasicInfoTab;
