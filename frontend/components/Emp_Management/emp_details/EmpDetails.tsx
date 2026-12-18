"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { getAllEmployees } from "@/server/user";
import {
  Users,
  RefreshCw,
  Eye,
  Pencil,
  X,
  User,
  Phone,
  Mail,
  Briefcase,
  Clock,
  CalendarDays,
  Building2,
  CreditCard,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ShiftDetails {
  shiftTiming: string;
  shiftStart: string;
  shiftEnd: string;
  workingHours: number;
}

interface BankDetails {
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
}

interface Documents {
  _id: string;
  emp_id: string;
  bankDetails: BankDetails;
  doc_images: {
    public_id: string;
    url: string;
    name_in_doc: string;
    doc_type: string;
    _id: string;
  }[];
}

interface ReportingManager {
  _id: string;
  username: string;
  emp_id: string;
  role: string;
  designation?: string;
  email?: string;
  phone?: string;
}

interface Employee {
  _id: string;
  username: string;
  emp_id: string;
  role: string;
  designation: string;
  email: string;
  phone: string;
  image: { public_id: string; url: string };
  shiftDetails: ShiftDetails;
  documents: Documents | null;
  totalLeaves: number;
  leavesTaken: number;
  leavesRemaining: number;
  availableWeekOff: number;
  reportingManager: ReportingManager | null;
  createdAt: string;
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────

const DetailModal = ({
  emp,
  onClose,
}: {
  emp: Employee;
  onClose: () => void;
}) => {
  const avatarUrl = emp.image?.url;

  const Section = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="mb-5">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-[#0f7c89] mb-2 border-b border-gray-100 pb-1">
        {title}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        {children}
      </div>
    </div>
  );

  const Row = ({
    icon: Icon,
    label,
    value,
  }: {
    icon?: React.ElementType;
    label: string;
    value: React.ReactNode;
  }) => (
    <div className="flex items-start gap-2 py-1">
      {Icon && (
        <Icon className="w-3.5 h-3.5 text-[#0f7c89] mt-0.5 flex-shrink-0" />
      )}
      <div>
        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">
          {label}
        </p>
        <p className="text-sm text-gray-700 font-medium">{value || "—"}</p>
      </div>
    </div>
  );

  const maskValue = (val: string) => {
    if (!val) return "—";
    const show = Math.ceil(val.length / 2);
    return val.slice(0, show) + "*".repeat(val.length - show);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#0f7c89]/5">
          <div className="flex items-center gap-3">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={emp.username}
                className="w-10 h-10 rounded-xl object-cover border border-gray-200"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#0f7c89] flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
            )}
            <div>
              <h2 className="text-sm font-bold text-gray-800">
                {emp.username}
              </h2>
              <p className="text-xs text-gray-500">
                {emp.emp_id} · {emp.designation}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-gray-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <Section title="Basic Info">
            <Row icon={User} label="Full Name" value={emp.username} />
            <Row icon={ShieldCheck} label="Role" value={emp.role} />
            <Row icon={Briefcase} label="Designation" value={emp.designation} />
            <Row icon={Mail} label="Email" value={emp.email} />
            <Row icon={Phone} label="Phone" value={emp.phone} />
          </Section>

          <Section title="Shift Details">
            <Row
              icon={Clock}
              label="Shift Timing"
              value={emp.shiftDetails?.shiftTiming}
            />
            <Row
              icon={Clock}
              label="Shift Start"
              value={emp.shiftDetails?.shiftStart}
            />
            <Row
              icon={Clock}
              label="Shift End"
              value={emp.shiftDetails?.shiftEnd}
            />
            <Row
              icon={Clock}
              label="Working Hours"
              value={`${emp.shiftDetails?.workingHours} hrs`}
            />
          </Section>

          <Section title="Leave Info">
            <Row
              icon={CalendarDays}
              label="Total Leaves"
              value={emp.totalLeaves}
            />
            <Row
              icon={CalendarDays}
              label="Leaves Taken"
              value={emp.leavesTaken}
            />
            <Row
              icon={CalendarDays}
              label="Leaves Remaining"
              value={emp.leavesRemaining}
            />
            <Row
              icon={CalendarDays}
              label="Available Week Off"
              value={emp.availableWeekOff}
            />
          </Section>

          {emp.reportingManager && (
            <Section title="Reporting Manager">
              <Row
                icon={User}
                label="Name"
                value={emp.reportingManager.username}
              />
              <Row
                icon={Mail}
                label="Email"
                value={emp.reportingManager.email}
              />
              <Row
                icon={Briefcase}
                label="Designation"
                value={emp.reportingManager.designation}
              />
              <Row
                icon={Phone}
                label="Mobile"
                value={emp.reportingManager.phone}
              />
            </Section>
          )}

          {emp.documents?.bankDetails && (
            <Section title="Bank Details">
              <Row
                icon={CreditCard}
                label="Bank"
                value={emp.documents.bankDetails.bank_name}
              />
              <Row
                icon={CreditCard}
                label="Account No."
                value={maskValue(emp.documents.bankDetails.account_number)}
              />
              <Row
                icon={CreditCard}
                label="IFSC Code"
                value={maskValue(emp.documents.bankDetails.ifsc_code)}
              />
              <Row
                icon={User}
                label="Account Holder"
                value={emp.documents.bankDetails.account_holder_name}
              />
            </Section>
          )}

          {emp.documents?.doc_images && emp.documents.doc_images.length > 0 && (
            <div className="mb-5">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#0f7c89] mb-2 border-b border-gray-100 pb-1">
                Documents
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {emp.documents.doc_images.map((doc) => (
                  <div
                    key={doc._id}
                    className="rounded-xl border border-gray-100 overflow-hidden shadow-sm"
                  >
                    <a href={doc.url} target="_blank" rel="noreferrer">
                      <img
                        src={doc.url}
                        alt={doc.name_in_doc}
                        className="w-full h-28 object-cover hover:opacity-90 transition-opacity"
                      />
                    </a>
                    <div className="px-2.5 py-2">
                      <p className="text-xs font-semibold text-gray-700 truncate">
                        {doc.name_in_doc}
                      </p>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#0f7c89]/10 text-[#0f7c89] uppercase mt-0.5">
                        {doc.doc_type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="text-xs text-gray-400 mt-2">
            Joined:{" "}
            {new Date(emp.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>

        <div className="px-6 pb-5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const EmpDetails = () => {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const data = await getAllEmployees();
      setEmployees(data);
    } catch {
      toast.error("Failed to fetch employees.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const headers = [
    "#",
    "Photo",
    "Name",
    "Emp ID",
    "Designation",
    "Role",
    "Email",
    "Phone",
    "Reporting Manager",
    "Leaves",
    "Actions",
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-[#0f7c89] p-2.5 rounded-xl shadow">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">
              Employee Directory
            </h1>
            <p className="text-xs text-gray-500">All registered employees</p>
          </div>
        </div>
        <button
          onClick={fetchEmployees}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f7c89] text-white text-sm font-semibold hover:bg-[#139bab] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center py-24">
          <RefreshCw className="w-6 h-6 text-[#0f7c89] animate-spin" />
        </div>
      )}

      {/* Empty */}
      {!loading && employees.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <AlertCircle className="w-10 h-10 text-gray-300 mb-3" />
          <p className="text-gray-500 text-sm font-medium">
            No employees found.
          </p>
        </div>
      )}

      {/* Table */}
      {!loading && employees.length > 0 && (
        <>
          <div className="mb-3 text-sm text-gray-500 font-medium">
            {employees.length} employee{employees.length !== 1 ? "s" : ""}
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    {headers.map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-[11px] font-semibold text-[#0f7c89] uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp, idx) => {
                    const avatarUrl = emp.image?.url;
                    const manager = emp.reportingManager;

                    return (
                      <tr
                        key={emp._id}
                        className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors"
                      >
                        <td className="px-4 py-3 text-gray-400 text-xs">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={emp.username}
                              className="w-8 h-8 rounded-lg object-cover border border-gray-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-[#0f7c89] flex items-center justify-center">
                              <User className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-700 whitespace-nowrap">
                          {emp.username}
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          {emp.emp_id}
                        </td>
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {emp.designation}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#0f7c89]/10 text-[#0f7c89] whitespace-nowrap">
                            {emp.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          {emp.email}
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          {emp.phone}
                        </td>
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {manager ? manager.username : "—"}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1 text-xs text-gray-600">
                            <span className="text-green-600 font-semibold">
                              {emp.leavesRemaining}
                            </span>
                            <span className="text-gray-400">/</span>
                            <span>{emp.totalLeaves}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setSelectedEmp(emp)}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0f7c89] text-[#0f7c89] text-xs font-semibold hover:bg-[#0f7c89]/5 transition-colors whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3" />
                              View
                            </button>
                            <button
                              onClick={() =>
                                router.push(`/employee/update/${emp.emp_id}`)
                              }
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0f7c89] text-white text-xs font-semibold hover:bg-[#139bab] transition-colors whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              Update
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detail modal */}
      {selectedEmp && (
        <DetailModal emp={selectedEmp} onClose={() => setSelectedEmp(null)} />
      )}
    </div>
  );
};

export default EmpDetails;
