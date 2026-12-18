"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { updatePhase } from "@/server/phases";
import { getAllCourses } from "@/server/courses";
import { getAllBatches } from "@/server/server";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import { Phase } from "@/types/Phase";
import { Course } from "@/types/Course";
import { Batch } from "@/types/Batch";
import { Session } from "@/types/SessionDetails";
import { Button } from "@/components/ui/button";
import { X, Loader2 } from "lucide-react";

interface UpdatePhaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  phase: Phase;
}

const UpdatePhaseModal: React.FC<UpdatePhaseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  phase,
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [allBatches, setAllBatches] = useState<Batch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<Batch[]>([]);
  const [sessionYears, setSessionYears] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);
  const [fetchingSession, setFetchingSession] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: phase.name || "",
    code: phase.code !== undefined ? String(phase.code) : "",
    course:
      typeof phase.course === "object" && phase.course !== null
        ? phase.course._id || ""
        : phase.course || "",
    isActive: phase.isActive ?? false,
    startDate: phase.startDate || "",
    feeDueDateMaxLimit: phase.feeDueDateMaxLimit || "",
    sessionYear: phase.sessionYear || "",
  });

  // Initialize batch IDs from phase
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>(() => {
    if (!phase.batches) return [];
    return phase.batches
      .map((batch) => (typeof batch === "string" ? batch : batch._id || ""))
      .filter(Boolean);
  });

  // Fetch courses and batches on mount
  useEffect(() => {
    if (isOpen) {
      fetchData();
      fetchSessionYears();
    }
  }, [isOpen]);

  // Filter batches when course changes
  useEffect(() => {
    if (formData.course && allBatches.length > 0) {
      // Filter batches that belong to the selected course
      const courseBatches = allBatches.filter((batch) => {
        // You may need to adjust this logic based on how batches are linked to courses
        return true;
      });
      setFilteredBatches(courseBatches);
    } else {
      setFilteredBatches([]);
    }
  }, [formData.course, allBatches]);

  const fetchData = async () => {
    setFetchingData(true);
    try {
      const [coursesRes, batchesRes] = await Promise.all([
        getAllCourses(),
        getAllBatches(),
      ]);
      setCourses(coursesRes);
      setAllBatches(batchesRes.batches || batchesRes || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setFetchingData(false);
    }
  };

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
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;

    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleBatchToggle = (batchId: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(batchId)
        ? prev.filter((id) => id !== batchId)
        : [...prev, batchId],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name || formData.name.trim().length < 2) {
      toast.error("Phase name must be at least 2 characters");
      return;
    }

    if (!formData.course) {
      toast.error("Please select a course");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        code: formData.code ? Number(formData.code) : undefined,
        course: formData.course,
        batches: selectedBatchIds,
        isActive: formData.isActive,
        startDate: formData.startDate || undefined,
        feeDueDateMaxLimit: formData.feeDueDateMaxLimit || undefined,
        sessionYear: formData.sessionYear || undefined,
      };

      const response = await updatePhase(phase._id!, payload);
      toast.success(response.message || "Phase updated successfully!");
      onSuccess();
    } catch (error: any) {
      const errorMsg =
        error?.response?.data?.message ||
        "Failed to update phase. Please try again.";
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
            <h2 className="text-2xl font-bold text-white">Update Phase</h2>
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
          {/* Phase Name & Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Phase Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g., Foundation Phase"
                className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Code
              </label>
              <input
                type="number"
                name="code"
                value={formData.code}
                onChange={handleInputChange}
                placeholder="e.g., 101"
                className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
              />
            </div>
          </div>

          {/* Session Year */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Session Year
            </label>
            <select
              name="sessionYear"
              value={formData.sessionYear}
              onChange={handleInputChange}
              disabled={fetchingSession}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
            >
              <option value="">Select Session Year</option>
              {sessionYears.map((session) => (
                <option key={session._id} value={session._id}>
                  {session.sessionYear}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date & Fee Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fee Due Date Max Limit
              </label>
              <input
                type="date"
                name="feeDueDateMaxLimit"
                value={formData.feeDueDateMaxLimit}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
              />
            </div>
          </div>

          {/* Course Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Course <span className="text-red-500">*</span>
            </label>
            <select
              name="course"
              value={formData.course}
              onChange={handleInputChange}
              disabled={fetchingData}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#139bab]/20 focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 outline-none transition-all"
              required
            >
              <option value="">Select Course</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.name.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Batch Selection */}
          {formData.course && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Batches (Optional)
              </label>
              <div className="border-2 border-[#139bab]/20 rounded-xl p-4 max-h-48 overflow-y-auto">
                {filteredBatches.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-2">
                    No batches available
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredBatches.map((batch) => (
                      <label
                        key={batch._id}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedBatchIds.includes(batch._id || "")}
                          onChange={() => handleBatchToggle(batch._id || "")}
                          className="h-4 w-4 rounded border-gray-300 text-[#139bab] focus:ring-[#139bab]"
                        />
                        <span className="text-sm font-medium text-gray-700 uppercase">
                          {batch.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          ({batch.medium || "N/A"} - {batch.gender || "N/A"})
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              {selectedBatchIds.length > 0 && (
                <p className="text-xs text-gray-600 mt-2">
                  {selectedBatchIds.length} batch(es) selected
                </p>
              )}
            </div>
          )}

          {/* Active Toggle */}
          <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-[#139bab]/20 bg-blue-50">
            <input
              type="checkbox"
              id="isActive"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
              className="h-5 w-5 rounded border-gray-300 text-[#139bab] focus:ring-[#139bab]"
            />
            <label
              htmlFor="isActive"
              className="text-sm font-medium text-gray-700 cursor-pointer"
            >
              Set as Active Phase
            </label>
          </div>

          {/*  {formData.isActive && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-xl">
              <p className="text-xs text-yellow-800">
                <strong>Note:</strong> Setting this phase as active will
                deactivate all other phases for this course.
              </p>
            </div>
          )}
            */}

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
                "Update Phase"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdatePhaseModal;
