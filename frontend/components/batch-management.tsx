"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, SquarePen, Trash2, RotateCcw } from "lucide-react";
import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css";
import toast from "react-hot-toast";
import {
  getAllBatches,
  createBatch,
  updateBatch,
  deleteBatch,
} from "@/server/server";
import { useSelector } from "react-redux";
import { RootState } from "./redux/store";
import { SendFeeMessageDialog } from "@/components/send-fee-message-dialog";

interface Batch {
  id: string;
  _id?: string;
  name: string;
  capacity: number;
  currentStrength?: number;
  timing: "MORNING" | "EVENING";
  isAdmissionOpen: boolean;
  medium: "ENGLISH" | "HINDI" | "COMBINED";
  gender: "MALE" | "FEMALE" | "COMBINED";
  startDate: string;
  endDate: string;
  feeDueDateMaxLimit: string;
  class?: string;
  priority?: number;
  duration?: number;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
}

type CourseFilter = "all" | "nurture" | "enthuse" | "achiever" | "nts";
type MediumFilter = "all" | "ENGLISH" | "HINDI" | "COMBINED";
type GenderFilter = "all" | "MALE" | "FEMALE" | "COMBINED";
type TimingFilter = "all" | "MORNING" | "EVENING";
type AdmissionFilter = "all" | "open" | "closed";

const getBatchCourse = (
  batchName: string
): Exclude<CourseFilter, "all"> | null => {
  if (!batchName) return null;
  const upper = batchName.trim().toUpperCase();
  if (upper.startsWith("MNP")) return "nurture";
  if (upper.startsWith("MEP")) return "enthuse";
  if (upper.startsWith("MAZ")) return "achiever";
  if (upper.startsWith("CW-NTS") || upper.startsWith("NTS")) return "nts";
  return null;
};

const formatDateForDisplay = (dateString?: string) => {
  if (!dateString) return "-";
  try {
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      if (year >= 1970 && year <= 2100) {
        const day = String(d.getDate()).padStart(2, "0");
        const month = String(d.getMonth() + 1).padStart(2, "0");
        return `${day}/${month}/${year}`;
      }
    }
    const match = dateString.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[3]}/${match[2]}/${match[1]}`;
    }
  } catch {
    // fallback
  }
  return dateString || "-";
};

const toInputDateFormat = (dateString?: string) => {
  if (!dateString) return "";
  try {
    const d = new Date(dateString);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      if (year >= 1970 && year <= 2100) {
        return d.toISOString().split("T")[0];
      }
    }
    const match = dateString.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
  } catch {
    // fallback
  }
  return "";
};

const initialFormData = {
  name: "",
  capacity: "" as string | number,
  timing: "MORNING" as "MORNING" | "EVENING",
  isAdmissionOpen: true,
  medium: "ENGLISH" as "ENGLISH" | "HINDI" | "COMBINED",
  gender: "MALE" as "MALE" | "FEMALE" | "COMBINED",
  startDate: "",
  endDate: "",
  feeDueDateMaxLimit: "",
  priority: "" as string | number,
  class: "",
};

export function BatchManagement() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [courseFilter, setCourseFilter] = useState<CourseFilter>("all");
  const [mediumFilter, setMediumFilter] = useState<MediumFilter>("all");
  const [isAdmissionOpenFilter, setIsAdmissionOpenFilter] =
    useState<AdmissionFilter>("all");
  const [genderFilter, setGenderFilter] = useState<GenderFilter>("all");
  const [timingFilter, setTimingFilter] = useState<TimingFilter>("all");

  // Dialogs
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  // Form states
  const [formData, setFormData] = useState({ ...initialFormData });
  const [editFormData, setEditFormData] = useState({ ...initialFormData });

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  const validate = (
    data: typeof initialFormData,
    setErr: (errs: Record<string, string>) => void
  ) => {
    const newErrors: Record<string, string> = {};
    if (!data.name.trim()) newErrors.name = "Batch name is required";
    if (data.capacity === "" || Number(data.capacity) <= 0) {
      newErrors.capacity = "Valid capacity is required";
    }
    if (!data.startDate) newErrors.startDate = "Start date is required";
    if (!data.endDate) newErrors.endDate = "End date is required";

    setErr(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fetchBatches = async () => {
    try {
      setLoading(true);
      const data = await getAllBatches();
      const batchesArray = Array.isArray(data) ? data : data.batches || [];

      const mappedBatches: Batch[] = batchesArray.map((batch: any) => ({
        id: batch._id || batch.id,
        _id: batch._id,
        name: batch.name || "",
        capacity: batch.capacity ?? 0,
        currentStrength: batch.currentStrength ?? 0,
        timing: (batch.timing === "EVENING" ? "EVENING" : "MORNING") as
          | "MORNING"
          | "EVENING",
        isAdmissionOpen: Boolean(batch.isAdmissionOpen),
        medium: (["ENGLISH", "HINDI", "COMBINED"].includes(batch.medium)
          ? batch.medium
          : "ENGLISH") as "ENGLISH" | "HINDI" | "COMBINED",
        gender: (["MALE", "FEMALE", "COMBINED"].includes(batch.gender)
          ? batch.gender
          : "MALE") as "MALE" | "FEMALE" | "COMBINED",
        startDate: batch.startDate || "",
        endDate: batch.endDate || "",
        feeDueDateMaxLimit: batch.feeDueDateMaxLimit || "",
        class: batch.class !== undefined ? String(batch.class) : "",
        priority: batch.priority ?? 0,
        duration: batch.duration ?? 0,
        createdAt: batch.createdAt,
        updatedAt: batch.updatedAt,
        __v: batch.__v,
      }));

      setBatches(mappedBatches);
    } catch (error) {
      console.error("Failed to fetch batches:", error);
      toast.error("Failed to load batches");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const handleAddBatch = async () => {
    if (!validate(formData, setErrors)) return;

    try {
      const payload: any = {
        name: formData.name.trim(),
        capacity: Number(formData.capacity),
        timing: formData.timing,
        isAdmissionOpen: formData.isAdmissionOpen,
        medium: formData.medium,
        gender: formData.gender,
        startDate: formData.startDate,
        endDate: formData.endDate,
      };

      if (formData.feeDueDateMaxLimit) {
        payload.feeDueDateMaxLimit = formData.feeDueDateMaxLimit;
      }
      if (formData.priority !== "") {
        payload.priority = Number(formData.priority);
      }
      if (formData.class.trim()) {
        payload.class = isNaN(Number(formData.class))
          ? formData.class.trim()
          : Number(formData.class);
      }

      await createBatch(payload);
      toast.success("Batch created successfully!");

      setFormData({ ...initialFormData });
      setErrors({});
      setIsAddDialogOpen(false);
      await fetchBatches();
    } catch (error: any) {
      console.error("Failed to create batch:", error);
      toast.error(error?.response?.data?.message || "Failed to create batch");
    }
  };

  const handleEditClick = (batch: Batch) => {
    setEditingBatch(batch);
    setEditFormData({
      name: batch.name,
      capacity: batch.capacity,
      timing: batch.timing,
      isAdmissionOpen: batch.isAdmissionOpen,
      medium: batch.medium,
      gender: batch.gender,
      startDate: toInputDateFormat(batch.startDate),
      endDate: toInputDateFormat(batch.endDate),
      feeDueDateMaxLimit: toInputDateFormat(batch.feeDueDateMaxLimit),
      priority: batch.priority !== undefined ? batch.priority : "",
      class: batch.class || "",
    });
    setEditErrors({});
    setIsEditDialogOpen(true);
  };

  const handleUpdateBatch = async () => {
    if (!editingBatch) return;
    if (!validate(editFormData, setEditErrors)) return;

    try {
      const payload: any = {
        name: editFormData.name.trim(),
        capacity: Number(editFormData.capacity),
        timing: editFormData.timing,
        isAdmissionOpen: editFormData.isAdmissionOpen,
        medium: editFormData.medium,
        gender: editFormData.gender,
        startDate: editFormData.startDate,
        endDate: editFormData.endDate,
      };

      if (editFormData.feeDueDateMaxLimit) {
        payload.feeDueDateMaxLimit = editFormData.feeDueDateMaxLimit;
      }
      if (editFormData.priority !== "") {
        payload.priority = Number(editFormData.priority);
      }
      if (editFormData.class.trim()) {
        payload.class = isNaN(Number(editFormData.class))
          ? editFormData.class.trim()
          : Number(editFormData.class);
      }

      const batchId = editingBatch._id || editingBatch.id;
      await updateBatch(batchId, payload);
      toast.success("Batch updated successfully!");

      setIsEditDialogOpen(false);
      setEditingBatch(null);
      setEditFormData({ ...initialFormData });
      setEditErrors({});
      await fetchBatches();
    } catch (error: any) {
      console.error("Failed to update batch:", error);
      toast.error(error?.response?.data?.message || "Failed to update batch");
    }
  };

  const handleDelete = (batch: Batch) => {
    confirmAlert({
      title: "Confirm Delete",
      message: `Are you sure you want to delete the batch "${batch.name}"?`,
      buttons: [
        {
          label: "Yes",
          onClick: async () => {
            try {
              const batchId = batch._id || batch.id;
              await deleteBatch(batchId);
              toast.success("Batch deleted successfully!");
              await fetchBatches();
            } catch (error) {
              console.error("Failed to delete batch:", error);
              toast.error("Failed to delete batch");
            }
          },
        },
        {
          label: "No",
          onClick: () => { },
        },
      ],
    });
  };

  const resetFilters = () => {
    setCourseFilter("all");
    setMediumFilter("all");
    setIsAdmissionOpenFilter("all");
    setGenderFilter("all");
    setTimingFilter("all");
  };

  const hasActiveFilters =
    courseFilter !== "all" ||
    mediumFilter !== "all" ||
    isAdmissionOpenFilter !== "all" ||
    genderFilter !== "all" ||
    timingFilter !== "all";

  const filteredBatches = batches.filter((batch) => {
    if (courseFilter !== "all") {
      const course = getBatchCourse(batch.name);
      if (course !== courseFilter) return false;
    }
    if (mediumFilter !== "all" && batch.medium !== mediumFilter) {
      return false;
    }
    if (isAdmissionOpenFilter !== "all") {
      if (isAdmissionOpenFilter === "open" && !batch.isAdmissionOpen) {
        return false;
      }
      if (isAdmissionOpenFilter === "closed" && batch.isAdmissionOpen) {
        return false;
      }
    }
    if (genderFilter !== "all" && batch.gender !== genderFilter) {
      return false;
    }
    if (timingFilter !== "all" && batch.timing !== timingFilter) {
      return false;
    }
    return true;
  });

  const ROLE = useSelector((state: RootState) => state.auth.role);

  const renderFormContent = (
    data: typeof initialFormData,
    setData: React.Dispatch<React.SetStateAction<typeof initialFormData>>,
    formErrors: Record<string, string>,
    idPrefix: string
  ) => (
    <div className="space-y-4 max-h-[75vh] overflow-y-auto px-1">
      {/* Batch Name */}
      <div className="space-y-1">
        <Label htmlFor={`${idPrefix}-name`}>Batch Name *</Label>
        <Input
          id={`${idPrefix}-name`}
          value={data.name}
          onChange={(e) => setData({ ...data, name: e.target.value })}
          placeholder="e.g., mazf-16, mnp-2, CW-NTS p1"
          className={formErrors.name ? "border-red-500" : ""}
        />
        {formErrors.name && (
          <p className="text-red-500 text-xs">{formErrors.name}</p>
        )}
      </div>

      {/* Capacity & Priority */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-capacity`}>Capacity *</Label>
          <Input
            id={`${idPrefix}-capacity`}
            type="number"
            min={1}
            value={data.capacity}
            onChange={(e) => setData({ ...data, capacity: e.target.value })}
            placeholder="e.g., 180"
            className={formErrors.capacity ? "border-red-500" : ""}
          />
          {formErrors.capacity && (
            <p className="text-red-500 text-xs">{formErrors.capacity}</p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-priority`}>Priority</Label>
          <Input
            id={`${idPrefix}-priority`}
            type="number"
            value={data.priority}
            onChange={(e) => setData({ ...data, priority: e.target.value })}
            placeholder="e.g., 100"
          />
        </div>
      </div>

      {/* Start Date & End Date */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-startDate`}>Start Date *</Label>
          <Input
            id={`${idPrefix}-startDate`}
            type="date"
            value={data.startDate}
            onChange={(e) => setData({ ...data, startDate: e.target.value })}
            className={formErrors.startDate ? "border-red-500" : ""}
          />
          {formErrors.startDate && (
            <p className="text-red-500 text-xs">{formErrors.startDate}</p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-endDate`}>End Date *</Label>
          <Input
            id={`${idPrefix}-endDate`}
            type="date"
            value={data.endDate}
            onChange={(e) => setData({ ...data, endDate: e.target.value })}
            className={formErrors.endDate ? "border-red-500" : ""}
          />
          {formErrors.endDate && (
            <p className="text-red-500 text-xs">{formErrors.endDate}</p>
          )}
        </div>
      </div>

      {/* Fee Due Date Max Limit & Class */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-feeDueDateMaxLimit`}>
            Fee Due Date Max Limit
          </Label>
          <Input
            id={`${idPrefix}-feeDueDateMaxLimit`}
            type="date"
            value={data.feeDueDateMaxLimit}
            onChange={(e) =>
              setData({ ...data, feeDueDateMaxLimit: e.target.value })
            }
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-class`}>Class</Label>
          <Input
            id={`${idPrefix}-class`}
            value={data.class}
            onChange={(e) => setData({ ...data, class: e.target.value })}
            placeholder="e.g., 11, 12, 13"
          />
        </div>
      </div>

      {/* Timing & Admission Open */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-timing`}>Timing</Label>
          <select
            id={`${idPrefix}-timing`}
            value={data.timing}
            onChange={(e) =>
              setData({
                ...data,
                timing: e.target.value as "MORNING" | "EVENING",
              })
            }
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
          >
            <option value="MORNING">MORNING</option>
            <option value="EVENING">EVENING</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-isAdmissionOpen`}>Admission Status</Label>
          <select
            id={`${idPrefix}-isAdmissionOpen`}
            value={data.isAdmissionOpen ? "true" : "false"}
            onChange={(e) =>
              setData({
                ...data,
                isAdmissionOpen: e.target.value === "true",
              })
            }
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
          >
            <option value="true">Open</option>
            <option value="false">Closed</option>
          </select>
        </div>
      </div>

      {/* Medium & Gender */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-medium`}>Medium</Label>
          <select
            id={`${idPrefix}-medium`}
            value={data.medium}
            onChange={(e) =>
              setData({
                ...data,
                medium: e.target.value as "ENGLISH" | "HINDI" | "COMBINED",
              })
            }
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
          >
            <option value="ENGLISH">ENGLISH</option>
            <option value="HINDI">HINDI</option>
            <option value="COMBINED">COMBINED</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${idPrefix}-gender`}>Gender</Label>
          <select
            id={`${idPrefix}-gender`}
            value={data.gender}
            onChange={(e) =>
              setData({
                ...data,
                gender: e.target.value as "MALE" | "FEMALE" | "COMBINED",
              })
            }
            className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
          >
            <option value="MALE">MALE</option>
            <option value="FEMALE">FEMALE</option>
            <option value="COMBINED">COMBINED</option>
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Batch Management</h1>
          <p className="text-gray-600">Create, view, and manage student batches</p>
        </div>
        <div className="flex items-center gap-2">
          <SendFeeMessageDialog batches={batches.map((batch) => batch.name)} />
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Create Batch
              </Button>
            </DialogTrigger>
            <DialogContent aria-describedby={undefined} className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Batch</DialogTitle>
              </DialogHeader>
              {renderFormContent(formData, setFormData, errors, "create")}
              <div className="flex justify-end gap-2 mt-4 pt-2 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddDialogOpen(false);
                    setFormData({ ...initialFormData });
                    setErrors({});
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddBatch}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Create Batch
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <CardTitle>Batches List</CardTitle>
            <span className="text-sm text-gray-500">
              Showing {filteredBatches.length} of {batches.length} batches
            </span>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t">
            {/* Filter by Course */}
            <div className="space-y-1">
              <Label htmlFor="filter-course" className="text-xs font-semibold text-gray-600">
                Course
              </Label>
              <select
                id="filter-course"
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value as CourseFilter)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Courses</option>
                <option value="nurture">Nurture (MNP)</option>
                <option value="enthuse">Enthuse (MEP)</option>
                <option value="achiever">Achiever (MAZ)</option>
                <option value="nts">NTS (CW-NTS)</option>
              </select>
            </div>

            {/* Filter by Medium */}
            <div className="space-y-1">
              <Label htmlFor="filter-medium" className="text-xs font-semibold text-gray-600">
                Medium
              </Label>
              <select
                id="filter-medium"
                value={mediumFilter}
                onChange={(e) => setMediumFilter(e.target.value as MediumFilter)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Mediums</option>
                <option value="ENGLISH">English</option>
                <option value="HINDI">Hindi</option>
                <option value="COMBINED">Combined</option>
              </select>
            </div>

            {/* Filter by Admission Status */}
            <div className="space-y-1">
              <Label htmlFor="filter-admission" className="text-xs font-semibold text-gray-600">
                Admission
              </Label>
              <select
                id="filter-admission"
                value={isAdmissionOpenFilter}
                onChange={(e) =>
                  setIsAdmissionOpenFilter(e.target.value as AdmissionFilter)
                }
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {/* Filter by Gender */}
            <div className="space-y-1">
              <Label htmlFor="filter-gender" className="text-xs font-semibold text-gray-600">
                Gender
              </Label>
              <select
                id="filter-gender"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as GenderFilter)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Genders</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="COMBINED">Combined</option>
              </select>
            </div>

            {/* Filter by Timing */}
            <div className="space-y-1">
              <Label htmlFor="filter-timing" className="text-xs font-semibold text-gray-600">
                Timing
              </Label>
              <select
                id="filter-timing"
                value={timingFilter}
                onChange={(e) => setTimingFilter(e.target.value as TimingFilter)}
                className="w-full h-9 rounded-md border border-input bg-background px-2 text-xs"
              >
                <option value="all">All Timings</option>
                <option value="MORNING">Morning</option>
                <option value="EVENING">Evening</option>
              </select>
            </div>

            {/* Reset Filter Button */}
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
                className="w-full h-9 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                Reset
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Batch Name</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead>Admission Open</TableHead>
                  <TableHead>Medium</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>End Date</TableHead>
                  <TableHead>Fee Due Date Max Limit</TableHead>
                  {ROLE === "SUPER_ADMIN" && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={ROLE === "SUPER_ADMIN" ? 10 : 9}
                      className="text-center py-8 text-gray-500"
                    >
                      Loading batches...
                    </TableCell>
                  </TableRow>
                ) : filteredBatches.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={ROLE === "SUPER_ADMIN" ? 10 : 9}
                      className="text-center py-8 text-gray-500"
                    >
                      {batches.length === 0
                        ? "No batches found. Create your first batch!"
                        : "No batches found matching the selected filters."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBatches.map((batch) => (
                    <TableRow key={batch.id} className="hover:bg-gray-50">
                      <TableCell className="font-semibold text-gray-900 whitespace-nowrap">
                        {batch.name?.toUpperCase()}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {batch.capacity}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${batch.timing === "MORNING"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-indigo-100 text-indigo-800"
                            }`}
                        >
                          {batch.timing}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${batch.isAdmissionOpen
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                            }`}
                        >
                          {batch.isAdmissionOpen ? "Open" : "Closed"}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {batch.medium}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          {batch.gender}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-gray-700">
                        {formatDateForDisplay(batch.startDate)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-gray-700">
                        {formatDateForDisplay(batch.endDate)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-gray-700">
                        {formatDateForDisplay(batch.feeDueDateMaxLimit)}
                      </TableCell>
                      {ROLE === "SUPER_ADMIN" && (
                        <TableCell className="whitespace-nowrap">
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleEditClick(batch)}
                              size="sm"
                              variant="outline"
                              className="text-blue-600 hover:text-blue-700 h-8 px-2"
                            >
                              <SquarePen className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              onClick={() => handleDelete(batch)}
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:text-red-700 h-8 px-2"
                            >
                              <Trash2 className="h-3.5 w-3.5 mr-1" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Batch Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent aria-describedby={undefined} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Batch</DialogTitle>
          </DialogHeader>
          {renderFormContent(editFormData, setEditFormData, editErrors, "edit")}
          <div className="flex justify-end gap-2 mt-4 pt-2 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setIsEditDialogOpen(false);
                setEditingBatch(null);
                setEditFormData({ ...initialFormData });
                setEditErrors({});
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdateBatch}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Update Batch
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
