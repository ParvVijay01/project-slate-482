"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar as CalendarIcon, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { addSingleTestReport } from "../../server/server";

interface Subject {
  name: string;
  marks: number;
  totalMarks: number;
}

interface TestReportFormData {
  rollNumber: string;
  name: string;
  subjects: Subject[];
  percentile: string;
  total: string;
  rank: string;
  date: Date;
}

interface TestReportFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (data: TestReportFormData) => Promise<void>;
  batches?: Array<{ _id: string; name: string }>;
  initialData?: any;
  isEditMode?: boolean;
  presetTestName?: string;
  presetDate?: string | Date;
}

const DEFAULT_SUBJECTS = ["physics", "chemistry", "biology"];

const COMMON_SUBJECTS = [
  "physics",
  "chemistry",
  "biology",
  "mathematics",
  "english",
  "general knowledge",
];

const buildDefaultSubjects = (existingSubjects?: any[]): Subject[] => {
  if (existingSubjects && existingSubjects.length > 0) {
    return existingSubjects.map((subject) => ({
      name: subject.name || "",
      marks: subject.marks ?? 0,
      totalMarks: subject.totalMarks ?? 180,
    }));
  }
  return DEFAULT_SUBJECTS.map((name) => ({
    name,
    marks: 0,
    totalMarks: 180,
  }));
};

export function TestReportForm({
  isOpen,
  onClose,
  onSubmit,
  batches = [],
  initialData,
  isEditMode = false,
  presetTestName,
  presetDate,
}: TestReportFormProps) {
  const getInitialFormData = () => {
    if (initialData && isEditMode) {
      return {
        rollNumber: initialData.rollNumber?.toString() || "",
        name: initialData.name || "",
        subjects: buildDefaultSubjects(initialData.subjects),
        percentile: initialData.percentile?.toString() || "",
        total: initialData.total?.toString() || "",
        rank: initialData.rank?.toString() || "",
        date: initialData.date ? new Date(initialData.date) : new Date(),
      };
    }
    return {
      rollNumber: "",
      name: presetTestName || "",
      subjects: buildDefaultSubjects(),
      percentile: "",
      total: "",
      rank: "",
      date: presetDate ? new Date(presetDate) : new Date(),
    };
  };

  const [formData, setFormData] =
    useState<TestReportFormData>(getInitialFormData());

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form data when initialData changes
  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialFormData());
    }
  }, [isOpen, initialData, isEditMode, presetTestName, presetDate]);

  const handleInputChange = (field: keyof TestReportFormData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubjectChange = (
    index: number,
    field: keyof Subject,
    value: any,
  ) => {
    const updatedSubjects = [...formData.subjects];
    updatedSubjects[index] = {
      ...updatedSubjects[index],
      [field]:
        field === "marks" || field === "totalMarks"
          ? Number(value) || 0
          : value,
    };
    setFormData((prev) => ({
      ...prev,
      subjects: updatedSubjects,
    }));

    // Auto-calculate total when marks change
    if (field === "marks") {
      const total = updatedSubjects.reduce(
        (sum, subject) => sum + subject.marks,
        0,
      );
      setFormData((prev) => ({
        ...prev,
        total: total.toString(),
      }));
    }
  };

  const addSubject = () => {
    setFormData((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { name: "", marks: 0, totalMarks: 180 }],
    }));
  };

  const removeSubject = (index: number) => {
    if (formData.subjects.length <= 1) {
      toast.error("At least one subject is required");
      return;
    }

    const updatedSubjects = formData.subjects.filter((_, i) => i !== index);
    const total = updatedSubjects.reduce(
      (sum, subject) => sum + subject.marks,
      0,
    );

    setFormData((prev) => ({
      ...prev,
      subjects: updatedSubjects,
      total: total.toString(),
    }));
  };

  const resetForm = () => {
    setFormData({
      rollNumber: "",
      name: "",
      subjects: buildDefaultSubjects(),
      percentile: "",
      total: "",
      rank: "",
      date: new Date(),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.rollNumber.trim()) {
      toast.error("Roll number is required");
      return;
    }

    if (formData.subjects.length === 0) {
      toast.error("At least one subject is required");
      return;
    }

    const invalidSubject = formData.subjects.find(
      (subject) => !subject.name.trim(),
    );
    if (invalidSubject) {
      toast.error("All subjects must have a name");
      return;
    }

    setIsSubmitting(true);
    try {
      // If we have an onSubmit handler, use it (for both add and edit modes)
      if (onSubmit) {
        await onSubmit(formData);
        resetForm();
        onClose();
        toast.success(
          isEditMode
            ? "Test report updated successfully"
            : "Test report added successfully",
        );
      } else {
        // Fallback: Only create new test report if no onSubmit handler and not in edit mode
        if (!isEditMode) {
          // Transform form data to match the API format
          const apiData = {
            rollNumber: parseInt(formData.rollNumber),
            subjects: formData.subjects
              .filter((subject) => subject.name.trim() !== "")
              .map((subject) => ({
                name: subject.name.toLowerCase().trim(),
                marks: subject.marks,
              })),
            questionMarkings: formData.subjects
              .filter((subject) => subject.name.trim() !== "")
              .map((subject) => ({
                subject: subject.name.toLowerCase().trim(),
                totalMarks: subject.totalMarks,
              })),
            percentile: formData.percentile
              ? parseFloat(formData.percentile)
              : undefined,
            total: formData.total ? parseInt(formData.total) : undefined,
            rank: formData.rank ? parseInt(formData.rank) : undefined,
            date: formData.date.toISOString(),
            name: formData.name.toLowerCase().trim(),
          };

          // console.log("Submitting test report:", apiData);

          // Call the API using the server function
          const response = await addSingleTestReport(apiData);
          // console.log("Test report created successfully:", response.data);

          resetForm();
          onClose();
          toast.success("Test report added successfully");
        }
      }
    } catch (error) {
      console.error("Error submitting test report:", error);
      const errorMessage =
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update test report"
            : "Failed to add test report";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? "Edit Test Report" : "Add Test Report"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="rollNumber">Roll Number *</Label>
              <Input
                id="rollNumber"
                type="number"
                value={formData.rollNumber}
                onChange={(e) =>
                  handleInputChange("rollNumber", e.target.value)
                }
                placeholder="Enter roll number"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">Test Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="e.g., Mock Test 1, NEET Practice Test"
                readOnly={Boolean(presetTestName)}
                disabled={Boolean(presetTestName)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Test Date</Label>
            <div className="flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground">
              <CalendarIcon className="h-4 w-4" />
              {format(formData.date, "PPP")}
            </div>
          </div>

          {/* Subjects Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">Subjects</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSubject}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Subject
              </Button>
            </div>

            <div className="space-y-3">
              {formData.subjects.map((subject, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <Label className="text-sm">Subject Name</Label>
                    <Select
                      value={
                        COMMON_SUBJECTS.includes(subject.name)
                          ? subject.name
                          : subject.name
                            ? "custom"
                            : ""
                      }
                      onValueChange={(value) =>
                        handleSubjectChange(
                          index,
                          "name",
                          value === "custom" ? "" : value,
                        )
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_SUBJECTS.map((subjectName) => (
                          <SelectItem key={subjectName} value={subjectName}>
                            {subjectName.charAt(0).toUpperCase() +
                              subjectName.slice(1)}
                          </SelectItem>
                        ))}
                        <SelectItem value="custom">Custom Subject</SelectItem>
                      </SelectContent>
                    </Select>
                    {!COMMON_SUBJECTS.includes(subject.name) && (
                      <Input
                        className="mt-2"
                        value={subject.name}
                        placeholder="Enter custom subject name"
                        onChange={(e) =>
                          handleSubjectChange(index, "name", e.target.value)
                        }
                      />
                    )}
                  </div>

                  <div className="w-24">
                    <Label className="text-sm">Marks</Label>
                    <Input
                      type="number"
                      // min="0"
                      value={subject.marks}
                      onChange={(e) =>
                        handleSubjectChange(index, "marks", e.target.value)
                      }
                      placeholder="0"
                    />
                  </div>

                  <div className="w-24">
                    <Label className="text-sm">Max Marks</Label>
                    <Input
                      type="number"
                      min="0"
                      value={subject.totalMarks}
                      onChange={(e) =>
                        handleSubjectChange(index, "totalMarks", e.target.value)
                      }
                      placeholder="180"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSubject(index)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="total">Total Marks</Label>
              <Input
                id="total"
                type="number"
                value={formData.total}
                onChange={(e) => handleInputChange("total", e.target.value)}
                placeholder="Auto-calculated"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="percentile">Percentile</Label>
              <Input
                id="percentile"
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.percentile}
                onChange={(e) =>
                  handleInputChange("percentile", e.target.value)
                }
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rank">Rank</Label>
              <Input
                id="rank"
                type="number"
                min="0"
                value={formData.rank}
                onChange={(e) => handleInputChange("rank", e.target.value)}
                placeholder="Enter rank"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                  {isEditMode ? "Updating..." : "Adding..."}
                </>
              ) : isEditMode ? (
                "Update Test Report"
              ) : (
                "Add Test Report"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
