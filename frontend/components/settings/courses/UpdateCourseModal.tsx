"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { updateCourse } from "@/server/courses";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import { Course } from "@/types/Course";
import { Session } from "@/types/SessionDetails";
import { Button } from "@/components/ui/button";
import { X, Loader2 } from "lucide-react";
import BatchSelector from "./BatchSelector";

interface UpdateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  course: Course;
}

const UpdateCourseModal: React.FC<UpdateCourseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  course,
}) => {
  const [sessionYears, setSessionYears] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingSession, setFetchingSession] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: course.name || "",
    description: course.description || "",
    enrollmentYear:
      typeof course.enrollmentYear === "object" &&
      course.enrollmentYear !== null
        ? course.enrollmentYear._id || ""
        : course.enrollmentYear || "",
    rollNoStart: course.rollNoStart || 100000,
    medium: course.medium || "english",
    isMediumSpecific: course.isMediumSpecific ?? true,
    boardSpecific: course.boardSpecific ?? true,
  });

  // Initialize batch IDs from course
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>(() => {
    if (!course.batches) return [];
    return course.batches
      .map((batch) => (typeof batch === "string" ? batch : batch._id || ""))
      .filter(Boolean);
  });

  // Fetch session years on mount
  useEffect(() => {
    if (isOpen) {
      fetchSessionYears();
    }
  }, [isOpen]);

  const fetchSessionYears = async () => {
    setFetchingSession(true);
    try {
      const response = await fetchAllSessionsAndCurrentSession();
      if (response.success && response.data) {
        setSessionYears(response.data.ALL_SESSIONS || []);
      }
    } catch (error: any) {
      console.error("Error fetching session years:", error);
      toast.error("Failed to fetch session years");
    } finally {
      setFetchingSession(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (type === "number") {
      setFormData((prev) => ({ ...prev, [name]: Number(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name || formData.name.trim().length < 2) {
      toast.error("Course name must be at least 2 characters");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        enrollmentYear: formData.enrollmentYear || null,
        batches: selectedBatchIds,
      };

      const response = await updateCourse(course._id!, payload);
      toast.success(response.message || "Course updated successfully!");
      onSuccess();
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        "Failed to update course. Please try again.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-[#139bab] to-[#0d7a87] p-6 rounded-t-2xl">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold text-white">Update Course</h2>
            <button
              onClick={onClose}
              className="h-8 w-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Course Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Course Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="e.g., NEET Foundation"
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Brief description of the course..."
              rows={3}
              maxLength={500}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.description.length}/500 characters
            </p>
          </div>

          {/* Enrollment Year */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Enrollment Year
            </label>
            <select
              name="enrollmentYear"
              value={formData.enrollmentYear}
              onChange={handleInputChange}
              disabled={fetchingSession}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
            >
              <option value="">Select Enrollment Year (Optional)</option>
              {sessionYears.map((session) => (
                <option key={session._id} value={session._id}>
                  {session.sessionYear}
                </option>
              ))}
            </select>
          </div>

          {/* Roll Number Start */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Roll Number Start
            </label>
            <input
              type="number"
              name="rollNoStart"
              value={formData.rollNoStart}
              onChange={handleInputChange}
              min={0}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
            />
          </div>

          {/* Medium */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Medium
            </label>
            <select
              name="medium"
              value={formData.medium}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
            >
              <option value="english">English</option>
              <option value="hindi">Hindi</option>
              <option value="english + hindi">English + Hindi</option>
            </select>
          </div>

          {/* Batch Management */}
          <div className="p-4 rounded-xl border-2 border-[#139bab]/20">
            <BatchSelector
              selectedBatchIds={selectedBatchIds}
              onBatchesChange={setSelectedBatchIds}
            />
          </div>

          {/* Checkboxes */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-[#139bab]/20">
              <input
                type="checkbox"
                id="isMediumSpecific"
                name="isMediumSpecific"
                checked={formData.isMediumSpecific}
                onChange={handleInputChange}
                className="h-5 w-5 rounded border-gray-300 text-[#139bab] focus:ring-[#139bab]"
              />
              <label
                htmlFor="isMediumSpecific"
                className="text-sm font-medium text-gray-700 cursor-pointer"
              >
                Medium Specific
              </label>
            </div>

            <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-[#139bab]/20">
              <input
                type="checkbox"
                id="boardSpecific"
                name="boardSpecific"
                checked={formData.boardSpecific}
                onChange={handleInputChange}
                className="h-5 w-5 rounded border-gray-300 text-[#139bab] focus:ring-[#139bab]"
              />
              <label
                htmlFor="boardSpecific"
                className="text-sm font-medium text-gray-700 cursor-pointer"
              >
                Board Specific
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 py-3 rounded-xl border-2 border-gray-300 hover:bg-gray-50"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-brand-n hover:bg-brand-d text-white transition-all duration-300"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Course"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateCourseModal;
