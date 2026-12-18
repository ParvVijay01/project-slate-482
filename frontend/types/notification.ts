export interface FailedNotification {
  FAILED_TOKEN: string;
  error: string;
}

export interface NotificationResult {
  failed: FailedNotification[];
  totalNotificationsDetected: number;
  totalNotificationsSent: number;
  totalNotificationsFailed: number;
}

export interface PushNotificationHistory {
  result: NotificationResult;
  _id: string;
  dateTimeIST: string;
  title: string;
  message: string;
  remark: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  recordsPerPage: number;
}

export interface FilterInfo {
  startDate: string;
  endDate: string;
  status?: string;
}

export interface PushNotificationHistoryResponse {
  success: boolean;
  data: PushNotificationHistory[];
  pagination: PaginationInfo;
  filter: FilterInfo;
}

// Notification Center Types
export interface NotificationCenter {
  _id: string;
  dateTimeIST: string;
  title: string;
  message: string;
  sessionYear: string;
  priority: 1 | 5 | 10;
  course: string;
  batch: string;
  expireAt: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface NotificationCenterPagination {
  currentPage: number;
  totalPages: number;
  totalNotifications: number;
  notificationsPerPage: number;
}

export interface NotificationCenterResponse {
  success: boolean;
  data: NotificationCenter[];
  pagination: NotificationCenterPagination;
}

export interface SelectedNotificationDetails {
  title: string;
  message: string;
  dateTimeIST: string;
}
