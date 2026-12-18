"use client";

import React, { useState } from "react";
import { Save, LoaderCircle } from "lucide-react";
import { toast } from "react-hot-toast";
import { updateBankDetails } from "@/server/updateEmployee";
import { EmployeeFormData } from "../emp-types";
import { BankDetailsSection } from "../BankDetailsSection";

interface UpdateBankDetailsTabProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const UpdateBankDetailsTab: React.FC<UpdateBankDetailsTabProps> = ({
  formData,
  onChange,
}) => {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!formData.bank_name.trim()) {
      toast.error("Bank name is required");
      return;
    }
    if (!formData.account_number.trim()) {
      toast.error("Account number is required");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        bank_name: formData.bank_name.trim(),
        account_number: formData.account_number.trim(),
        ifsc_code: formData.ifsc_code.trim(),
        account_holder_name: formData.account_holder_name.trim(),
        emp_id: formData.emp_id,
      };
      await updateBankDetails(payload);
      toast.success("Bank details updated successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to update bank details";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="animate-fadeIn">
      <BankDetailsSection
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
              Save Bank Details
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default UpdateBankDetailsTab;
