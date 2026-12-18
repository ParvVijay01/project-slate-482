"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import toast from "react-hot-toast";
import {
  getPushNotificationHistory,
  deletePushNotificationHistory,
} from "@/server/notification";
import {
  PushNotificationHistory,
  PushNotificationHistoryResponse,
} from "@/types/notification";
import NotificationFilters from "./NotificationFilters";
import NotificationTable from "./NotificationTable";
import Pagination from "./NotificationPagination";
import SendNotificationModal from "./SendNotificationModal";

const PushNotificationsTab = () => {
  const [notifications, setNotifications] = useState<PushNotificationHistory[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    recordsPerPage: 10,
  });

  // Filter states
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [remark, setRemark] = useState("partially success");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Fetch notifications
  const fetchNotifications = async () => {
    setLoading(true);

    if (!remark) {
      toast.error("Please select a remark");
      setLoading(false);
      return;
    }

    try {
      const params: any = {
        startDate,
        endDate,
        page: currentPage,
        limit,
      };

      const response: PushNotificationHistoryResponse =
        await getPushNotificationHistory(params, remark);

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
      await deletePushNotificationHistory(id);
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
    fetchNotifications();
  }, [currentPage]);

  return (
    <div className="space-y-6">
      {/* Header with Send Notification Button */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">
          Push Notification History
        </h2>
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
          Send Notification
        </button>
      </div>

      {/* Filters */}
      <NotificationFilters
        startDate={startDate}
        endDate={endDate}
        remark={remark}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRemarkChange={setRemark}
        onSearch={handleSearch}
        loading={loading}
      />

      {/* Table */}
      <NotificationTable
        notifications={notifications}
        loading={loading}
        onDelete={handleDelete}
      />

      {/* Pagination */}
      {!loading && notifications.length > 0 && (
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalRecords={pagination.totalRecords}
          recordsPerPage={pagination.recordsPerPage}
          onPageChange={handlePageChange}
        />
      )}

      {/* Send Notification Modal */}
      <SendNotificationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          setIsModalOpen(false);
          fetchNotifications();
        }}
      />
    </div>
  );
};

export default PushNotificationsTab;
