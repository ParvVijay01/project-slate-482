import React from "react";
import { Clock } from "lucide-react";
import { SectionHeader, InputField, SelectField } from "./FormFields";
import { EmployeeFormData, SHIFT_TIMINGS } from "./emp-types";

interface ShiftDetailsSectionProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  isExpanded: boolean;
  onToggle: () => void;
  isSubmitting: boolean;
}

export const ShiftDetailsSection: React.FC<ShiftDetailsSectionProps> = ({
  formData,
  onChange,
  isExpanded,
  onToggle,
  isSubmitting,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={Clock}
      title="Shift Details"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <SelectField
            label="Shift Timing"
            name="shiftTiming"
            value={formData.shiftTiming}
            onChange={onChange}
            options={SHIFT_TIMINGS}
            icon={Clock}
            placeholder="Select shift"
            disabled={isSubmitting}
          />
          <InputField
            label="Shift Start"
            name="shiftStart"
            value={formData.shiftStart}
            onChange={onChange}
            type="time"
            icon={Clock}
            disabled={isSubmitting}
          />
          <InputField
            label="Shift End"
            name="shiftEnd"
            value={formData.shiftEnd}
            onChange={onChange}
            type="time"
            icon={Clock}
            disabled={isSubmitting}
          />
          <InputField
            label="Working Hours"
            name="workingHours"
            value={formData.workingHours}
            onChange={onChange}
            type="number"
            placeholder="8"
            icon={Clock}
            disabled={isSubmitting}
          />
        </div>
      </div>
    )}
  </div>
);
