"use client";

import React, { useState } from "react";
import { Save, LoaderCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { updateShiftDetails } from "@/server/updateEmployee";
import { EmployeeFormData } from "../emp-types";
import { ShiftDetailsSection } from "../ShiftDetailsSection";

interface UpdateShiftTabProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

const UpdateShiftTab: React.FC<UpdateShiftTabProps> = ({
  formData,
  onChange,
}) => {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload = {
        shiftTiming: formData.shiftTiming,
        shiftStart: formData.shiftStart || "N/A",
        shiftEnd: formData.shiftEnd || "N/A",
        workingHours: String(formData.workingHours),
        emp_id: formData.emp_id,
      };
      await updateShiftDetails(payload);
      toast.success("Shift details updated successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update shift details";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      <ShiftDetailsSection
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
              Save Shift Details
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default UpdateShiftTab;
