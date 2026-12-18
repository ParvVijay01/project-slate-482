import React from "react";
import { Building2, CreditCard, User } from "lucide-react";
import { SectionHeader, InputField } from "./FormFields";
import { EmployeeFormData } from "./emp-types";

interface BankDetailsSectionProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isExpanded: boolean;
  onToggle: () => void;
  isSubmitting: boolean;
}

export const BankDetailsSection: React.FC<BankDetailsSectionProps> = ({
  formData,
  onChange,
  isExpanded,
  onToggle,
  isSubmitting,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={Building2}
      title="Bank Details"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            label="Bank Name"
            name="bank_name"
            value={formData.bank_name}
            onChange={onChange}
            placeholder="e.g. State Bank of India"
            icon={Building2}
            disabled={isSubmitting}
          />
          <InputField
            label="Account Number"
            name="account_number"
            value={formData.account_number}
            onChange={onChange}
            placeholder="e.g. 3020154698875"
            icon={CreditCard}
            disabled={isSubmitting}
          />
          <InputField
            label="IFSC Code"
            name="ifsc_code"
            value={formData.ifsc_code}
            onChange={onChange}
            placeholder="e.g. SBIN0001234"
            icon={Building2}
            disabled={isSubmitting}
          />
          <InputField
            label="Account Holder Name"
            name="account_holder_name"
            value={formData.account_holder_name}
            onChange={onChange}
            placeholder="Name as per bank records"
            icon={User}
            disabled={isSubmitting}
          />
        </div>
      </div>
    )}
  </div>
);
