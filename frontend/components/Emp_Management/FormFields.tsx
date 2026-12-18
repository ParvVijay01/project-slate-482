import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

// ==================== SECTION HEADER ====================
interface SectionHeaderProps {
  icon: any;
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  icon: Icon,
  title,
  isExpanded,
  onToggle,
}) => (
  <button
    type="button"
    onClick={onToggle}
    className="w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-[#0f7c89]/5 border border-[#1cb7c9]/20 hover:border-[#1cb7c9]/40 transition-all duration-200"
  >
    <div className="flex items-center gap-3">
      <div className="bg-[#0f7c89] p-2 rounded-lg shadow-sm">
        <Icon className="w-4 h-4 text-white" />
      </div>
      <span className="text-base font-bold text-gray-800">{title}</span>
    </div>
    {isExpanded ? (
      <ChevronUp className="w-5 h-5 text-[#0f7c89]" />
    ) : (
      <ChevronDown className="w-5 h-5 text-[#0f7c89]" />
    )}
  </button>
);

// ==================== INPUT FIELD ====================
interface InputFieldProps {
  label: string;
  name: string;
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  icon?: any;
  disabled?: boolean;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  icon: Icon,
  disabled = false,
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={name}
      className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
    >
      {Icon && <Icon className="w-3.5 h-3.5 text-[#139bab]" />}
      {label}
      {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      disabled={disabled}
      className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm outline-none transition-all duration-200 hover:border-gray-300 focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20 disabled:bg-gray-50 disabled:cursor-not-allowed"
    />
  </div>
);

// ==================== SELECT FIELD ====================
interface SelectFieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  options: { value: string; label: string }[];
  required?: boolean;
  icon?: any;
  placeholder?: string;
  disabled?: boolean;
}

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  name,
  value,
  onChange,
  options,
  required = false,
  icon: Icon,
  placeholder = "Select...",
  disabled = false,
}) => (
  <div className="space-y-1.5">
    <label
      htmlFor={name}
      className="flex items-center gap-1.5 text-sm font-semibold text-gray-700"
    >
      {Icon && <Icon className="w-3.5 h-3.5 text-[#139bab]" />}
      {label}
      {required && <span className="text-red-500">*</span>}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      className="w-full px-4 py-2.5 rounded-lg border border-gray-200 bg-white text-sm outline-none transition-all duration-200 hover:border-gray-300 focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20 appearance-none cursor-pointer disabled:bg-gray-50 disabled:cursor-not-allowed"
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);
