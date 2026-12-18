import { LucideIcon } from "lucide-react";
import {
  User,
  Clock,
  CalendarDays,
  ImageIcon,
  FileText,
  Building2,
} from "lucide-react";

// ─── Employee Data from API ────────────────────────────────────────────────

export interface ExistingDocImage {
  public_id: string;
  url: string;
  name_in_doc: string;
  doc_type: string;
  _id: string;
}

export interface EmployeeData {
  _id: string;
  username: string;
  emp_id: string;
  role: string;
  designation: string;
  email: string;
  phone: string;
  image: { public_id: string; url: string };
  shiftDetails: {
    shiftTiming: string;
    shiftStart: string;
    shiftEnd: string;
    workingHours: number;
  };
  documents: {
    _id: string;
    emp_id: string;
    bankDetails: {
      bank_name: string;
      account_number: string;
      ifsc_code: string;
      account_holder_name: string;
    };
    doc_images: ExistingDocImage[];
  } | null;
  totalLeaves: number;
  leavesTaken: number;
  leavesRemaining: number;
  availableWeekOff: number;
  reportingManager: {
    _id: string;
    username: string;
    email: string;
    phone: string;
    image?: { public_id: string; url: string };
  } | null;
  counterNumber: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Tab Configuration ─────────────────────────────────────────────────────

export interface TabItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const TABS: TabItem[] = [
  { id: "basic", label: "Basic Info", icon: User },
  { id: "shift", label: "Shift Details", icon: Clock },
  { id: "leaves", label: "Leaves", icon: CalendarDays },
  { id: "profile", label: "Profile Image", icon: ImageIcon },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "bank", label: "Bank Details", icon: Building2 },
];
