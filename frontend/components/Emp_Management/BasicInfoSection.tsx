import React from "react";
import {
  User,
  Mail,
  Lock,
  Phone,
  Shield,
  Briefcase,
} from "lucide-react";
import { SectionHeader, InputField, SelectField } from "./FormFields";
import { EmployeeFormData, Manager } from "./emp-types";
import { DESIGNATION } from "@/components/utils/designations";

interface BasicInfoSectionProps {
  formData: EmployeeFormData;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  isExpanded: boolean;
  onToggle: () => void;
  isSubmitting: boolean;
  managers: Manager[];
  loadingManagers: boolean;
}

export const BasicInfoSection: React.FC<BasicInfoSectionProps> = ({
  formData,
  onChange,
  isExpanded,
  onToggle,
  isSubmitting,
  managers,
  loadingManagers,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={User}
      title="Basic Information"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <InputField
            label="Full Name"
            name="username"
            value={formData.username}
            onChange={onChange}
            placeholder="e.g. Vishal Bala"
            required
            icon={User}
            disabled={isSubmitting}
          />
          <InputField
            label="Employee ID"
            name="emp_id"
            value={formData.emp_id}
            onChange={onChange}
            placeholder="e.g. CWN001"
            required
            icon={Briefcase}
            disabled={isSubmitting}
          />
          <InputField
            label="Email Address"
            name="email"
            value={formData.email}
            onChange={onChange}
            type="email"
            placeholder="employee@example.com"
            required
            icon={Mail}
            disabled={isSubmitting}
          />
          <InputField
            label="Password"
            name="password"
            value={formData.password}
            onChange={onChange}
            type="password"
            placeholder="Minimum 4 characters"
            required
            icon={Lock}
            disabled={isSubmitting}
          />
          <InputField
            label="Phone Number"
            name="phone"
            value={formData.phone}
            onChange={onChange}
            type="tel"
            placeholder="10-digit number"
            required
            icon={Phone}
            disabled={isSubmitting}
          />
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
              <Shield className="w-3.5 h-3.5 text-[#139bab]" />
              Role
            </label>
            <input
              type="text"
              value="EMPLOYEE"
              readOnly
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-500 outline-none cursor-not-allowed"
            />
          </div>
          <SelectField
            label="Designation"
            name="designation"
            value={formData.designation}
            onChange={onChange}
            options={DESIGNATION.map((d) => ({ value: d, label: d }))}
            required
            icon={Briefcase}
            placeholder="Select designation"
            disabled={isSubmitting}
          />
          <div className="space-y-1.5">
            <label
              htmlFor="reportingManager"
              className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
            >
              <User className="w-3.5 h-3.5 text-[#139bab]" />
              Reporting Manager
            </label>
            <select
              id="reportingManager"
              name="reportingManager"
              value={formData.reportingManager}
              onChange={onChange}
              disabled={isSubmitting || loadingManagers}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm outline-none transition-all duration-200 hover:border-gray-300 focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20 appearance-none cursor-pointer disabled:bg-gray-50 disabled:cursor-not-allowed"
            >
              <option value="">
                {loadingManagers ? "Loading..." : "Select reporting manager"}
              </option>
              {managers.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.username} ({m.role})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    )}
  </div>
);
