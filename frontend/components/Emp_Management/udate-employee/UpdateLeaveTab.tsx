"use client";

import React, { useState } from "react";
import { Save, LoaderCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { updateLeavesAndWeekoffs } from "@/server/updateEmployee";
import { EmployeeFormData } from "../emp-types";
import { LeaveDetailsSection } from "../LeaveDetailsSection";

interface UpdateLeaveTabProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const UpdateLeaveTab: React.FC<UpdateLeaveTabProps> = ({
  formData,
  onChange,
}) => {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        totalLeaves: String(formData.totalLeaves),
        leavesTaken: String(formData.leavesTaken),
        availableWeekOff: String(formData.availableWeekOff),
        emp_id: formData.emp_id,
      };
      await updateLeavesAndWeekoffs(payload);
      toast.success("Leave details updated successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update leave details";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      <LeaveDetailsSection
        formData={formData}
        onChange={onChange}
        isExpanded={true}
        onToggle={() => {}}
        isSubmitting={isSaving}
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
              Save Leave Details
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default UpdateLeaveTab;
