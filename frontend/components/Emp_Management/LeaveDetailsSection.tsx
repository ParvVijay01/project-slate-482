import React from "react";
import { CalendarDays } from "lucide-react";
import { SectionHeader, InputField } from "./FormFields";
import { EmployeeFormData } from "./emp-types";

interface LeaveDetailsSectionProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isExpanded: boolean;
  onToggle: () => void;
  isSubmitting: boolean;
}

export const LeaveDetailsSection: React.FC<LeaveDetailsSectionProps> = ({
  formData,
  onChange,
  isExpanded,
  onToggle,
  isSubmitting,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={CalendarDays}
      title="Leave Details"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <InputField
            label="Total Leaves"
            name="totalLeaves"
            value={formData.totalLeaves}
            onChange={onChange}
            type="number"
            placeholder="24"
            icon={CalendarDays}
            disabled={isSubmitting}
          />
          <InputField
            label="Leaves Taken"
            name="leavesTaken"
            value={formData.leavesTaken}
            onChange={onChange}
            type="number"
            placeholder="0"
            icon={CalendarDays}
            disabled={isSubmitting}
          />
          <InputField
            label="Available Week Off"
            name="availableWeekOff"
            value={formData.availableWeekOff}
            onChange={onChange}
            type="number"
            placeholder="0"
            icon={CalendarDays}
            disabled={isSubmitting}
          />
        </div>
      </div>
    )}
  </div>
);
