import { LucideIcon } from "lucide-react";

// ==================== TYPES ====================
export interface DocImage {
  file: File | null;
  preview: string;
  name_in_doc: string;
  doc_type: string;
  uploaded: boolean;
  public_id: string;
  url: string;
}

export interface EmployeeFormData {
  username: string;
  emp_id: string;
  password: string;
  role: string;
  designation: string;
  email: string;
  phone: string;
  shiftTiming: string;
  shiftStart: string;
  shiftEnd: string;
  workingHours: number;
  totalLeaves: number;
  leavesTaken: number;
  availableWeekOff: number;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
  reportingManager: string;
}

export interface Manager {
  _id: string;
  username: string;
  role: string;
}

// ==================== CONSTANTS ====================
export const EMPLOYEE_ROLES = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ACCOUNTS", label: "Accounts" },
  { value: "ADMIN", label: "Admin" },
  { value: "FRONTDESK", label: "Front Desk" },
  { value: "TEACHER", label: "Teacher" },
  { value: "STORE", label: "Store" },
  { value: "STORE_ADMIN", label: "Store Admin" },
  { value: "STORE_SUB_ADMIN", label: "Store Sub Admin" },
  { value: "SUB_ACCOUNTS", label: "Sub Accounts" },
  { value: "ID_CARD", label: "ID Card" },
  { value: "TEST_ADMIN", label: "Test Admin" },
  { value: "EMPLOYEE", label: "Employee" },
];

export const SHIFT_TIMINGS = [
  { value: "MS", label: "Morning Shift (MS)" },
  { value: "ES", label: "Evening Shift (ES)" },
  { value: "GS", label: "General Shift (GS)" },
  { value: "AS", label: "Afternoon Shift (AS)" },
  { value: "NS", label: "Noon Shift (NS)" },
  { value: "VS", label: "Variable Shift (VS)" },
  { value: "OTHER", label: "Other" },
];

export const DOC_TYPES = ["Aadhaar", "PAN", "Cancel Cheque", "Bank Diary"];

export const INITIAL_FORM_DATA: EmployeeFormData = {
  username: "",
  emp_id: "",
  password: "",
  role: "EMPLOYEE",
  designation: "",
  email: "",
  phone: "",
  shiftTiming: "GS",
  shiftStart: "",
  shiftEnd: "",
  workingHours: 8,
  totalLeaves: 24,
  leavesTaken: 0,
  availableWeekOff: 0,
  bank_name: "",
  account_number: "",
  ifsc_code: "",
  account_holder_name: "",
  reportingManager: "",
};
