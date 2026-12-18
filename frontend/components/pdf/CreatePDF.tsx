"use client";

import React, { useMemo, useRef, useState } from "react";
import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import { Batch } from "@/types/Batch";
import { uploadPDF } from "@/server/pdf";
import toast from "react-hot-toast";
import {
  FileUp,
  ChevronDown,
  ChevronUp,
  FilePlus,
  Calendar,
  Tag,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CourseGroup {
  course: string;
  batches: string[];
}

// ─── Constants ────────────────────────────────────────────────────────────────
const COURSE_BATCH_MAPPER: Record<string, string> = {
  nurture: "mnp",
  enthuse: "mep",
  achiever: "maz",
  nts: "nts",
  employee: "employee",
};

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

// ─── CreatePDF ────────────────────────────────────────────────────────────────
const CreatePDF: React.FC = () => {
  const BATCHES = useAppSelector((state: RootState) => state.batches);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [validFrom, setValidFrom] = useState("");
  const [validTill, setValidTill] = useState("");
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [expandCourses, setExpandCourses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Build grouped course → batches list
  const courseGroups = useMemo<CourseGroup[]>(() => {
    const batchNames = BATCHES.map((b: Batch) => b.name);
    return sortAndGroupBatches(batchNames);
  }, [BATCHES]);

  // ── Course toggle logic ──────────────────────────────────────────────────
  const handleCourseToggle = (course: string, batches: string[]) => {
    const isSelected = selectedCourses.includes(course);
    if (isSelected) {
      const prefix = COURSE_BATCH_MAPPER[course];
      setSelectedCourses((prev) => prev.filter((c) => c !== course));
      setSelectedBatches((prev) =>
        prev.filter(
          (b) => !b.toLowerCase().startsWith(prefix?.toLowerCase() ?? "____"),
        ),
      );
    } else {
      setSelectedCourses((prev) => [...prev, course]);
      const batchesToAdd = batches.filter((b) => !selectedBatches.includes(b));
      setSelectedBatches((prev) => [...prev, ...batchesToAdd]);
    }
  };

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

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!pdfFile) return toast.error("Please select a PDF file");
    if (!name.trim()) return toast.error("Please enter a PDF name");
    if (selectedCourses.length === 0)
      return toast.error("Please select at least one course");
    if (selectedBatches.length === 0)
      return toast.error("Please select at least one batch");
    if (!validFrom) return toast.error("Please set a valid-from date");
    if (!validTill) return toast.error("Please set a valid-till date");
    if (new Date(validTill) <= new Date(validFrom))
      return toast.error("Valid-till must be after valid-from");

    const formData = new FormData();
    formData.append("pdf", pdfFile);
    formData.append("name", name.trim());
    formData.append("course", JSON.stringify(selectedCourses));
    formData.append("batch", JSON.stringify(selectedBatches));
    formData.append("validFrom", validFrom);
    formData.append("validTill", validTill);
    formData.append("type", "SCHEDULE");

    try {
      setSaving(true);
      await uploadPDF(formData);
      toast.success("PDF uploaded successfully!");
      // Reset form
      setPdfFile(null);
      setName("");
      setValidFrom("");
      setValidTill("");
      setSelectedCourses([]);
      setSelectedBatches([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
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
        <h2 className="text-base font-semibold text-gray-800">Create PDF</h2>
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

        {/* ── Course & Batch Selection ── */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Target Courses & Batches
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

          {/* Expandable course list */}
          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              expandCourses ? "max-h-[600px]" : "max-h-0"
            }`}
          >
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              {courseGroups.map((group, idx) => {
                const isCourseSelected = selectedCourses.includes(group.course);
                return (
                  <div
                    key={group.course}
                    className={idx > 0 ? "border-t border-gray-100" : ""}
                  >
                    <label
                      className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                        isCourseSelected
                          ? "bg-brand-n/5"
                          : "bg-white hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                            isCourseSelected
                              ? "bg-brand-n border-brand-n"
                              : "bg-white border-gray-300"
                          }`}
                        >
                          {isCourseSelected && (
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
                        </span>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={isCourseSelected}
                          onChange={() =>
                            handleCourseToggle(group.course, group.batches)
                          }
                        />
                        <span
                          className={`text-sm font-semibold uppercase ${
                            isCourseSelected ? "text-brand-n" : "text-gray-700"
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
                        {group.batches.length} batch
                        {group.batches.length !== 1 ? "es" : ""}
                      </span>
                    </label>
                    {/* Batch chips */}
                    <div className="flex flex-wrap gap-1.5 px-4 pb-3 bg-gray-50 pointer-events-none select-none">
                      {group.batches.map((b) => (
                        <span
                          key={b}
                          className={`px-2 py-0.5 rounded text-xs font-medium border ${
                            isCourseSelected
                              ? "bg-brand-n/10 border-brand-n/30 text-brand-n"
                              : "bg-white border-gray-200 text-gray-400"
                          }`}
                        >
                          {b.toUpperCase()}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected summary pills */}
          {selectedCourses.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedCourses.map((c) => (
                <span
                  key={c}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-brand-n/10 text-brand-n border border-brand-n/20 font-medium uppercase"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>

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
            {saving ? "Uploading..." : "Upload PDF"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreatePDF;
