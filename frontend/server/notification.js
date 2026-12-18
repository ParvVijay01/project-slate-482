import apiClient from "./config";

/**
 * Get push notification history with filters
 * @param {Object} params - Query parameters
 * @param {string} params.startDate - Start date in YYYY-MM-DD format
 * @param {string} params.endDate - End date in YYYY-MM-DD format
 * @param {number} params.page - Page number
 * @param {number} params.limit - Records per page
 * @param {string} params.remark - Optional remark filter
 * @returns {Promise} Response data
 */
export const getPushNotificationHistory = async (params, remark) => {
  try {
    const queryParams = new URLSearchParams();

    if (params.startDate) queryParams.append("startDate", params.startDate);
    if (params.endDate) queryParams.append("endDate", params.endDate);
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());

    const url = `/api/push-devices/history?${queryParams.toString()}`;
    const response = await apiClient.post(url, { remark });
    return response.data;
  } catch (error) {
    console.error("Error fetching push notification history:", error);
    throw error;
  }
};

/**
 * Delete a push notification history record
 * @param {string} id - Notification history ID
 * @returns {Promise} Response data
 */
export const deletePushNotificationHistory = async (id) => {
  try {
    const response = await apiClient.delete(`/api/push-devices/history/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error deleting push notification history:", error);
    throw error;
  }
};

/**
 * Send notification by course, batch, and session year
 * @param {Object} data - Notification data
 * @param {string} data.sessionYear - Session year (e.g., "2025-2026")
 * @param {string} data.batch - Batch name (e.g., "maza3")
 * @param {string} data.course - Course name (e.g., "enthuse")
 * @param {string} data.title - Notification title
 * @param {string} data.body - Notification body/message
 * @returns {Promise} Response data
 */
export const sendNotificationByCourseBatch = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/push-devices/send-notification-by-course-batch-sessionYear",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error sending notification:", error);
    throw error;
  }
};

/**
 * Create a notification center entry
 * @param {Object} data - Notification center data
 * @param {string} data.title - Notification title
 * @param {string} data.message - Notification message
 * @param {string} data.sessionYear - Session year (e.g., "2025-2026")
 * @param {string} data.course - Course name (e.g., "achiever")
 * @param {string} data.batch - Batch name (e.g., "MAZA-1")
 * @param {string} data.dateTimeIST - Date time in IST
 * @param {string} data.expireAt - Expiration date (MM-DD-YYYY format)
 * @returns {Promise} Response data
 */
export const createNotificationCenter = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/push-devices/notification-center",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error creating notification center:", error);
    throw error;
  }
};
export const createCenterChangeNotification = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/push-devices/create-center-change",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error creating notification center:", error);
    throw error;
  }
};

/**
 * Get notification center entries with filters
 * @param {Object} params - Query parameters
 * @param {string} params.sessionYear - Session year
 * @param {string} params.course - Course name
 * @param {string} params.batch - Batch name
 * @param {number} params.page - Page number
 * @param {number} params.limit - Records per page
 * @returns {Promise} Response data
 */
export const getNotificationCenter = async (params) => {
  try {
    const queryParams = new URLSearchParams();

    if (params.sessionYear)
      queryParams.append("sessionYear", params.sessionYear);
    if (params.course) queryParams.append("course", params.course);
    if (params.batch) queryParams.append("batch", params.batch);
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());

    const url = `/api/push-devices/get/notification-center?${queryParams.toString()}`;
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching notification center:", error);
    throw error;
  }
};

/**
 * Delete a notification center entry
 * @param {string} id - Notification center ID
 * @returns {Promise} Response data
 */
export const deleteNotificationCenter = async (id) => {
  try {
    const response = await apiClient.delete(
      `/api/push-devices/notification-center/${id}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting notification center:", error);
    throw error;
  }
};
