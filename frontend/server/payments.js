import apiClient from "./config";

/**
 * Export AC/SM receipts by date range and type
 * @param {string} startDate - Start date in YYYY-MM-DD format
 * @param {string} endDate - End date in YYYY-MM-DD format
 * @param {string} type - Receipt type: 'AC' or 'SM'
 * @returns {Promise<Blob>} - Excel file blob
 */
export const exportACReceiptsByDateRange = async (startDate, endDate, type) => {
  try {
    // Validate date range (max 90 days)
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 180) {
      throw new Error("Date range cannot exceed 180 days");
    }

    if (start > end) {
      throw new Error("Start date must be before or equal to end date");
    }

    // Validate type
    if (!["AC", "SM"].includes(type)) {
      throw new Error("Type must be either 'AC' or 'SM'");
    }

    const response = await apiClient.get(
      `/api/payment/fees/export-ac-receipts`,
      {
        params: {
          startDate,
          endDate,
          type,
        },
        responseType: "blob",
      },
    );

    return response.data;
  } catch (error) {
    console.error("Error exporting AC/SM receipts:", error);

    // Handle specific error messages
    if (error.response?.data) {
      // If the error response is a blob, try to parse it
      if (error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          throw new Error(errorData.message || "Failed to export receipts");
        } catch (parseError) {
          throw new Error("Failed to export receipts");
        }
      }
    }

    throw error.message ? error : new Error("Failed to export receipts");
  }
};

export const fetchPaymentsByQRID = async (filter) => {
  try {
    const response = await apiClient.post(
      `/api/payment/fetch-qr-payment/by-date-amount-rollno`,
      filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};
export const fetchPaymentByPaymentID = async (filter) => {
  try {
    const response = await apiClient.get(
      `/api/payment/fetch-qr-payment/by-payment-id/${filter}`,
      // filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};
export const fetchPaymentByOrderID = async (filter) => {
  try {
    const response = await apiClient.get(
      `/api/payment/fetch-qr-payment/by-order-id/${filter}`,
      // filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};
export const fetchPaymentByUTRAndDate = async (filter) => {
  try {
    const response = await apiClient.post(
      `/api/payment/fetch-payments/by-utr-and-date`,
      filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};

export const fetchPaymentsRollAmountAndDate = async (filter) => {
  try {
    const response = await apiClient.post(
      `/api/payment/fetch-payments/by-rollnumber-amount-date`,
      filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};

export const fetchReceiptData = async (filter) => {
  try {
    const response = await apiClient.post(
      `/api/payment/fetch-receipt-number-details`,
      {
        receiptNumber: filter,
      },
      // filter,
    );
    return response.data;
  } catch (error) {
    // console.log(error);
    throw error;
  }
};
