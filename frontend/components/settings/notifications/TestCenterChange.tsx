"use client";

import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  createCenterChangeNotification,
  createNotificationCenter,
} from "@/server/notification";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import { format } from "date-fns";
import { centers } from "@/components/layout/centers";

interface CreateNotificationCenterModalProps {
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

const TestCenterChange: React.FC<CreateNotificationCenterModalProps> = ({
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
    title: "Temporary Center Change –",
    message: "",
    priority: 1,
    dateTimeIST: "",
    current_center: "",
    new_center: "",
    no_of_test: 1,
    sendToPushAlso: false,
    expireAt: "",
  });

  const [availableBatches, setAvailableBatches] = useState<string[]>([]);

  // Fetch session years on mount
  useEffect(() => {
    if (isOpen) {
      fetchSessionYears();
      // Set default dateTimeIST to current date and time
      setFormData((prev) => ({
        ...prev,
        dateTimeIST: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
      }));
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
    if (
      name === "sessionYear" ||
      name === "no_of_test" ||
      name === "new_center" ||
      name === "current_center"
    ) {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        title: `Temporary Center Change Update`,
        message: `Dear Student,

Your center has been changed for the next ${name === "no_of_test" ? value : (formData?.no_of_test ?? 0)} ${formData.no_of_test > 1 ? "tests" : "test.\n"}
Current Center: ${name === "current_center" ? value : (formData?.current_center ?? "")}\n
Revised Center: ${name === "new_center" ? value : (formData?.new_center ?? "")}\n
This change will be applicable for the next ${name === "no_of_test" ? value : (formData?.no_of_test ?? 0)} scheduled test only.\n

Please report to the revised center for the upcoming test.\n

Regards,\n
Team Career Will Neet Division Kota
`,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log(formData);

    // Validation
    if (
      !formData.sessionYear ||
      !formData.course ||
      !formData.batch ||
      !formData.title ||
      !formData.message ||
      !formData.dateTimeIST ||
      !formData.expireAt ||
      !formData.priority ||
      !formData.current_center ||
      !formData.new_center ||
      !formData.no_of_test
    ) {
      toast.error("Please fill in all fields");
      return;
    }
    console.log(formData);

    // return;
    setLoading(true);
    try {
      // Format expireAt to MM-DD-YYYY
      const expireDate = new Date(formData.expireAt);
      const formattedExpireAt = format(expireDate, "MM-dd-yyyy");

      const payload = {
        title: formData.title,
        message: formData.message,
        sessionYear: formData.sessionYear,
        course: formData.course,
        batch: formData.batch,
        priority: formData.priority,
        dateTimeIST: formData.dateTimeIST,
        expireAt: formattedExpireAt,
        sendToPushAlso: formData.sendToPushAlso,
        current_center: formData.current_center,
        new_center: formData.new_center,
        no_of_test: formData.no_of_test,
      };

      const response = await createCenterChangeNotification(payload);

      if (response.success) {
        toast.success("Notification created successfully!");
        handleClose();
        onSuccess();
      } else {
        toast.error(response.message || "Failed to create notification");
      }
    } catch (error: any) {
      console.error("Error creating notification:", error);
      toast.error(
        error?.response?.data?.message || "Failed to create notification",
      );
    } finally {
      setLoading(false);
    }
  };
  // console.log(formData);

  const handleClose = () => {
    setFormData({
      sessionYear: "",
      course: "",
      batch: "",
      title: "",
      priority: 1,
      message: "",
      dateTimeIST: "",
      sendToPushAlso: false,
      current_center: "",
      new_center: "",
      no_of_test: 1,
      expireAt: "",
    });
    setAvailableBatches([]);
    onClose();
  };
  // console.log(formData);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-brand-n px-6 py-4 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">
              Create Notification For Center Change Entry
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
          {/* <div> */}
          <div className="relative grid md:grid-cols-3 grid-cols-1  gap-4">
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
                  <option value="CW_TEAM">All Session Years</option>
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
                <option value="CW_TEAM">All Courses</option>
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
                <option value="CW_TEAM">All Batches</option>
                {availableBatches.map((batch) => (
                  <option key={batch} value={batch}>
                    {batch}
                  </option>
                ))}
              </select>
            </div>
            {/* </div> */}
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* // current center */}
            <div>
              <label
                htmlFor="current_center"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Current Center <span className="text-red-500">*</span>
              </label>
              <select
                id="current_center"
                name="current_center"
                value={formData.current_center}
                onChange={handleInputChange}
                required
                // disabled={!formData.course}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Select Existing Center</option>
                {centers.map((batch) => (
                  <option key={batch.value} value={batch.value}>
                    {batch.label}
                  </option>
                ))}
              </select>
            </div>
            {/* // new temporary center */}
            <div>
              <label
                htmlFor="new_center"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                New Center <span className="text-red-500">*</span>
              </label>
              <select
                id="new_center"
                name="new_center"
                value={formData.new_center}
                onChange={handleInputChange}
                required
                // disabled={!formData.course}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Select New Center</option>
                <option value="CW_TEAM">All Batches</option>
                {centers.map((batch) => (
                  <option key={batch.value} value={batch.value}>
                    {batch.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="no_of_test"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                No Of Tests <span className="text-red-500">*</span>
              </label>
              <input
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                type="number"
                name="no_of_test"
                onChange={handleInputChange}
                id="no_of_test"
              />
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Title <span className="text-red-500">*</span>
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

          {/* Message */}
          <div>
            <label
              htmlFor="message"
              className="block text-sm font-semibold text-gray-700 mb-2"
            >
              Message <span className="text-red-500">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleInputChange}
              required
              rows={4}
              placeholder="Enter notification message"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
            />
          </div>
          <div className=" bg-white  rounded-2xl p-6 border">
            <div className="mb-4">
              <h2 className="text-xl font-semibold text-gray-800">
                Select Notification Priority
              </h2>
              <p className="text-sm text-gray-500">
                Choose how important this notification should be.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 transition cursor-pointer">
                <label
                  htmlFor="low"
                  className="text-gray-700 font-medium cursor-pointer"
                >
                  Low Priority
                </label>
                <input
                  type="radio"
                  name="priority"
                  id="low"
                  value="1"
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      priority: Number(e.target.value),
                    }));
                  }}
                  className="w-4 h-4 text-green-500 focus:ring-green-400"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 transition cursor-pointer">
                <label
                  htmlFor="med"
                  className="text-gray-700 font-medium cursor-pointer"
                >
                  Medium Priority
                </label>
                <input
                  type="radio"
                  name="priority"
                  id="med"
                  value="5"
                  className="w-4 h-4 text-yellow-500 focus:ring-yellow-400"
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      priority: Number(e.target.value),
                    }));
                  }}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 transition cursor-pointer">
                <label
                  htmlFor="high"
                  className="text-gray-700 font-medium cursor-pointer"
                >
                  High Priority
                </label>
                <input
                  type="radio"
                  name="priority"
                  id="high"
                  value="10"
                  className="w-4 h-4 text-red-500 focus:ring-red-400"
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      priority: Number(e.target.value),
                    }));
                  }}
                />
              </div>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-800/80 my-2">
                Send As PushNotification Also
              </h2>
              <div className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 transition cursor-pointer">
                <label
                  htmlFor="pushnotification"
                  className="text-gray-700 font-medium cursor-pointer"
                >
                  Send As PushNotification Also
                </label>
                <input
                  type="checkbox"
                  // name="priority"
                  id="pushnotification"
                  value={formData.sendToPushAlso ? "checked" : "unchecked"}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      sendToPushAlso: e.target.checked,
                    }));
                  }}
                  className="w-4 h-4 text-green-500 focus:ring-green-400"
                />
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 grid-cols-1 gap-6">
            {/* Date Time IST */}
            <div>
              <label
                htmlFor="dateTimeIST"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Date & Time (IST) <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                id="dateTimeIST"
                name="dateTimeIST"
                value={formData.dateTimeIST}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Expire At */}
            <div>
              <label
                htmlFor="expireAt"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Expiration Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                id="expireAt"
                name="expireAt"
                value={formData.expireAt}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
            </div>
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
                  Creating...
                </span>
              ) : (
                "Create Notification"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TestCenterChange;
