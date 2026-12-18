"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import {
  getNotificationCenter,
  deleteNotificationCenter,
} from "@/server/notification";
import {
  NotificationCenter,
  NotificationCenterResponse,
  SelectedNotificationDetails,
} from "@/types/notification";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import CreateNotificationCenterModal from "./CreateNotificationCenterModal";
import NotificationDetails from "./NotificationDetails";
import { Rss } from "lucide-react";
import TestCenterChange from "./TestCenterChange";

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

const NotificationCenterTab = () => {
  const [notifications, setNotifications] = useState<NotificationCenter[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionYears, setSessionYears] = useState<any[]>([]);
  const [fetchingSession, setFetchingSession] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalNotifications: 0,
    notificationsPerPage: 10,
  });

  const [selectedNotificationDetails, setSelectedNotificationDetails] =
    useState<SelectedNotificationDetails | null>(null);

  // Filter states
  const [sessionYear, setSessionYear] = useState("");
  const [course, setCourse] = useState("");
  const [batch, setBatch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [availableBatches, setAvailableBatches] = useState<string[]>([]);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [centerChangeModalOpen, setCenterChangeModalOpen] = useState(false);

  // Fetch session years on mount
  useEffect(() => {
    fetchSessionYears();
  }, []);

  // Update available batches when course changes
  useEffect(() => {
    if (course) {
      setAvailableBatches(COURSE_BATCH_MAP[course] || []);
      setBatch("");
    } else {
      setAvailableBatches([]);
    }
  }, [course]);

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

  // Fetch notifications
  const fetchNotifications = async () => {
    setLoading(true);

    if (!sessionYear || !course || !batch) {
      toast.error("Please select session year, course, and batch");
      setLoading(false);
      return;
    }

    try {
      const params = {
        sessionYear,
        course,
        batch,
        page: currentPage,
        limit,
      };

      const response: NotificationCenterResponse =
        await getNotificationCenter(params);

      if (response.success) {
        setNotifications(response.data);
        setPagination(response.pagination);
      }
    } catch (error: any) {
      console.error("Error fetching notifications:", error);
      toast.error(
        error?.response?.data?.message || "Failed to fetch notifications",
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this notification?")) {
      return;
    }

    try {
      await deleteNotificationCenter(id);
      toast.success("Notification deleted successfully");
      fetchNotifications();
    } catch (error: any) {
      console.error("Error deleting notification:", error);
      toast.error(
        error?.response?.data?.message || "Failed to delete notification",
      );
    }
  };

  // Handle search
  const handleSearch = () => {
    setCurrentPage(1);
    fetchNotifications();
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Fetch on mount and when page changes
  useEffect(() => {
    console.log(" this is session year " + sessionYear, course, batch);

    if (sessionYear && course && batch) {
      fetchNotifications();
    }
  }, [currentPage]);

  const handleSelectedNotification = (id: string) => {
    if (!id) {
      setSelectedNotificationDetails(null);
      toast.error("No notification selected");
      return;
    }
    const NOTIFICATOIN = notifications.find((n) => n._id === id);
    if (!NOTIFICATOIN) {
      toast.error("Notification not found");
      return;
    }

    setSelectedNotificationDetails({
      title: NOTIFICATOIN.title,
      message: NOTIFICATOIN.message,
      dateTimeIST: NOTIFICATOIN.dateTimeIST,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header with Create Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">
          Notification Center
        </h2>
        <div className="flex flex-row flex-wrap gap-4">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-brand-n text-white font-semibold rounded-lg hover:from-green-700 hover:to-green-800 focus:ring-4 focus:ring-green-300 transition-all transform hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            Create Notification
          </button>
          <button
            onClick={() => setCenterChangeModalOpen(true)}
            className="px-6 py-3 bg-brand-n text-white font-semibold rounded-lg hover:from-green-700 hover:to-green-800 focus:ring-4 focus:ring-green-300 transition-all transform hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2"
          >
            <Rss />
            Create Center Change Notification
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-md border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Session Year */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Session Year <span className="text-red-500">*</span>
            </label>
            {fetchingSession ? (
              <div className="text-sm text-gray-500">Loading sessions...</div>
            ) : (
              <select
                value={sessionYear}
                onChange={(e) => setSessionYear(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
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
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Course <span className="text-red-500">*</span>
            </label>
            <select
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
            >
              <option value="">Select Course</option>
              <option value="CW_TEAM">All Courses</option>
              {Object.keys(COURSE_BATCH_MAP).map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Batch */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Batch <span className="text-red-500">*</span>
            </label>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              disabled={!course}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">
                {course ? "Select Batch" : "Select Course First"}
              </option>
              <option value="CW_TEAM">All Batches</option>
              {availableBatches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Search Button */}
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              disabled={loading || !sessionYear || !course || !batch}
              className="w-full px-6 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95 shadow-md"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Title
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Message
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Course
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Batch
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Priority
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Session Year
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Expires At
                </th>
                <th className="px-6 py-4 text-left text-sm font-semibold">
                  Created At
                </th>
                <th className="px-6 py-4 text-center text-sm font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <svg
                        className="animate-spin h-8 w-8 text-blue-600"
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
                      <span className="ml-3 text-gray-600 font-medium">
                        Loading notifications...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : notifications.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-500">
                      <svg
                        className="w-16 h-16 mb-4 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                        />
                      </svg>
                      <p className="text-lg font-semibold">
                        No notifications found
                      </p>
                      <p className="text-sm mt-1">
                        Try adjusting your filters or create a new notification
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                notifications.map((notification) => (
                  <tr
                    key={notification._id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {notification?.title?.length > 18
                        ? `${notification?.title?.slice(0, 18)}...`
                        : notification?.title}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                      {notification?.message?.length > 18
                        ? `${notification?.message?.slice(0, 18)}...`
                        : notification?.message}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                      {notification?.course}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 uppercase">
                      {notification?.batch}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 uppercase">
                      <span
                        className={`py-2 px-2 rounded-lg ${notification?.priority === 1 ? "text-white bg-cyan-600" : notification?.priority === 5 ? "text-white bg-orange-600" : notification?.priority === 10 ? "text-white bg-red-600" : "text-gray-500"}`}
                      >
                        {notification?.priority === 1
                          ? "LOW"
                          : notification?.priority === 5
                            ? "MEDIUM"
                            : notification?.priority === 10
                              ? "HIGH"
                              : "UNKNOWN"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {notification?.sessionYear}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {format(new Date(notification?.expireAt), "MMM dd, yyyy")}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {format(
                        new Date(notification?.createdAt),
                        "MMM dd, yyyy HH:mm",
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() =>
                          handleSelectedNotification(notification._id)
                        }
                        className="px-4 py-2 bg-cyan-600 text-white text-sm font-semibold rounded-lg hover:bg-cyan-700 focus:ring-4 focus:ring-cyan-300 transition-all transform hover:scale-105 active:scale-95 mx-4"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => handleDelete(notification._id)}
                        className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 focus:ring-4 focus:ring-red-300 transition-all transform hover:scale-105 active:scale-95"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {!loading && notifications.length > 0 && (
        <div className="bg-white px-6 py-4 rounded-xl shadow-md border border-gray-200 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing{" "}
            <span className="font-semibold text-gray-900">
              {(pagination.currentPage - 1) * pagination.notificationsPerPage +
                1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-gray-900">
              {Math.min(
                pagination.currentPage * pagination.notificationsPerPage,
                pagination.totalNotifications,
              )}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-900">
              {pagination.totalNotifications}
            </span>{" "}
            notifications
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => handlePageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="px-4 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 focus:ring-4 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Previous
            </button>

            <div className="flex gap-1">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter(
                  (page) =>
                    page === 1 ||
                    page === pagination.totalPages ||
                    Math.abs(page - pagination.currentPage) <= 1,
                )
                .map((page, index, array) => (
                  <React.Fragment key={page}>
                    {index > 0 && array[index - 1] !== page - 1 && (
                      <span className="px-3 py-2 text-gray-500">...</span>
                    )}
                    <button
                      onClick={() => handlePageChange(page)}
                      className={`px-4 py-2 font-semibold rounded-lg transition-all ${
                        pagination.currentPage === page
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                      }`}
                    >
                      {page}
                    </button>
                  </React.Fragment>
                ))}
            </div>

            <button
              onClick={() => handlePageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-4 py-2 bg-gray-200 text-gray-700 font-semibold rounded-lg hover:bg-gray-300 focus:ring-4 focus:ring-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Create Notification Modal */}
      <CreateNotificationCenterModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          if (!sessionYear || !course || !batch) {
            return;
          } else {
            fetchNotifications();
          }
        }}
      />
      <TestCenterChange
        isOpen={centerChangeModalOpen}
        onClose={() => setCenterChangeModalOpen(false)}
        onSuccess={() => {}}
      />

      <NotificationDetails
        notification={selectedNotificationDetails!}
        isOpen={!!selectedNotificationDetails}
        onClose={() => setSelectedNotificationDetails(null)}
      />
    </div>
  );
};

export default NotificationCenterTab;
