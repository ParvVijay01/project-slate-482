import apiClient from "./config";

export const getUpcommingDueDates = async (filter, pagination) => {
  try {
    const response = await apiClient.get(
      `/api/fee/get-upcomming-due-dates?date_range=${filter?.date_range}&sessionYear=${filter?.sessionYear}&page=${pagination?.currentPage}&limit=${pagination?.itemsPerPage}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportUpcommingDueDates = async (filter) => {
  try {
    const response = await apiClient.get(
      `/api/fee/export-upcomming-due-dates?date_range=${filter?.date_range}&sessionYear=${filter?.sessionYear}`,
      {
        responseType: "blob", // Important for handling Excel files
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const updateDueDateAndInstallments = async (payload, email) => {
  try {
    const response = await apiClient.put(
      `/api/fee/update-due-date-and-installments?email=${email}`,
      payload,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getPendingFeesByInstallment = async (
  filter,
  pagination,
  installment,
) => {
  try {
    // compute startDate and endDate from date_range and format as DD-MM-YYYY
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + (filter?.date_range ?? 0));

    const response = await apiClient.get(
      `/api/fee/pending-fees-by-installment?installment=${installment}&startDate=${start}&endDate=${end}&page=${pagination?.currentPage}&limit=${pagination?.itemsPerPage}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportPendingFeesByInstallment = async (
  filter,
  pagination,
  installment,
) => {
  try {
    const start = new Date();
    const end = new Date();
    end.setDate(start.getDate() + (filter?.date_range ?? 0));

    const response = await apiClient.get(
      `/api/fee/export-pending-fees-by-installment?installment=${installment}&startDate=${start}&endDate=${end}&page=${pagination?.currentPage}&limit=${pagination?.itemsPerPage}`,
      {
        responseType: "blob",
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};
