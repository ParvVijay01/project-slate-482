import { SelectedNotificationDetails } from "@/types/notification";
import React from "react";

type Props = {
  notification: SelectedNotificationDetails;
  isOpen: boolean;
  onClose: () => void;
};

const NotificationDetails: React.FC<Props> = ({
  notification,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-200 p-8 animate-fadeIn">
        {/* Close Button */}
        <button
          className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition"
          onClick={onClose}
        >
          ✕
        </button>

        {/* Header */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            Notification Details
          </h2>
          <div className="w-12 h-1 bg-blue-500 rounded mt-2"></div>
        </div>

        {/* Content */}
        <div className="space-y-6 text-gray-700">
          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Date
            </h3>
            <p className="mt-1 text-base font-medium">
              {new Date(notification?.dateTimeIST).toDateString()}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Title
            </h3>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {notification?.title}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
              Message
            </h3>
            <p className="mt-1 text-base leading-relaxed text-gray-700">
              {notification?.message}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationDetails;
