"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { sendNotificationByCourseBatch } from "@/server/notification";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";

interface SendNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const COURSE_BATCH_MAP: Record<string, string[]> = {
  nurture: ["MNP-1"],
  enthuse: ["MEP-1", "MEP-2", "MEP-3"],
  achiever: [
    "MAZA-1",
    "MAZA-2",
    "MAZA-3",
    "MAZA-4",
    "MAZA-5",
    "MAZA-6",
    "MAZA-7",
    "MAZA-8",
    "MAZA-9",
  ],
  "cw-nts": ["NTS 2025 P-1", "NTS 2025 P-2"],
};

const SendNotificationModal: React.FC<SendNotificationModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [sessionYears, setSessionYears] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingSession, setFetchingSession] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    sessionYear: "",
    course: "",
    batch: "",
    title: "",
    body: "",
  });

  const [availableBatches, setAvailableBatches] = useState<string[]>([]);

  // Fetch session years on mount
  useEffect(() => {
    if (isOpen) {
      fetchSessionYears();
    }
  }, [isOpen]);

  // Update available batches when course changes
  useEffect(() => {
    if (formData.course) {
      setAvailableBatches(COURSE_BATCH_MAP[formData.course] || []);
      setFormData((prev) => ({ ...prev, batch: "" }));
    } else {
      setAvailableBatches([]);
    }
  }, [formData.course]);

  const fetchSessionYears = async () => {
    setFetchingSession(true);
    try {
      const response = await fetchAllSessionsAndCurrentSession();
      if (response.success && response.data) {
        // Extract ALL_SESSIONS from the response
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
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (
      !formData.sessionYear ||
      !formData.course ||
      !formData.batch ||
      !formData.title ||
      !formData.body
    ) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      // Convert batch to lowercase for API
      const payload = {
        sessionYear: formData.sessionYear,
        course: formData.course,
        batch: formData.batch.toLowerCase().replace(/\s+/g, ""),
        title: formData.title,
        body: formData.body,
      };

      const response = await sendNotificationByCourseBatch(payload);

      if (response.success) {
        toast.success("Notification sent successfully!");
        handleClose();
        onSuccess();
      } else {
        toast.error(response.message || "Failed to send notification");
      }
    } catch (error: any) {
      console.error("Error sending notification:", error);
      toast.error(
        error?.response?.data?.message || "Failed to send notification",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      sessionYear: "",
      course: "",
      batch: "",
      title: "",
      body: "",
    });
    setAvailableBatches([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-brand-n px-6 py-4 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">
              Send Push Notification
            </h2>
            <button
              onClick={handleClose}
              className="text-white hover:bg-white/20 rounded-full p-2 transition-all"
              disabled={loading}
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Session Year */}
          <div>
            <label
              htmlFor="sessionYear"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Session Year <span className="text-red-500">*</span>
            </label>
            {fetchingSession ? (
              <div className="text-sm text-gray-500">Loading sessions...</div>
            ) : (
              <select
                id="sessionYear"
                name="sessionYear"
                value={formData.sessionYear}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
              >
                <option value="">Select Session Year</option>
                {sessionYears.map((session) => (
                  <option key={session._id} value={session.sessionYear}>
                    {session.sessionYear}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Course */}
          <div>
            <label
              htmlFor="course"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Course <span className="text-red-500">*</span>
            </label>
            <select
              id="course"
              name="course"
              value={formData.course}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
            >
              <option value="">Select Course</option>
              {Object.keys(COURSE_BATCH_MAP).map((course) => (
                <option key={course} value={course}>
                  {course.charAt(0).toUpperCase() + course.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Batch */}
          <div>
            <label
              htmlFor="batch"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Batch <span className="text-red-500">*</span>
            </label>
            <select
              id="batch"
              name="batch"
              value={formData.batch}
              onChange={handleInputChange}
              required
              disabled={!formData.course}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {formData.course ? "Select Batch" : "Select Course First"}
              </option>
              {availableBatches.map((batch) => (
                <option key={batch} value={batch}>
                  {batch}
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Notification Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="Enter notification title"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Body */}
          <div>
            <label
              htmlFor="body"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Notification Message <span className="text-red-500">*</span>
            </label>
            <textarea
              id="body"
              name="body"
              value={formData.body}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="Enter notification message"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 focus:ring-4 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-brand-n text-white font-semibold rounded-lg hover:from-blue-700 hover:to-blue-800 focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="animate-spin h-5 w-5 mr-2"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Sending...
                </span>
              ) : (
                "Send Notification"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SendNotificationModal;
