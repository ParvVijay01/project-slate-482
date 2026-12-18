"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import { Batch } from "@/types/Batch";
import { uploadPDF, getAllPDFs, updatePDF, deletePDF } from "@/server/pdf";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import {
  FileUp,
  FileText,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  FilePlus,
  Calendar,
  Tag,
  Loader2,
  CheckCircle2,
  X,
  Search,
  Trash2,
  Pencil,
  ExternalLink,
  RefreshCw,
  Save,
  Eye,
  Filter,
  AlertTriangle,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────
const PDF_TYPE = "EXAM_PAPER";

const COURSE_BATCH_MAPPER: Record<string, string> = {
  nurture: "mnp",
  enthuse: "mep",
  achiever: "maz",
  nts: "nts",
  employee: "employee",
};

const BATCH_FILTER_OPTIONS = [
  { label: "All", value: "all" },
  { label: "Employee", value: "employee" },
];

const sortAndGroupBatches = (batches: string[]): CourseGroup[] => {
  const result: CourseGroup[] = [
    { course: "nurture", batches: [] },
    { course: "enthuse", batches: [] },
    { course: "achiever", batches: [] },
    { course: "nts", batches: [] },
    { course: "employee", batches: ["employee"] },
  ];
  batches.forEach((batch) => {
    const lower = batch.toLowerCase();
    if (lower.startsWith("mnp")) result[0].batches.push(batch);
    else if (lower.startsWith("mep")) result[1].batches.push(batch);
    else if (lower.startsWith("maz")) result[2].batches.push(batch);
    else if (lower.startsWith("cw-nts")) result[3].batches.push(batch);
  });
  return result;
};

const formatDate = (iso: string) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toInputDate = (iso: string) => {
  if (!iso) return "";
  return new Date(iso).toISOString().split("T")[0];
};

// ─── FieldLabel ───────────────────────────────────────────────────────────────
const FieldLabel = ({
  icon,
  children,
  required,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  required?: boolean;
}) => (
  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-1.5">
    <span className="text-gray-400">{icon}</span>
    {children}
    {required && <span className="text-red-500 ml-0.5">*</span>}
  </label>
);

// ─── Batch Checkbox (custom checkmark) ────────────────────────────────────────
const CheckBox = ({ checked }: { checked: boolean }) => (
  <span
    className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
      checked ? "bg-brand-n border-brand-n" : "bg-white border-gray-300"
    }`}
  >
    {checked && (
      <svg viewBox="0 0 10 8" fill="none" className="w-2.5 h-2.5">
        <path
          d="M1 4l3 3 5-6"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )}
  </span>
);

// ─── Batch Selection Panel (individual batch selection) ───────────────────────
const BatchSelectionPanel = ({
  courseGroups,
  selectedBatches,
  setSelectedBatches,
  expandCourses,
  setExpandCourses,
}: {
  courseGroups: CourseGroup[];
  selectedBatches: string[];
  setSelectedBatches: React.Dispatch<React.SetStateAction<string[]>>;
  expandCourses: boolean;
  setExpandCourses: React.Dispatch<React.SetStateAction<boolean>>;
}) => {
  // Toggle a single batch
  const handleBatchToggle = (batch: string) => {
    setSelectedBatches((prev) =>
      prev.includes(batch) ? prev.filter((b) => b !== batch) : [...prev, batch],
    );
  };

  // Toggle all batches in a course group
  const handleCourseToggle = (batches: string[]) => {
    const allSelected = batches.every((b) => selectedBatches.includes(b));
    if (allSelected) {
      // Deselect all in this group
      setSelectedBatches((prev) => prev.filter((b) => !batches.includes(b)));
    } else {
      // Select all in this group
      const toAdd = batches.filter((b) => !selectedBatches.includes(b));
      setSelectedBatches((prev) => [...prev, ...toAdd]);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
          Target Batches
        </p>
        <button
          onClick={() => setExpandCourses((prev) => !prev)}
          className="flex items-center gap-1 text-xs text-brand-n font-medium hover:underline"
        >
          {expandCourses ? (
            <>
              <ChevronUp size={14} /> Collapse
            </>
          ) : (
            <>
              <ChevronDown size={14} /> Expand
            </>
          )}
        </button>
      </div>

      {/* Expandable batch list */}
      <div
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          expandCourses ? "max-h-[600px] overflow-y-auto" : "max-h-0"
        }`}
      >
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          {courseGroups.map((group, idx) => {
            const allSelected =
              group.batches.length > 0 &&
              group.batches.every((b) => selectedBatches.includes(b));
            const someSelected = group.batches.some((b) =>
              selectedBatches.includes(b),
            );
            return (
              <div
                key={group.course}
                className={idx > 0 ? "border-t border-gray-100" : ""}
              >
                {/* Course-level toggle (select all / deselect all) */}
                <label
                  className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                    allSelected
                      ? "bg-brand-n/5"
                      : someSelected
                        ? "bg-brand-n/[0.02]"
                        : "bg-white hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                        allSelected
                          ? "bg-brand-n border-brand-n"
                          : someSelected
                            ? "bg-brand-n/40 border-brand-n/60"
                            : "bg-white border-gray-300"
                      }`}
                    >
                      {allSelected && (
                        <svg
                          viewBox="0 0 10 8"
                          fill="none"
                          className="w-2.5 h-2.5"
                        >
                          <path
                            d="M1 4l3 3 5-6"
                            stroke="white"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      {!allSelected && someSelected && (
                        <svg
                          viewBox="0 0 10 2"
                          fill="none"
                          className="w-2.5 h-1"
                        >
                          <path
                            d="M1 1h8"
                            stroke="white"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={allSelected}
                      onChange={() => handleCourseToggle(group.batches)}
                    />
                    <span
                      className={`text-sm font-semibold uppercase ${
                        allSelected || someSelected
                          ? "text-brand-n"
                          : "text-gray-700"
                      }`}
                    >
                      {group.course}
                      {group.course === "employee" && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-orange-100 text-orange-600 font-medium normal-case">
                          Employees Only
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {
                      group.batches.filter((b) => selectedBatches.includes(b))
                        .length
                    }
                    /{group.batches.length} selected
                  </span>
                </label>

                {/* Individual batch checkboxes */}
                <div className="flex flex-wrap gap-1.5 px-4 pb-3 bg-gray-50">
                  {group.batches.map((b) => {
                    const isSelected = selectedBatches.includes(b);
                    return (
                      <label
                        key={b}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded cursor-pointer text-xs font-medium border transition-colors ${
                          isSelected
                            ? "bg-brand-n/10 border-brand-n/30 text-brand-n"
                            : "bg-white border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isSelected}
                          onChange={() => handleBatchToggle(b)}
                        />
                        <CheckBox checked={isSelected} />
                        {b.toUpperCase()}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected summary pills */}
      {selectedBatches.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selectedBatches.map((b) => (
            <span
              key={b}
              className="text-[10px] px-2 py-0.5 rounded-full bg-brand-n/10 text-brand-n border border-brand-n/20 font-medium uppercase flex items-center gap-1"
            >
              {b}
              <button
                onClick={() =>
                  setSelectedBatches((prev) => prev.filter((x) => x !== b))
                }
                className="hover:text-red-500 transition-colors"
              >
                <X size={10} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── CreateExamPDF ────────────────────────────────────────────────────────────
const CreateExamPDF: React.FC = () => {
  const BATCHES = useAppSelector((state: RootState) => state.batches);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const soluFileInputRef = useRef<HTMLInputElement>(null);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [soluFile, setSoluFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTill, setValidTill] = useState("");
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [expandCourses, setExpandCourses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [soluDragOver, setSoluDragOver] = useState(false);

  // Build grouped course → batches list
  const courseGroups = useMemo<CourseGroup[]>(() => {
    const batchNames = BATCHES.map((b: Batch) => b.name);
    return sortAndGroupBatches(batchNames);
  }, [BATCHES]);

  // Derive selected courses from selected batches
  const selectedCourses = useMemo(() => {
    const courses: string[] = [];
    courseGroups.forEach((group) => {
      if (group.batches.some((b) => selectedBatches.includes(b))) {
        courses.push(group.course);
      }
    });
    return courses;
  }, [courseGroups, selectedBatches]);

  // ── File handlers ────────────────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast.error("Please select a valid PDF file");
        return;
      }
      setPdfFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type === "application/pdf") setPdfFile(file);
    else toast.error("Only PDF files are allowed");
  };

  const handleSoluFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast.error("Please select a valid PDF file");
        return;
      }
      setSoluFile(file);
    }
  };

  const handleSoluDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setSoluDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file?.type === "application/pdf") setSoluFile(file);
    else toast.error("Only PDF files are allowed");
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!pdfFile) return toast.error("Please select a PDF file");
    if (!soluFile) return toast.error("Please select a solution PDF file");
    if (!name.trim()) return toast.error("Please enter a PDF name");
    if (selectedBatches.length === 0)
      return toast.error("Please select at least one batch");
    if (!validFrom) return toast.error("Please set a valid-from date");
    if (!validTill) return toast.error("Please set a valid-till date");
    if (new Date(validTill) <= new Date(validFrom))
      return toast.error("Valid-till must be after valid-from");

    const formData = new FormData();
    formData.append("pdf", pdfFile);
    formData.append("solu", soluFile);
    formData.append("name", name.trim());
    formData.append("course", JSON.stringify(selectedCourses));
    formData.append("batch", JSON.stringify(selectedBatches));
    formData.append("validFrom", validFrom);
    formData.append("validTill", validTill);
    formData.append("type", PDF_TYPE);

    try {
      setSaving(true);
      await uploadPDF(formData);
      toast.success("Exam PDF uploaded successfully!");
      // Reset form
      setPdfFile(null);
      setSoluFile(null);
      setName("");
      setValidFrom("");
      setValidTill("");
      setSelectedBatches([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (soluFileInputRef.current) soluFileInputRef.current.value = "";
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to upload PDF");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2">
        <FilePlus size={18} className="text-brand-n" />
        <h2 className="text-base font-semibold text-gray-800">
          Create Exam PDF
        </h2>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-5 space-y-6">
        {/* ── File Upload ── */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            PDF File
          </p>
          <div
            className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 cursor-pointer ${
              dragOver
                ? "border-brand-n bg-brand-n/5"
                : pdfFile
                  ? "border-green-400 bg-green-50"
                  : "border-gray-300 hover:border-brand-n hover:bg-brand-n/5"
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            {pdfFile ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="text-green-500" size={22} />
                <div className="text-left">
                  <p className="text-sm font-semibold text-gray-800">
                    {pdfFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  className="ml-2 p-1 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-500 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPdfFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileUp
                  size={28}
                  className={dragOver ? "text-brand-n" : "text-gray-400"}
                />
                <p className="text-sm text-gray-600">
                  Drag & drop your PDF here, or{" "}
                  <span className="text-brand-n font-semibold">browse</span>
                </p>
                <p className="text-xs text-gray-400">PDF files only</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
        </div>

        <div className="border-t border-gray-100" />

        {/* ── Solution PDF Upload ── */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Solution PDF
          </p>
          <div
            className={`relative border-2 border-dashed rounded-lg p-6 text-center transition-all duration-200 cursor-pointer ${
              soluDragOver
                ? "border-brand-n bg-brand-n/5"
                : soluFile
                  ? "border-green-400 bg-green-50"
                  : "border-gray-300 hover:border-brand-n hover:bg-brand-n/5"
            }`}
            onClick={() => soluFileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setSoluDragOver(true);
            }}
            onDragLeave={() => setSoluDragOver(false)}
            onDrop={handleSoluDrop}
          >
            {soluFile ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="text-green-500" size={22} />
                <div className="text-left">
                  <p className="text-sm font-semibold text-gray-800">
                    {soluFile.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {(soluFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  className="ml-2 p-1 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-500 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSoluFile(null);
                    if (soluFileInputRef.current)
                      soluFileInputRef.current.value = "";
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <FileUp
                  size={28}
                  className={soluDragOver ? "text-brand-n" : "text-gray-400"}
                />
                <p className="text-sm text-gray-600">
                  Drag & drop the solution PDF here, or{" "}
                  <span className="text-brand-n font-semibold">browse</span>
                </p>
                <p className="text-xs text-gray-400">PDF files only</p>
              </div>
            )}
            <input
              ref={soluFileInputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={handleSoluFileChange}
            />
          </div>
        </div>

        <div className="border-t border-gray-100" />

        {/* ── Basic Info ── */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Basic Information
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Name */}
            <div>
              <FieldLabel icon={<Tag size={12} />} required>
                PDF Name
              </FieldLabel>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter PDF name"
                className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
              />
            </div>

            {/* Valid From */}
            <div>
              <FieldLabel icon={<Calendar size={12} />} required>
                Valid From
              </FieldLabel>
              <input
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
              />
            </div>

            {/* Valid Till */}
            <div>
              <FieldLabel icon={<Calendar size={12} />} required>
                Valid Till
              </FieldLabel>
              <input
                type="date"
                value={validTill}
                onChange={(e) => setValidTill(e.target.value)}
                min={validFrom}
                className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100" />

        {/* ── Batch Selection (individual) ── */}
        <BatchSelectionPanel
          courseGroups={courseGroups}
          selectedBatches={selectedBatches}
          setSelectedBatches={setSelectedBatches}
          expandCourses={expandCourses}
          setExpandCourses={setExpandCourses}
        />

        <div className="border-t border-gray-100" />

        {/* ── Submit ── */}
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-md text-sm font-semibold bg-brand-n text-white hover:bg-brand-d disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <FileUp size={15} />
            )}
            {saving ? "Uploading..." : "Upload Exam PDF"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── DeleteConfirmModal ───────────────────────────────────────────────────────
const DeleteConfirmModal = ({
  pdf,
  deleting,
  onConfirm,
  onCancel,
}: {
  pdf: PDFItem;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) onCancel();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [deleting, onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onCancel();
      }}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-sm mx-4 overflow-hidden border border-gray-200 animate-in fade-in zoom-in-95 duration-200"
        style={{ boxShadow: "0 20px 60px -10px rgba(0,0,0,0.18)" }}
      >
        {/* Top accent bar */}
        <div className="h-1 w-full bg-red-500" />

        {/* Body */}
        <div className="p-6">
          {/* Icon + Title */}
          <div className="flex flex-col items-center text-center gap-3 mb-5">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-50 border-4 border-red-100">
              <AlertTriangle size={26} className="text-red-500" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Delete Exam PDF?
              </h3>
              <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                You&apos;re about to permanently delete
              </p>
            </div>
          </div>

          {/* PDF info card */}
          <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-5">
            <div className="flex-shrink-0 p-2 rounded-lg bg-red-100">
              <FileText size={16} className="text-red-500" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {pdf.name}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                PDF Code #{pdf.pdfCode} &middot;{" "}
                {pdf.course.map((c) => c.toUpperCase()).join(", ")}
              </p>
            </div>
          </div>

          {/* Warning note */}
          <p className="text-xs text-center text-red-500 font-medium mb-6">
            ⚠️ This action cannot be undone.
          </p>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              disabled={deleting}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 border border-gray-300 hover:bg-gray-50 active:scale-[0.98] transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={deleting}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-red-500 hover:bg-red-600 active:scale-[0.98] transition-all duration-150 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {deleting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Deleting…
                </>
              ) : (
                <>
                  <Trash2 size={14} />
                  Yes, Delete
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── EditModal (with individual batch selection) ──────────────────────────────
const EditModal = ({
  pdf,
  courseGroups,
  onClose,
  onSaved,
}: {
  pdf: PDFItem;
  courseGroups: CourseGroup[];
  onClose: () => void;
  onSaved: (updated: PDFItem) => void;
}) => {
  const [name, setName] = useState(pdf.name ?? "");
  const [validFrom, setValidFrom] = useState(toInputDate(pdf.validityFrom));
  const [validTill, setValidTill] = useState(toInputDate(pdf.validTill));
  const [selectedBatches, setSelectedBatches] = useState<string[]>([
    ...pdf.batches,
  ]);
  const [expandCourses, setExpandCourses] = useState(true);
  const [saving, setSaving] = useState(false);

  // Derive selected courses from selected batches
  const selectedCourses = useMemo(() => {
    const courses: string[] = [];
    courseGroups.forEach((group) => {
      if (group.batches.some((b) => selectedBatches.includes(b))) {
        courses.push(group.course);
      }
    });
    return courses;
  }, [courseGroups, selectedBatches]);

  const handleSave = async () => {
    if (selectedBatches.length === 0)
      return toast.error("Select at least one batch");
    if (!validFrom) return toast.error("Enter valid-from date");
    if (!validTill) return toast.error("Enter valid-till date");
    if (new Date(validTill) <= new Date(validFrom))
      return toast.error("Valid-till must be after valid-from");

    try {
      setSaving(true);
      const res = await updatePDF(pdf.pdfCode, {
        name: name.trim(),
        course: selectedCourses,
        batch: selectedBatches,
        validFrom,
        validTill,
      });
      toast.success("Exam PDF updated successfully");
      onSaved(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to update PDF");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-xl w-full max-w-xl mx-4 overflow-hidden border border-gray-200">
        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Pencil size={16} className="text-brand-n" />
            <h3 className="text-sm font-semibold text-gray-800">
              Update Exam PDF — {pdf.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Modal body */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">PDF Name</label>
            <input
              type ="text"
              value = {name}
              onChange = {(e) => setName(e.target.value)}
              className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
    placeholder="Enter PDF name"
            ></input>
          </div>
          
          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-1.5">
                <Calendar size={12} className="text-gray-400" />
                Valid From <span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                type="date"
                value={validFrom}
                onChange={(e) => setValidFrom(e.target.value)}
                className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-1.5">
                <Calendar size={12} className="text-gray-400" />
                Valid Till <span className="text-red-500 ml-0.5">*</span>
              </label>
              <input
                type="date"
                value={validTill}
                min={validFrom}
                onChange={(e) => setValidTill(e.target.value)}
                className="w-full h-9 text-sm border border-gray-300 rounded-md px-3 outline-none focus:border-brand-n transition-colors"
              />
            </div>
          </div>

          {/* Batch Selection (individual) */}
          <BatchSelectionPanel
            courseGroups={courseGroups}
            selectedBatches={selectedBatches}
            setSelectedBatches={setSelectedBatches}
            expandCourses={expandCourses}
            setExpandCourses={setExpandCourses}
          />
        </div>

        {/* Modal footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-gray-100 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-md text-sm text-gray-600 border border-gray-300 hover:bg-gray-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-semibold bg-brand-n text-white hover:bg-brand-d disabled:opacity-60 transition-colors"
          >
            {saving ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── ViewUpdateExamPDF ────────────────────────────────────────────────────────
const ViewUpdateExamPDF: React.FC = () => {
  const BATCHES = useAppSelector((state: RootState) => state.batches);
  const ROLE = useAppSelector((state: RootState) => state.auth.role);
  const [pdfs, setPdfs] = useState<PDFItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [batchFilter, setBatchFilter] = useState("all");
  const [filterBatches, setFilterBatches] = useState<string[]>([]);
  const [expandBatchFilter, setExpandBatchFilter] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");
  const [editingPDF, setEditingPDF] = useState<PDFItem | null>(null);
  const [deletingPDF, setDeletingPDF] = useState<PDFItem | null>(null);

  const courseGroups = useMemo<CourseGroup[]>(() => {
    const batchNames = BATCHES.map((b: Batch) => b.name);
    return sortAndGroupBatches(batchNames);
  }, [BATCHES]);

  const fetchPDFs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAllPDFs(
        page,
        limit,
        batchFilter,
        PDF_TYPE,
        startDate || undefined,
        endDate || undefined,
        filterBatches.length > 0 ? filterBatches : undefined,
      );
      setPdfs(res.data?.pdfs ?? []);
      setTotalPages(res.data?.pagination?.totalpages ?? 1);
      setTotal(res.data?.pagination?.total ?? 0);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to fetch Exam PDFs");
    } finally {
      setLoading(false);
    }
  }, [page, limit, batchFilter, startDate, endDate, filterBatches]);

  useEffect(() => {
    fetchPDFs();
  }, [fetchPDFs]);

  const hasActiveFilters =
    batchFilter !== "all" ||
    filterBatches.length > 0 ||
    !!startDate ||
    !!endDate;

  const clearFilters = () => {
    setBatchFilter("all");
    setFilterBatches([]);
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingPDF) return;
    try {
      setDeleting(true);
      await deletePDF(deletingPDF.pdfCode);
      toast.success("Exam PDF deleted successfully");
      setPdfs((prev) => prev.filter((p) => p.pdfCode !== deletingPDF.pdfCode));
      setTotal((prev) => prev - 1);
      setDeletingPDF(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to delete PDF");
    } finally {
      setDeleting(false);
    }
  };

  const handleSaved = (updated: PDFItem) => {
    
    setPdfs((prev) =>
      prev.map((p) => (p.pdfCode === updated.pdfCode ? updated : p)),
    );
    setEditingPDF(null);
  };

  // Client-side search filter
  const filteredPDFs = useMemo(() => {
    if (!search.trim()) return pdfs;
    const q = search.toLowerCase();
    return pdfs.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        String(p.pdfCode).includes(q) ||
        p.course.some((c) => c.toLowerCase().includes(q)),
    );
  }, [pdfs, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Eye size={18} className="text-brand-n" />
          <h2 className="text-base font-semibold text-gray-800">
            View & Update Exam PDFs
          </h2>
          {!loading && (
            <span className="text-xs text-gray-400 font-medium">
              ({total} total)
            </span>
          )}
        </div>
        <button
          onClick={fetchPDFs}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-gray-300 rounded-md text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, code, course..."
              className="w-full h-9 pl-8 pr-3 text-sm border border-gray-300 rounded-md outline-none focus:border-brand-n transition-colors"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Batch quick filter */}
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-gray-400" />
            <span className="text-xs text-gray-500 font-medium">Batch:</span>
            <div className="flex gap-1">
              {BATCH_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setBatchFilter(opt.value);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    batchFilter === opt.value
                      ? "bg-brand-n text-white"
                      : "border border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date range */}
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-gray-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-9 text-xs border border-gray-300 rounded-md px-2 outline-none focus:border-brand-n transition-colors"
            />
            <span className="text-xs text-gray-400">to</span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-9 text-xs border border-gray-300 rounded-md px-2 outline-none focus:border-brand-n transition-colors"
            />
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 text-xs text-red-500 font-medium hover:underline"
            >
              <X size={12} />
              Clear filters
            </button>
          )}
        </div>

        {/* Specific batches filter */}
        <div>
          <button
            onClick={() => setExpandBatchFilter((prev) => !prev)}
            className="flex items-center gap-1 text-xs text-brand-n font-medium hover:underline"
          >
            {expandBatchFilter ? (
              <>
                <ChevronUp size={13} /> Hide specific batches
              </>
            ) : (
              <>
                <ChevronDown size={13} /> Filter by specific batches
                {filterBatches.length > 0 && ` (${filterBatches.length})`}
              </>
            )}
          </button>
          {expandBatchFilter && (
            <div className="mt-2">
              <BatchSelectionPanel
                courseGroups={courseGroups}
                selectedBatches={filterBatches}
                setSelectedBatches={(update) => {
                  setFilterBatches(update);
                  setPage(1);
                }}
                expandCourses={true}
                setExpandCourses={() => {}}
              />
            </div>
          )}
        </div>
      </div>

      {/* PDF Table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={20} className="animate-spin text-brand-n mr-2" />
            <span className="text-sm text-gray-500">Loading Exam PDFs...</span>
          </div>
        ) : filteredPDFs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <FileText size={36} className="mb-3 opacity-40" />
            <p className="text-sm font-medium">No Exam PDFs found</p>
            <p className="text-xs mt-1">
              Try changing the filter or search term
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    #
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Code
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Courses
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Valid From
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Valid Till
                  </th>
                  <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredPDFs.map((pdf, idx) => {
                  const isExpired = new Date(pdf.validTill) < new Date();
                  return (
                    <tr
                      key={pdf._id}
                      className="hover:bg-gray-50/60 transition-colors"
                    >
                      <td className="px-4 py-3 text-xs text-gray-400 font-medium">
                        {(page - 1) * limit + idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 rounded bg-brand-n/10">
                            <FileText size={13} className="text-brand-n" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800 text-sm">
                              {pdf?.name?.toUpperCase()}
                            </p>
                            {isExpired && (
                              <span className="text-[10px] text-red-500 font-medium">
                                Expired
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 font-mono font-semibold">
                        #{pdf.pdfCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {pdf.course.map((c) => (
                            <span
                              key={c}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-n border border-brand-n/20 font-medium uppercase"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        {formatDate(pdf.validityFrom)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`font-medium ${
                            isExpired ? "text-red-500" : "text-green-600"
                          }`}
                        >
                          {formatDate(pdf.validTill)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* View Exam PDF */}
                          <a
                            href={pdf.pdf_link?.url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-md text-gray-400 hover:text-brand-n hover:bg-brand-n/10 transition-colors"
                            title="View Exam PDF"
                          >
                            <ExternalLink size={14} />
                          </a>
                          {/* View Solution PDF */}
                          {pdf.solution_and_answer_key?.url && (
                            <a
                              href={pdf.solution_and_answer_key.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-md text-gray-400 hover:text-purple-600 hover:bg-purple-50 transition-colors"
                              title="View Solution PDF"
                            >
                              <FileText size={14} />
                            </a>
                          )}
                          {/* Edit */}
                          {[
                            "SUPER_ADMIN",
                            "STORE_ADMIN",
                            "ACCOUNTS",
                            "DTP_MANAGER",
                            "PDF",
                          ].includes(ROLE) && (
                            <>
                              <button
                                onClick={() => setEditingPDF(pdf)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                                title="Edit PDF"
                              >
                                <Pencil size={14} />
                              </button>
                              {/* Delete */}
                              <button
                                onClick={() => setDeletingPDF(pdf)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Delete PDF"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
            <span className="text-xs text-gray-500">
              Page {page} of {totalPages} · {total} PDFs
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1}
                className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const pageNum =
                  totalPages <= 5
                    ? i + 1
                    : page <= 3
                      ? i + 1
                      : page >= totalPages - 2
                        ? totalPages - 4 + i
                        : page - 2 + i;
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`min-w-[28px] h-7 text-xs rounded-md border transition-colors font-medium ${
                      page === pageNum
                        ? "bg-brand-n text-white border-brand-n"
                        : "border-gray-200 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={page === totalPages}
                className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirm Modal */}
      {deletingPDF && (
        <DeleteConfirmModal
          pdf={deletingPDF}
          deleting={deleting}
          onConfirm={handleDeleteConfirm}
          onCancel={() => {
            if (!deleting) setDeletingPDF(null);
          }}
        />
      )}

      {/* Edit Modal */}
      {editingPDF && (
        <EditModal
          pdf={editingPDF}
          courseGroups={courseGroups}
          onClose={() => setEditingPDF(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
};

// ─── Main Component (Tabbed: Create + View/Update) ────────────────────────────
type SubTab = "view" | "create";

const subTabs: { id: SubTab; label: string; icon: React.ElementType }[] = [
  { id: "view", label: "View & Update", icon: Eye },
  { id: "create", label: "Create", icon: FilePlus },
];

const ExamPDFViewAndUpdate: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("view");
  const ROLE = useAppSelector((state: RootState) => state.auth.role);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex items-center gap-2.5">
        <div className="p-2 rounded-lg bg-brand-n/10">
          <FileText size={20} className="text-brand-n" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900">
            Exam PDF Management
          </h1>
          <p className="text-xs text-gray-500">
            Upload, manage and update exam papers for students and employees
          </p>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              disabled={
                tab.id === "create" &&
                ![
                  "SUPER_ADMIN",
                  "STORE_ADMIN",
                  "ACCOUNTS",
                  "DTP_MANAGER",
                  "PDF",
                  "ID_CARD",
                ].includes(ROLE)
              }
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-white text-brand-n border border-gray-200"
                  : "text-gray-500 hover:text-gray-700 hover:bg-white/60",
                ![
                  "SUPER_ADMIN",
                  "STORE_ADMIN",
                  "ACCOUNTS",
                  "DTP_MANAGER",
                  "PDF",
                  "ID_CARD",
                ].includes(ROLE)
                  ? "hidden"
                  : "flex",
              )}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab Content */}
      <div>
        {activeSubTab === "view" && <ViewUpdateExamPDF />}
        {activeSubTab === "create" && <CreateExamPDF />}
      </div>
    </div>
  );
};

export default ExamPDFViewAndUpdate;
