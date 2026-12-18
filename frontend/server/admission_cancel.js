import apiClient from "./config";

/**
 * Fetch student details including fees and admission cancellation info by roll number
 * @param {number} rollNumber - Student roll number
 * @returns {Promise} - Response with student, fees, and admissionCancellation data
 */
export const getStudentDetailsForCancellation = async (rollNumber) => {
  try {
    const response = await apiClient.get(
      `/api/cancel-adm/get-student-details-inc-fees/${rollNumber}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching student details:", error);
    throw error;
  }
};

/**
 * Cancel student admission with optional refund details
 * @param {Object} data - Cancellation data
 * @param {number} data.rollNumber - Student roll number
 * @param {string} data.reason - Reason for cancellation
 * @param {string} data.cancellationRequesDate - Request date (DD-MM-YYYY format)
 * @param {string} data.cancellationProcessDate - Process date (DD-MM-YYYY format)
 * @param {boolean} data.admissionCancelled - Flag indicating admission is cancelled
 * @param {string} data.cancellationRequestApprovedBy - Name of approver
 * @param {Object} data.refundDetails - Refund details object
 * @param {boolean} data.refundDetails.refundAccepted - Whether refund was accepted
 * @param {number} data.refundDetails.refundAmount - Amount to refund (optional)
 * @param {string} data.refundDetails.refundApprovedBy - Refund approver name (optional)
 * @param {boolean} data.refundDetails.refundProcessed - Whether refund was processed (optional)
 * @param {string} data.refundDetails.refundRequestDate - Refund request date (optional, DD-MM-YYYY)
 * @param {string} data.refundDetails.refundAcceptenceDate - Refund acceptance date (optional, DD-MM-YYYY)
 * @param {string} data.refundDetails.refundProcessedDate - Refund processed date (optional, DD-MM-YYYY)
 * @param {Object} data.bankDetails - Bank details for refund (optional)
 * @param {string} data.bankDetails.accountNumber - Account number
 * @param {string} data.bankDetails.ifscCode - IFSC code
 * @param {string} data.bankDetails.accountHolderName - Account holder name
 * @param {string} data.bankDetails.bankName - Bank name
 * @returns {Promise} - Response with updated student and admissionCancellation data
 */
export const cancelStudentAdmission = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/cancel-adm/cancel-student-admission",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error cancelling admission:", error);
    throw error;
  }
};
export const updateAdmissionCancellation = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/cancel-adm/update-admission-cancellation",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error cancelling admission:", error);
    throw error;
  }
};

/**
 * Update existing admission cancellation record
 * @param {string} cancellationId - ID of the cancellation record
 * @param {Object} data - Updated cancellation data
 * @returns {Promise} - Response with updated admissionCancellation data
 */
// export const updateAdmissionCancellation = async (cancellationId, data) => {
//   try {
//     const response = await apiClient.put(
//       `/api/cancel-adm/update-cancellation/${cancellationId}`,
//       data,
//     );
//     return response.data;
//   } catch (error) {
//     console.error("Error updating cancellation:", error);
//     throw error;
//   }
// };

/**
 * Get all admission cancellations with pagination
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Promise} - Response with list of cancellations
 */
export const getAllAdmissionCancellations = async (page = 1, limit = 10) => {
  try {
    const response = await apiClient.get(
      `/api/cancel-adm/all-cancellations?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching cancellations:", error);
    throw error;
  }
};

/**
 * Process refund for a cancelled admission
 * @param {string} cancellationId - ID of the cancellation record
 * @param {Object} refundData - Refund processing data
 * @param {number} refundData.refundAmount - Amount to refund
 * @param {string} refundData.refundApprovedBy - Approver name
 * @param {string} refundData.refundProcessedDate - Date of processing (DD-MM-YYYY format)
 * @param {Object} refundData.bankDetails - Bank details for transfer
 * @returns {Promise} - Response with updated cancellation data
 */
export const processRefund = async (cancellationId, refundData) => {
  try {
    const response = await apiClient.post(
      `/api/cancel-adm/process-refund/${cancellationId}`,
      refundData,
    );
    return response.data;
  } catch (error) {
    console.error("Error processing refund:", error);
    throw error;
  }
};

/**
 * Get cancellation details by ID
 * @param {string} cancellationId - ID of the cancellation record
 * @returns {Promise} - Response with cancellation details
 */
export const getCancellationDetailsById = async (cancellationId) => {
  try {
    const response = await apiClient.get(
      `/api/cancel-adm/cancellation-details/${cancellationId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching cancellation details:", error);
    throw error;
  }
};

/**
 * Delete a cancellation record (soft delete in most cases)
 * @param {string} cancellationId - ID of the cancellation record
 * @returns {Promise} - Response confirming deletion
 */
export const deleteCancellationRecord = async (cancellationId) => {
  try {
    const response = await apiClient.delete(
      `/api/cancel-adm/delete-cancellation/${cancellationId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting cancellation:", error);
    throw error;
  }
};

/**
 * Get admission cancellations by session year and date range
 * @param {string} sessionYear - Session year (e.g., "2025-2026")
 * @param {string} startDate - Start date (optional, ISO format)
 * @param {string} endDate - End date (optional, ISO format)
 * @param {number} page - Page number (default: 1)
 * @param {number} pageSize - Page size (default: 10)
 * @returns {Promise} - Response with cancellation records
 */
export const getCancellationsBySessionYearAndDateRange = async (
  sessionYear,
  startDate = null,
  endDate = null,
  page = 1,
  pageSize = 10,
) => {
  try {
    let url = `/api/cancel-adm/get-by-session-year-and-date-range?sessionYear=${sessionYear}&page=${page}&pageSize=${pageSize}`;

    if (startDate) {
      url += `&startDate=${startDate}`;
    }
    if (endDate) {
      url += `&endDate=${endDate}`;
    }

    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching cancellations by date range:", error);
    throw error;
  }
};

/**
 * Get all available session years
 * @returns {Promise} - Response with array of session years
 */
export const getSessionYears = async () => {
  try {
    const response = await apiClient.get(
      "/api/session-manager/get-session-details",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching session years:", error);
    throw error;
  }
};
