"use client";

import React, { useState } from "react";
import { format } from "date-fns";
import {
  PushNotificationHistory,
  SelectedNotificationDetails,
} from "@/types/notification";
// @ts-ignore - xlsx types may not be available
import * as XLSX from "xlsx";
import toast from "react-hot-toast";
import NotificationDetails from "./NotificationDetails";

interface NotificationTableProps {
  notifications: PushNotificationHistory[];
  loading: boolean;
  onDelete: (id: string) => void;
}

const NotificationTable: React.FC<NotificationTableProps> = ({
  notifications,
  loading,
  onDelete,
}) => {
  // Download failed notifications as Excel
  const [selectedNotificationDetails, setSelectedNotificationDetails] =
    useState<SelectedNotificationDetails | null>(null);
  const handleDownloadErrors = (notification: PushNotificationHistory) => {
    const failedData = notification.result.failed;

    if (!failedData || failedData.length === 0) {
      alert("No failed notifications to download");
      return;
    }

    // Prepare data for Excel
    const excelData = failedData.map((item) => ({
      FAILED_TOKEN: item.FAILED_TOKEN,
      ERROR: item.error,
    }));

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Failed Notifications");

    // Generate filename with timestamp
    const timestamp = format(new Date(), "yyyy-MM-dd_HH-mm-ss");
    const filename = `failed_notifications_${notification._id}_${timestamp}.xlsx`;

    // Download file
    XLSX.writeFile(workbook, filename);
  };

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

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-4 text-gray-600 font-medium">
            Loading notifications...
          </span>
        </div>
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="text-center text-gray-500">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
          <p className="mt-4 text-lg font-medium">No notifications found</p>
          <p className="mt-2 text-sm">
            Try adjusting your filters or date range
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-brand-n">
            <tr>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Date & Time
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Title
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Message
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Remark
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Sent
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-white uppercase tracking-wider">
                Failed
              </th>
              <th className="px-6 py-4 text-center text-xs font-bold text-white uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {notifications.map((notification, index) => (
              <tr
                key={notification._id}
                className={`${
                  index % 2 === 0 ? "bg-white" : "bg-gray-50"
                } hover:bg-blue-50 transition-colors`}
              >
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {new Date(notification.createdAt).toLocaleDateString(
                    "en-IN",
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    },
                  )}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                  {notification?.title?.length > 18
                    ? `${notification?.title?.slice(0, 18)}...`
                    : notification?.title}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                  {notification?.message?.length > 18
                    ? `${notification?.message?.slice(0, 18)}...`
                    : notification?.message}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      notification.remark === "partially success"
                        ? "bg-yellow-100 text-yellow-800"
                        : notification.remark === "fully success"
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {notification.remark}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      notification.status === "SUCCESS"
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {notification.status}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <span className="font-semibold text-green-600">
                    {notification.result.totalNotificationsSent}
                  </span>
                  <span className="text-gray-500">
                    {" "}
                    / {notification.result.totalNotificationsDetected}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className="font-semibold text-red-600">
                    {notification.result.totalNotificationsFailed}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-center">
                  <div className="flex items-center justify-center gap-2">
                    {/* View Errors Button */}
                    {notification.result.totalNotificationsFailed > 0 && (
                      <div>
                        <button
                          onClick={() =>
                            handleSelectedNotification(notification._id)
                          }
                          className="px-4 py-2 bg-cyan-600 text-white text-sm font-semibold rounded-lg hover:bg-cyan-700 focus:ring-4 focus:ring-cyan-300 transition-all transform hover:scale-105 active:scale-95 mx-4"
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => handleDownloadErrors(notification)}
                          className="px-4 py-2 bg-amber-500 text-white text-xs font-medium rounded-lg hover:bg-amber-600 focus:ring-4 focus:ring-amber-300 transition-all transform hover:scale-105 active:scale-95 shadow-md"
                          title="Download failed notifications as Excel"
                        >
                          <svg
                            className="w-4 h-4 inline mr-1"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                          View Errors
                        </button>
                      </div>
                    )}

                    {/* Delete Button */}
                    <button
                      onClick={() =>
                        handleSelectedNotification(notification._id)
                      }
                      className="px-4 py-2 bg-cyan-600 text-white text-sm font-semibold rounded-lg hover:bg-cyan-700 focus:ring-4 focus:ring-cyan-300 transition-all transform hover:scale-105 active:scale-95 mx-4"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => onDelete(notification._id)}
                      className="px-4 py-2 bg-red-500 text-white text-xs font-medium rounded-lg hover:bg-red-600 focus:ring-4 focus:ring-red-300 transition-all transform hover:scale-105 active:scale-95 shadow-md"
                      title="Delete notification"
                    >
                      <svg
                        className="w-4 h-4 inline mr-1"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <NotificationDetails
        notification={selectedNotificationDetails!}
        isOpen={!!selectedNotificationDetails}
        onClose={() => setSelectedNotificationDetails(null)}
      />
    </div>
  );
};

export default NotificationTable;
