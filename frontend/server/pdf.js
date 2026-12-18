import apiClient from "./config";

/**
 * Upload / Create a new PDF
 * @param {FormData} formData - multipart/form-data with fields: pdf, solu, name, course, batch, validFrom, validTill, type
 */
export const uploadPDF = async (formData) => {
  try {
    const response = await apiClient.post("/api/pdf/upload-pdf", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  } catch (error) {
    console.error("Error uploading PDF:", error);
    throw error;
  }
};

/**
 * Fetch all PDFs with pagination and optional filters
 * @param {number} page - Page number (default 1)
 * @param {number} limit - Items per page (default 10)
 * @param {string} batch - Batch name or "all"
 * @param {string} type - PDF type filter
 * @param {string} [startDate] - Filter PDFs valid from this date (YYYY-MM-DD)
 * @param {string} [endDate] - Filter PDFs valid till this date (YYYY-MM-DD)
 * @param {string[]} [batches] - Specific batch names to filter by
 */
export const getAllPDFs = async (
  page = 1,
  limit = 10,
  batch = "all",
  type = "SCHEDULE",
  startDate,
  endDate,
  batches,
) => {
  try {
    const params = { page, limit, batch, type };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (batches && batches.length > 0) params.batches = JSON.stringify(batches);
    const response = await apiClient.get("/api/pdf/get-all-pdfs", {
      params,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching PDFs:", error);
    throw error;
  }
};

/**
 * Update an existing PDF by pdfCode
 * @param {number} pdfCode - The unique PDF code
 * @param {object} data - Fields to update: course, batch, validFrom, validTill
 */
export const updatePDF = async (pdfCode, data) => {
  try {
    const response = await apiClient.patch("/api/pdf/update-pdf", data, {
      params: { pdfCode },
    });
    return response.data;
  } catch (error) {
    console.error("Error updating PDF:", error);
    throw error;
  }
};

/**
 * Delete a PDF by pdfCode
 * @param {number} pdfCode - The unique PDF code
 */
export const deletePDF = async (pdfCode) => {
  try {
    const response = await apiClient.delete("/api/pdf/remove-pdf", {
      params: { pdfCode },
    });
    return response.data;
  } catch (error) {
    console.error("Error deleting PDF:", error);
    throw error;
  }
};
