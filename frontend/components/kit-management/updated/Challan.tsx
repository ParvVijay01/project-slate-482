"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  Image as ImageIcon,
  Loader2,
  Package,
  PackagePlus,
  Plus,
  RefreshCw,
  Tag,
  X,
} from "lucide-react";
import { MdReceipt } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getAllKits,
  fetchChallanData,
  createChallan,
  uploadStudentImageFile,
} from "@/server/server";
import { KitItem } from "@/types/kits";

// ─── Constants ─────────────────────────────────────────────────────────────

const KIT_TYPES = [
  "module",
  "t-shirt",
  "hoodie",
  "basic-kit",
  "bottle",
  "umbrella",
  "bag",
  "other",
] as const;

// ─── Types ──────────────────────────────────────────────────────────────────

interface ChallanImage {
  public_id: string;
  url: string;
}

interface ChallanKit {
  _id: string;
  name: string;
  description: string;
  totalQty: number;
  distribution: number;
  isModule: boolean;
  priority: number;
  targetCourse: string[];
  targetBatch: string[];
  medium: string;
  moduleSubject: string;
  kitType: string;
  distributionEnabled: boolean;
  bg_color: string;
  subkits: SubKit[];
  createdAt: string;
  updatedAt: string;
}

interface SubKit {
  _id: string;
  name: string;
}

interface Challan {
  _id: string;
  kit: ChallanKit;
  subkit: SubKit | null;
  dateTimeIST: string;
  date: string;
  quantity: number;
  challanNumber: string;
  publishingPress: string;
  image: ChallanImage;
  createdAt: string;
  updatedAt: string;
}

interface ChallanResponse {
  challans: Challan[];
  page: number;
  limit: number;
  totalChallans: number;
  totalPages: number;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const today = new Date().toISOString().split("T")[0];

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ─── FieldLabel ─────────────────────────────────────────────────────────────

function FieldLabel({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-d mb-1.5">
      <span className="text-brand-n">{icon}</span>
      {children}
    </label>
  );
}

// ─── AddChallanModal ─────────────────────────────────────────────────────────

interface AddChallanModalProps {
  kit: KitItem;
  selectedSubkit: SubKit | null;
  onClose: () => void;
  onSuccess: () => void;
}

function AddChallanModal({ kit, selectedSubkit, onClose, onSuccess }: AddChallanModalProps) {
  const hasSubkits = kit.subkits && kit.subkits.length > 0;

  // subkit is pre-selected from parent; no need to pick inside modal
  const selectedSubkitId = selectedSubkit?._id ?? "";
  const [quantity, setQuantity] = useState<string>("");
  const [date, setDate] = useState<string>(today);
  const [challanNumber, setChallanNumber] = useState<string>("");
  const [publishingPress, setPublishingPress] = useState<string>("-");
  const [imageData, setImageData] = useState<ChallanImage>({
    public_id: "",
    url: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleUploadImage = async (): Promise<ChallanImage> => {
    if (!imageFile) return { public_id: "", url: "" };
    setUploading(true);
    try {
      const result = await uploadStudentImageFile(imageFile);
      const img = {
        public_id: result?.public_id ?? result?.data?.public_id ?? "",
        url: result?.url ?? result?.data?.url ?? result?.secure_url ?? "",
      };
      setImageData(img);
      return img;
    } catch {
      toast.error("Image upload failed");
      return { public_id: "", url: "" };
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!quantity || isNaN(Number(quantity)) || Number(quantity) <= 0) {
      toast.error("Enter a valid quantity");
      return;
    }
    if (!challanNumber.trim()) {
      toast.error("Enter challan number");
      return;
    }
    if (!date) {
      toast.error("Select a date");
      return;
    }
    // If kit has subkits, a subkit must have been provided by parent
    if (hasSubkits && !selectedSubkitId) {
      toast.error("No subkit selected");
      return;
    }

    try {
      setSubmitting(true);
      let img = imageData;
      if (imageFile && !imageData.url) {
        img = await handleUploadImage();
      }

      await createChallan({
        id: kit._id,
        quantity: Number(quantity),
        date,
        challanNumber: challanNumber.trim(),
        publishingPress: publishingPress.trim() || "-",
        image: img,
        onlyParent: !hasSubkits,
        sub_id: hasSubkits ? selectedSubkitId : "",
      });

      toast.success("Challan added successfully");
      onSuccess();
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to add challan");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl border border-brand-n/20 w-full max-w-lg mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-brand-n/10 bg-brand-n/5">
          <div className="flex items-center gap-2">
            <PackagePlus size={16} className="text-brand-n" />
            <span className="text-sm font-semibold text-brand-d">
              Add Challan
            </span>
            <span className="text-xs text-brand-n/60 font-medium px-2 py-0.5 rounded bg-brand-n/10 border border-brand-n/20">
              {kit.name}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-brand-n/10 text-gray-400 hover:text-brand-d transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Show selected subkit as read-only badge if applicable */}
          {hasSubkits && selectedSubkit && (
            <div>
              <FieldLabel icon={<Package size={12} />}>Subkit</FieldLabel>
              <div className="h-8 flex items-center px-3 rounded border border-brand-n/20 bg-brand-n/5">
                <span className="text-xs font-semibold text-brand-d">{selectedSubkit.name}</span>
              </div>
            </div>
          )}

          {/* Row: Date & Quantity */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel icon={<CalendarDays size={12} />}>Date</FieldLabel>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<Tag size={12} />}>Quantity</FieldLabel>
              <Input
                type="number"
                min={1}
                placeholder="Enter quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
              />
            </div>
          </div>

          {/* Challan Number */}
          <div>
            <FieldLabel icon={<FileText size={12} />}>Challan Number</FieldLabel>
            <Input
              type="text"
              placeholder="e.g. chn001"
              value={challanNumber}
              onChange={(e) => setChallanNumber(e.target.value)}
              className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
            />
          </div>

          {/* Publishing Press */}
          <div>
            <FieldLabel icon={<FileText size={12} />}>Publishing Press</FieldLabel>
            <Input
              type="text"
              placeholder="Enter publishing press (or leave '-')"
              value={publishingPress}
              onChange={(e) => setPublishingPress(e.target.value)}
              className="h-8 text-xs border-brand-n/30 focus:border-brand-n"
            />
          </div>

          {/* Image Upload */}
          <div>
            <FieldLabel icon={<ImageIcon size={12} />}>
              Challan Image (optional)
            </FieldLabel>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-1.5 h-8 px-3 text-xs rounded border border-brand-n/30 text-brand-n hover:bg-brand-n/5 transition-colors"
              >
                <ImageIcon size={12} />
                {imagePreview ? "Change Image" : "Upload Image"}
              </button>
              {imagePreview && (
                <div className="relative w-10 h-10 rounded border border-brand-n/20 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreview}
                    alt="preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              {imageFile && !imageData.url && (
                <button
                  type="button"
                  onClick={handleUploadImage}
                  disabled={uploading}
                  className="flex items-center gap-1.5 h-8 px-3 text-xs rounded border border-brand-n/30 text-brand-n hover:bg-brand-n/5 transition-colors"
                >
                  {uploading ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : null}
                  {uploading ? "Uploading..." : "Save Image"}
                </button>
              )}
              {imageData.url && (
                <span className="text-xs text-green-600 font-medium">
                  ✓ Uploaded
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-brand-n/10">
          <Button
            size="sm"
            variant="outline"
            onClick={onClose}
            className="h-8 text-xs border-brand-n/30 text-brand-n hover:bg-brand-n/5"
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={submitting || uploading}
            className="h-8 text-xs bg-brand-n text-white hover:bg-brand-d"
          >
            {submitting ? (
              <Loader2 size={12} className="mr-1.5 animate-spin" />
            ) : (
              <Plus size={12} className="mr-1.5" />
            )}
            {submitting ? "Adding..." : "Add Challan"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── KitSelector ─────────────────────────────────────────────────────────────

interface KitSelectorProps {
  kits: KitItem[];
  selectedKit: KitItem | null;
  onSelect: (kit: KitItem) => void;
}

function KitSelector({ kits, selectedKit, onSelect }: KitSelectorProps) {
  const [selectedType, setSelectedType] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");

  // Kits matching the selected type
  const filteredByType = selectedType
    ? kits.filter((k) => k.kitType === selectedType)
    : [];

  // Unique subjects present in the filtered kits
  const availableSubjects: string[] = selectedType
    ? [...new Set(filteredByType.map((k) => k.moduleSubject ?? "na"))]
    : [];

  // Auto-select subject when only one exists for the selected type
  const effectiveSubject =
    selectedSubject || (availableSubjects.length === 1 ? availableSubjects[0] : "");

  // Kits after subject filter (if a subject is active)
  const filteredBySubject = effectiveSubject
    ? filteredByType.filter((k) => (k.moduleSubject ?? "na") === effectiveSubject)
    : filteredByType;

  // Display label for a subject value
  const subjectLabel = (s: string) =>
    s === "na" || s === "" ? "N/A (General)" : s.toUpperCase();

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    setSelectedSubject("");
    onSelect(null as any);
  };

  const handleSubjectChange = (subject: string) => {
    setSelectedSubject(subject);
    onSelect(null as any);
  };

  return (
    <div className="bg-white border border-brand-n/20 rounded-lg p-4 space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Filter size={14} className="text-brand-n" />
        <span className="text-sm font-semibold text-brand-d">Select Kit</span>
      </div>

      {/* Step 1: Kit Type */}
      <div>
        <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-2">
          Step 1 — Kit Type
        </p>
        <div className="flex flex-wrap gap-2">
          {KIT_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => handleTypeChange(type)}
              className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${
                selectedType === type
                  ? "bg-brand-n text-white border-brand-n"
                  : "bg-white border-brand-n/30 text-brand-d hover:bg-brand-n/5 hover:border-brand-n/60"
              }`}
            >
              {type.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Step 2: Subject — shown only when multiple subjects exist */}
      {selectedType && filteredByType.length > 0 && availableSubjects.length > 1 && (
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-2">
            Step 2 — Subject
          </p>
          <div className="flex flex-wrap gap-2">
            {availableSubjects.map((subject) => (
              <button
                key={subject}
                onClick={() => handleSubjectChange(subject)}
                className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${
                  effectiveSubject === subject
                    ? "bg-brand-n text-white border-brand-n"
                    : "bg-white border-brand-n/30 text-brand-d hover:bg-brand-n/5 hover:border-brand-n/60"
                }`}
              >
                {subjectLabel(subject)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Auto-selected subject indicator when only one subject exists */}
      {selectedType && filteredByType.length > 0 && availableSubjects.length === 1 && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-brand-n/50 uppercase tracking-wider font-bold">
            Subject:
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-brand-n/10 border border-brand-n/20 text-brand-n font-medium">
            {subjectLabel(availableSubjects[0])}
          </span>
        </div>
      )}

      {selectedType && filteredByType.length === 0 && (
        <p className="text-xs text-gray-400">
          No kits found for type <strong>{selectedType}</strong>.
        </p>
      )}

      {/* Step 3: Kit selection — shown once a type is selected and subject is resolved */}
      {selectedType && (effectiveSubject || availableSubjects.length === 0) && filteredBySubject.length > 0 && (
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-2">
            {availableSubjects.length > 1 ? "Step 3 — Select Kit" : "Step 2 — Select Kit"}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredBySubject.map((kit) => {
              const isSelected = selectedKit?._id === kit._id;
              return (
                <button
                  key={kit._id}
                  onClick={() => onSelect(kit)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? "bg-brand-n/10 border-brand-n text-brand-d"
                      : "bg-white border-brand-n/20 text-brand-d hover:bg-brand-n/5 hover:border-brand-n/40"
                  }`}
                >
                  <p className="text-xs font-semibold truncate">{kit.name}</p>
                  <p className="text-[10px] text-brand-n/60 mt-0.5 truncate">
                    {kit.description || "—"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 border border-brand-n/20 text-brand-n font-medium">
                      {kit.kitType?.toUpperCase()}
                    </span>
                    {kit.subkits && kit.subkits.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 font-medium">
                        {kit.subkits.length} subkit
                        {kit.subkits.length !== 1 ? "s" : ""}
                      </span>
                    )}
                    {(!kit.subkits || kit.subkits.length === 0) && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-50 border border-green-200 text-green-700 font-medium">
                        Main Only
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {selectedType && effectiveSubject && filteredBySubject.length === 0 && (
        <p className="text-xs text-gray-400">
          No kits found for type <strong>{selectedType}</strong> and subject{" "}
          <strong>{subjectLabel(effectiveSubject)}</strong>.
        </p>
      )}
    </div>
  );
}

// ─── ChallanList ─────────────────────────────────────────────────────────────

interface ChallanListProps {
  kitId: string;
  startDate: string;
  endDate: string;
  onlyKit: boolean;
  subid: string;
  refreshSignal: number;
}

function ChallanList({
  kitId,
  startDate,
  endDate,
  onlyKit,
  subid,
  refreshSignal,
}: ChallanListProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ChallanResponse | null>(null);
  const [page, setPage] = useState(1);
  const LIMIT = 25;

  const fetchData = useCallback(
    async (pg = 1) => {
      if (!kitId) return;
      try {
        setLoading(true);
        const res = await fetchChallanData({
          id: kitId,
          startDate,
          endDate,
          page: pg,
          limit: LIMIT,
          onlyKit,
          subid,
        });
        setData(res.data);
        setPage(pg);
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ?? "Failed to fetch challans"
        );
      } finally {
        setLoading(false);
      }
    },
    [kitId, startDate, endDate, onlyKit, subid]
  );

  useEffect(() => {
    setPage(1);
    fetchData(1);
  }, [fetchData, refreshSignal]);

  if (!kitId) return null;

  return (
    <div className="bg-white border border-brand-n/20 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-brand-n/10 bg-brand-n/5">
        <div className="flex items-center gap-2">
          <MdReceipt size={15} className="text-brand-n" />
          <span className="text-sm font-semibold text-brand-d">Challans</span>
          {data && (
            <span className="text-xs text-brand-n/60">
              ({data.totalChallans} records)
            </span>
          )}
        </div>
        <button
          onClick={() => fetchData(page)}
          disabled={loading}
          className="flex items-center gap-1.5 h-7 px-2.5 text-xs rounded border border-brand-n/20 text-brand-n hover:bg-brand-n/5 transition-colors"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-10 gap-2">
          <Loader2 size={18} className="animate-spin text-brand-n" />
          <span className="text-sm text-brand-n">Loading...</span>
        </div>
      )}

      {/* Table */}
      {!loading && data && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-brand-n/5 border-b border-brand-n/10">
                  <th className="text-left px-3 py-2 font-semibold text-gray-400 whitespace-nowrap">
                    #
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Challan No.
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Kit
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Subkit
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Qty
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Date
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Press
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Image
                  </th>
                  <th className="text-left px-3 py-2 font-semibold text-brand-n/70 whitespace-nowrap">
                    Created At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {data.challans.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-gray-400"
                    >
                      No challans found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  data.challans.map((challan, idx) => (
                    <tr
                      key={challan._id}
                      className="hover:bg-brand-n/5 transition-colors"
                    >
                      <td className="px-3 py-2 text-brand-n/40">
                        {(page - 1) * LIMIT + idx + 1}
                      </td>
                      <td className="px-3 py-2 font-semibold text-brand-d whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-brand-n/5 border border-brand-n/20 text-brand-n font-mono text-[10px]">
                          {challan.challanNumber}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-brand-d whitespace-nowrap">
                        {challan.kit?.name ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-brand-n/60 whitespace-nowrap">
                        {challan.subkit?.name ?? (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-brand-d">
                        {challan.quantity}
                      </td>
                      <td className="px-3 py-2 text-brand-n/70 whitespace-nowrap">
                        {fmtDate(challan.date)}
                      </td>
                      <td className="px-3 py-2 text-brand-n/60 whitespace-nowrap">
                        {challan.publishingPress || "—"}
                      </td>
                      <td className="px-3 py-2">
                        {challan.image?.url ? (
                          <a
                            href={challan.image.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-brand-n underline text-[10px]"
                          >
                            <ImageIcon size={11} />
                            View
                          </a>
                        ) : (
                          <span className="text-gray-300 text-[10px]">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-brand-n/40 whitespace-nowrap">
                        {new Date(challan.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-brand-n/10">
              <span className="text-xs text-brand-n/60">
                Showing{" "}
                {Math.min((page - 1) * LIMIT + 1, data.totalChallans)}–
                {Math.min(page * LIMIT, data.totalChallans)} of{" "}
                {data.totalChallans}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1 || loading}
                  onClick={() => fetchData(page - 1)}
                  className="h-7 w-7 p-0 border-brand-n/20 text-brand-n/60"
                >
                  <ChevronLeft size={14} />
                </Button>
                {Array.from({ length: data.totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === data.totalPages ||
                      Math.abs(p - page) <= 1
                  )
                  .reduce<(number | "...")[]>((acc, p, i, arr) => {
                    if (i > 0 && p - (arr[i - 1] as number) > 1)
                      acc.push("...");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, i) =>
                    p === "..." ? (
                      <span
                        key={`e-${i}`}
                        className="text-xs text-gray-400 px-1"
                      >
                        …
                      </span>
                    ) : (
                      <Button
                        key={p}
                        size="sm"
                        variant={p === page ? "default" : "outline"}
                        onClick={() => fetchData(p as number)}
                        disabled={loading}
                        className={`h-7 w-7 p-0 text-xs ${
                          p === page
                            ? "bg-brand-n text-white border-brand-n"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        {p}
                      </Button>
                    )
                  )}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= data.totalPages || loading}
                  onClick={() => fetchData(page + 1)}
                  className="h-7 w-7 p-0 border-brand-n/20 text-brand-n/60"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !data && (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
          <MdReceipt size={32} className="text-brand-n/20" />
          <p className="text-sm font-semibold text-brand-d">
            No data loaded yet
          </p>
          <p className="text-xs text-brand-n/60">
            Select a kit and date range above to view challans.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Main Challan Component ──────────────────────────────────────────────────

const Challan = () => {
  const [allKits, setAllKits] = useState<KitItem[]>([]);
  const [kitsLoading, setKitsLoading] = useState(true);

  const [selectedKit, setSelectedKit] = useState<KitItem | null>(null);
  const [selectedSubkit, setSelectedSubkit] = useState<SubKit | null>(null);
  const [startDate, setStartDate] = useState<string>(today);
  const [endDate, setEndDate] = useState<string>(today);

  const [showModal, setShowModal] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // Fetch all kits on mount
  useEffect(() => {
    (async () => {
      try {
        setKitsLoading(true);
        const kits = await getAllKits();
        setAllKits(kits ?? []);
      } catch {
        toast.error("Failed to load kits");
      } finally {
        setKitsLoading(false);
      }
    })();
  }, []);

  const hasSubkits = Boolean(
    selectedKit?.subkits && selectedKit.subkits.length > 0
  );

  // When a subkit is selected → ready to fetch & add
  // When kit has no subkits → always ready
  const isReady = selectedKit && (!hasSubkits || selectedSubkit !== null);

  const handleKitSelect = (kit: KitItem) => {
    setSelectedKit(kit);
    setSelectedSubkit(null); // reset subkit on kit change
  };

  const handleChallanSuccess = () => {
    setShowModal(false);
    setRefreshSignal((prev) => prev + 1);
  };

  return (
    <div className="space-y-3">
      {/* ── Header Bar ── */}
      <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <MdReceipt size={16} className="text-brand-n" />
            <span className="text-sm font-semibold text-brand-d">
              Challan Management
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Date range */}
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-0.5">
                <label className="text-[10px] font-semibold text-gray-400 flex items-center gap-1">
                  <CalendarDays size={9} /> Start
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 text-xs border-brand-n/30 focus:border-brand-n w-36"
                />
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-[10px] font-semibold text-gray-400 flex items-center gap-1">
                  <CalendarDays size={9} /> End
                </label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 text-xs border-brand-n/30 focus:border-brand-n w-36"
                />
              </div>
            </div>

            {/* Add challan button — only when ready (kit picked + subkit picked if needed) */}
            {isReady && (
              <Button
                size="sm"
                onClick={() => setShowModal(true)}
                className="h-8 text-xs bg-brand-n text-white hover:bg-brand-d self-end"
              >
                <Plus size={13} className="mr-1.5" />
                Add Challan
              </Button>
            )}
          </div>
        </div>

        {/* Selected kit badge */}
        {selectedKit && (
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className="text-xs text-gray-400">Selected:</span>
            <span className="text-xs font-semibold text-brand-d px-2 py-0.5 rounded bg-brand-n/10 border border-brand-n/20">
              {selectedKit.name}
            </span>
            {selectedSubkit && (
              <span className="text-xs font-semibold text-amber-800 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                › {selectedSubkit.name}
              </span>
            )}
            <span className="text-xs text-brand-n/50 px-2 py-0.5 rounded bg-brand-n/5 border border-brand-n/10">
              {selectedKit.kitType?.toUpperCase()} ·{" "}
              {selectedKit.moduleSubject?.toUpperCase()}
            </span>
            {hasSubkits && !selectedSubkit && (
              <span className="text-xs text-amber-700 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                Select a subkit below ↓
              </span>
            )}
            {!hasSubkits && (
              <span className="text-xs text-green-700 px-2 py-0.5 rounded bg-green-50 border border-green-200">
                Main Kit Only
              </span>
            )}
            <button
              onClick={() => { setSelectedKit(null); setSelectedSubkit(null); }}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              <X size={13} />
            </button>
          </div>
        )}
      </div>

      {/* ── Kit Selector ── */}
      {kitsLoading ? (
        <div className="bg-white border border-brand-n/20 rounded-lg flex items-center justify-center py-10 gap-2">
          <Loader2 size={18} className="animate-spin text-brand-n" />
          <span className="text-sm text-brand-n">Loading kits...</span>
        </div>
      ) : (
        <KitSelector
          kits={allKits}
          selectedKit={selectedKit}
          onSelect={handleKitSelect}
        />
      )}

      {/* ── Subkit Picker (shown only when selected kit has subkits) ── */}
      {selectedKit && hasSubkits && (
        <div className="bg-white border border-brand-n/20 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Package size={14} className="text-brand-n" />
            <span className="text-sm font-semibold text-brand-d">Select Subkit</span>
            <span className="text-xs text-brand-n/50">— {selectedKit.name}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedKit.subkits?.map((sub) => {
              const isActive = selectedSubkit?._id === sub._id;
              return (
                <button
                  key={sub._id}
                  onClick={() => setSelectedSubkit(isActive ? null : (sub as SubKit))}
                  className={`px-3 py-1.5 rounded border text-xs font-medium transition-colors ${
                    isActive
                      ? "bg-brand-n text-white border-brand-n"
                      : "bg-white border-brand-n/30 text-brand-d hover:bg-brand-n/5 hover:border-brand-n/60"
                  }`}
                >
                  {sub.name}
                  {sub.totalQty !== undefined && (
                    <span className={`ml-1.5 text-[10px] font-normal ${
                      isActive ? "text-white/70" : "text-brand-n/50"
                    }`}>
                      ({sub.totalQty})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {!selectedSubkit && (
            <p className="mt-2 text-[11px] text-amber-600">
              Pick a subkit above to view its challans and add new ones.
            </p>
          )}
        </div>
      )}

      {/* ── Challan List — only when ready ── */}
      {selectedKit && isReady && (
        <ChallanList
          kitId={selectedKit._id}
          startDate={startDate}
          endDate={endDate}
          onlyKit={!hasSubkits}
          subid={selectedSubkit?._id ?? ""}
          refreshSignal={refreshSignal}
        />
      )}

      {!selectedKit && !kitsLoading && (
        <div className="bg-white border border-brand-n/20 rounded-lg px-4 py-14 flex flex-col items-center gap-3 text-center">
          <MdReceipt size={36} className="text-brand-n/20" />
          <p className="text-sm font-semibold text-brand-d">
            No kit selected
          </p>
          <p className="text-xs text-brand-n/60">
            Use the selector above to choose a kit type, subject, and then a
            specific kit.
          </p>
        </div>
      )}

      {/* ── Add Challan Modal ── */}
      {showModal && selectedKit && (
        <AddChallanModal
          kit={selectedKit}
          selectedSubkit={selectedSubkit}
          onClose={() => setShowModal(false)}
          onSuccess={handleChallanSuccess}
        />
      )}
    </div>
  );
};

export default Challan;
